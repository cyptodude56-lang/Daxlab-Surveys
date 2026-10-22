import { and, countDistinct, eq, gte, ne, sql } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { SUPPORTED_ISO, toIso } from "./countries";

// IP checks: where the visitor is (Vercel geo headers) and whether the IP is a VPN, proxy
// or data centre (proxycheck.io). Run at sign-up, log-in, survey start and cash-out.
//
// SECURITY_MODE=flag  (default) – record risk events + raise the risk score; never block.
// SECURITY_MODE=block           – same, and assess() also returns a reason to block.

export const SECURITY_MODE = process.env.SECURITY_MODE === "block" ? "block" : "flag";
const CACHE_HOURS = 24;
const SHARED_IP_ACCOUNTS = 3; // this many accounts on one IP in 30 days = suspicious

export type Context = "signup" | "login" | "survey" | "cashout";

type HeaderSource = Headers | { get(name: string): string | null } | null | undefined;

/** The visitor's real IP. Only trusts headers our host sets (clients can fake the others). */
export function clientIp(h: HeaderSource) {
  if (!h) return "unknown";
  if (process.env.TRUST_CLOUDFLARE === "1") {
    const cf = h.get("cf-connecting-ip");
    if (cf) return cf.trim();
  }
  return (
    h.get("x-vercel-forwarded-for")?.split(",")[0]?.trim() ||
    h.get("x-real-ip")?.trim() ||
    h.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    "unknown"
  );
}

/** 2-letter country of the IP (Vercel adds this header in production; Cloudflare later). */
export function ipCountry(h: HeaderSource) {
  const c = h?.get("x-vercel-ip-country") ?? (process.env.TRUST_CLOUDFLARE === "1" ? h?.get("cf-ipcountry") : null);
  return c && /^[A-Z]{2}$/.test(c) && c !== "XX" ? c : null;
}

const isLocal = (ip: string) => ip === "unknown" || ip === "::1" || ip.startsWith("127.") || ip.startsWith("::ffff:127.");

export type IpInfo = { isProxy: boolean; type: string | null; isoCode: string | null; risk: number | null; provider: string };

/** VPN/proxy lookup with a 24-hour cache. Returns null if no key, local IP, or the service is down. */
export async function lookupIp(ip: string): Promise<IpInfo | null> {
  if (isLocal(ip)) return null;
  const db = getDb();
  const [cached] = await db.select().from(schema.ipCheck).where(eq(schema.ipCheck.ip, ip)).limit(1);
  if (cached && cached.checkedAt.getTime() > Date.now() - CACHE_HOURS * 3_600_000) {
    return { isProxy: cached.isProxy, type: cached.type, isoCode: cached.isoCode, risk: cached.risk, provider: cached.provider };
  }
  const key = process.env.PROXYCHECK_API_KEY;
  if (!key) return null;
  try {
    const res = await fetch(`https://proxycheck.io/v2/${encodeURIComponent(ip)}?key=${encodeURIComponent(key)}&vpn=1&asn=1&risk=1`, {
      signal: AbortSignal.timeout(2500),
      cache: "no-store",
    });
    const json = (await res.json()) as Record<string, unknown> & { status?: string; message?: string };
    if (json.status !== "ok" && json.status !== "warning") {
      console.error("[proxycheck]", json.status, json.message);
      return null;
    }
    if (json.status === "warning") console.warn("[proxycheck]", json.message);
    const r = json[ip] as { proxy?: string; type?: string; isocode?: string; risk?: number } | undefined;
    if (!r) return null;
    const info: IpInfo = { isProxy: r.proxy === "yes", type: r.type ?? null, isoCode: r.isocode ?? null, risk: r.risk ?? null, provider: "proxycheck" };
    await db
      .insert(schema.ipCheck)
      .values({ ip, ...info, checkedAt: new Date() })
      .onConflictDoUpdate({ target: schema.ipCheck.ip, set: { ...info, checkedAt: new Date() } });
    return info;
  } catch (e) {
    console.error("[proxycheck] lookup failed:", e instanceof Error ? e.message : e); // fail open – never lock users out
    return null;
  }
}

