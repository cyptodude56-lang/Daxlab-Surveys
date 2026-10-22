import { and, eq, inArray, like, ne, sql } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { REFERRAL_BONUS_PTS } from "./payouts";

// Referral bonus: the referrer earns REFERRAL_BONUS_PTS ($2.50) when a friend who signed up
// with their link has their FIRST cash-out paid. Paying on a real cash-out (not on sign-up)
// means fake accounts never trigger a bonus.

const LOCAL_IPS = new Set(["unknown", "127.0.0.1", "::1", "::ffff:127.0.0.1"]);

export type ReferralOutcome = "paid" | "not_referred" | "not_first" | "already_paid" | "referrer_inactive" | "blocked_same_ip" | "blocked_same_wallet";

/** Call after a withdrawal is marked paid. Safe to call more than once. */
export async function payReferralBonusIfDue(friendId: string): Promise<ReferralOutcome> {
  const db = getDb();
  const [friend] = await db
    .select({ referredById: schema.user.referredById, email: schema.user.email })
    .from(schema.user)
    .where(eq(schema.user.id, friendId))
    .limit(1);
  const referrerId = friend?.referredById;
  if (!referrerId || referrerId === friendId) return "not_referred";

  // Only on the first paid cash-out.
  const paid = await db
    .select({ id: schema.withdrawal.id, destination: schema.withdrawal.destination })
    .from(schema.withdrawal)
    .where(and(eq(schema.withdrawal.userId, friendId), eq(schema.withdrawal.status, "paid")));
  if (paid.length !== 1) return "not_first";

  const refId = `referral:${friendId}`;
  const [already] = await db.select({ id: schema.ledgerEntry.id }).from(schema.ledgerEntry).where(eq(schema.ledgerEntry.refId, refId)).limit(1);
  if (already) return "already_paid";

  const [referrer] = await db.select({ status: schema.user.status }).from(schema.user).where(eq(schema.user.id, referrerId)).limit(1);
  if (!referrer || referrer.status !== "active") return "referrer_inactive";

  // Self-referral checks: same IP address, or the same wallet as any of the referrer's cash-outs.
  const friendIps = (await db.selectDistinct({ ip: schema.deviceSeen.ip }).from(schema.deviceSeen).where(eq(schema.deviceSeen.userId, friendId)))
    .map((r) => r.ip)
    .filter((ip) => !LOCAL_IPS.has(ip));
  const sameIp = friendIps.length
    ? await db.select({ id: schema.deviceSeen.id }).from(schema.deviceSeen)
        .where(and(eq(schema.deviceSeen.userId, referrerId), inArray(schema.deviceSeen.ip, friendIps))).limit(1)
    : [];
  const sameWallet = await db.select({ id: schema.withdrawal.id }).from(schema.withdrawal)
    .where(and(eq(schema.withdrawal.userId, referrerId), eq(schema.withdrawal.destination, paid[0].destination))).limit(1);

  if (sameIp.length || sameWallet.length) {
    const signal = sameWallet.length ? "referral_same_wallet" : "referral_same_ip";
    await db.insert(schema.riskEvent).values([
      { userId: referrerId, signal, points: 30 },
      { userId: friendId, signal, points: 30 },
    ]);
    await db.update(schema.user).set({ riskScore: sql`${schema.user.riskScore} + 30` }).where(inArray(schema.user.id, [referrerId, friendId]));
    // Record a zero-point entry so this is decided once (an admin can still add the bonus by hand).
    await db.insert(schema.ledgerEntry).values({
      userId: referrerId, amountPts: 0, type: "adjustment", status: "available", refId, note: "Referral bonus withheld (review)",
    });
    return sameWallet.length ? "blocked_same_wallet" : "blocked_same_ip";
  }

  await db.insert(schema.ledgerEntry).values({
    userId: referrerId, amountPts: REFERRAL_BONUS_PTS, type: "bonus", status: "available", refId, note: "Referral bonus – a friend cashed out",
  });
  return "paid";
}

/** For the Invite tab: friends who joined, and how many bonuses were earned. */
export async function getReferralStats(userId: string) {
  const db = getDb();
  const [joined] = await db.select({ n: sql<number>`count(*)::int` }).from(schema.user).where(eq(schema.user.referredById, userId));
  const [earned] = await db
    .select({ n: sql<number>`count(*)::int`, pts: sql<number>`coalesce(sum(${schema.ledgerEntry.amountPts}), 0)::int` })
    .from(schema.ledgerEntry)
    .where(and(eq(schema.ledgerEntry.userId, userId), like(schema.ledgerEntry.refId, "referral:%"), ne(schema.ledgerEntry.amountPts, 0)));
  return { joined: joined?.n ?? 0, bonuses: earned?.n ?? 0, bonusPts: earned?.pts ?? 0 };
}