const SIGNALS = {
  vpn_or_proxy: 25,
  datacenter_ip: 15,
  country_mismatch: 15,
  unsupported_country: 20,
  shared_ip: 20,
} as const;
type Signal = keyof typeof SIGNALS;

const BLOCK_MESSAGES: Partial<Record<Signal, string>> = {
  vpn_or_proxy: "Please turn off your VPN or proxy and try again.",
  datacenter_ip: "Please turn off your VPN or proxy and try again.",
  country_mismatch: "Your location doesn't match your account country.",
  unsupported_country: "DaxLab Surveys isn't available in your country yet.",
};

export type Assessment = { ip: string; country: string | null; signals: Signal[]; block: string | null };

/**
 * Checks the request and records what it finds. Each signal is added to the risk score
 * at most once per user per 24 hours, so repeat visits don't snowball the score.
 */
export async function assess(opts: {
  userId: string;
  accountCountry?: string | null;
  headers: HeaderSource;
  context: Context;
  userAgent?: string | null;
}): Promise<Assessment> {
  const db = getDb();
  const ip = clientIp(opts.headers);
  const country = ipCountry(opts.headers);
  const info = await lookupIp(ip);
  const accountIso = toIso(opts.accountCountry);
  const signals: Signal[] = [];

  if (info?.isProxy) signals.push(info.type && /hosting|business/i.test(info.type) ? "datacenter_ip" : "vpn_or_proxy");
  else if (info?.type && /hosting/i.test(info.type)) signals.push("datacenter_ip");
  if (country && !SUPPORTED_ISO.has(country)) signals.push("unsupported_country");
  else if (country && accountIso && country !== accountIso) signals.push("country_mismatch");

  // Several different accounts using the same IP recently.
  if (!isLocal(ip)) {
    const [row] = await db
      .select({ n: countDistinct(schema.deviceSeen.userId) })
      .from(schema.deviceSeen)
      .where(and(eq(schema.deviceSeen.ip, ip), ne(schema.deviceSeen.userId, opts.userId), gte(schema.deviceSeen.seenAt, sql`now() - interval '30 days'`)));
    if ((row?.n ?? 0) + 1 >= SHARED_IP_ACCOUNTS) signals.push("shared_ip");
  }

  await db.insert(schema.deviceSeen).values({
    userId: opts.userId, ip, userAgent: opts.userAgent ?? opts.headers?.get("user-agent") ?? "unknown",
    country, ipType: info?.type ?? null, isProxy: info?.isProxy ?? null, context: opts.context,
  });

  for (const signal of signals) {
    const [recent] = await db
      .select({ id: schema.riskEvent.id })
      .from(schema.riskEvent)
      .where(and(eq(schema.riskEvent.userId, opts.userId), eq(schema.riskEvent.signal, signal), gte(schema.riskEvent.createdAt, sql`now() - interval '24 hours'`)))
      .limit(1);
    if (recent) continue;
    const detail = [
      country ? `IP ${country}` : null,
      accountIso ? `account ${accountIso}` : null,
      info?.type ? `${info.type}${info.risk != null ? ` (risk ${info.risk})` : ""}` : null,
      opts.context,
    ].filter(Boolean).join(" · ");
    await db.insert(schema.riskEvent).values({ userId: opts.userId, signal, points: SIGNALS[signal], detail, ip });
    await db.update(schema.user).set({ riskScore: sql`${schema.user.riskScore} + ${SIGNALS[signal]}` }).where(eq(schema.user.id, opts.userId));
  }

  const blocking = signals.find((s) => BLOCK_MESSAGES[s]);
  return { ip, country, signals, block: SECURITY_MODE === "block" && blocking ? BLOCK_MESSAGES[blocking]! : null };
}

/** Never let a security check crash a page: log and carry on. */
export async function safeAssess(opts: Parameters<typeof assess>[0]): Promise<Assessment | null> {
  try {
    return await assess(opts);
  } catch (e) {
    console.error("[security] assess failed:", e instanceof Error ? e.message : e);
    return null;
  }
}
