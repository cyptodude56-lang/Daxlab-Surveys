import { NextResponse, type NextRequest } from "next/server";
import { SUPPORTED_ISO } from "@/lib/countries";

// Country lock: visitors outside the supported countries (src/lib/countries.ts) get a
// "not available" page for EVERY address on the site. Runs before anything else.
//
//   GEO_BLOCK=1          turn the lock on (Vercel). Off when unset, e.g. on your computer.
//   GEO_BYPASS_TOKEN=…   secret that lets you (the owner) in from anywhere:
//                        open https://<site>/?bypass=<token> once per browser.
//
// Survey providers' servers can be anywhere, so their postback address is never blocked.

const ALWAYS_OPEN = ["/api/postback/", "/api/health/"];
const BYPASS_COOKIE = "dax_geo_ok";

async function sha256(text: string) {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return Array.from(new Uint8Array(buf), (b) => b.toString(16).padStart(2, "0")).join("");
}

export async function middleware(req: NextRequest) {
  if (process.env.GEO_BLOCK !== "1") return NextResponse.next();
  const { pathname, searchParams } = req.nextUrl;
  if (ALWAYS_OPEN.some((p) => pathname.startsWith(p))) return NextResponse.next();

  // Vercel sets this header on every request (clients can't override it). Missing = not on Vercel.
  const country = req.headers.get("x-vercel-ip-country") ?? (process.env.TRUST_CLOUDFLARE === "1" ? req.headers.get("cf-ipcountry") : null);
  if (!country || SUPPORTED_ISO.has(country)) return NextResponse.next();

  // Owner bypass.
  const token = process.env.GEO_BYPASS_TOKEN;
  if (token && token.length >= 16) {
    const expected = await sha256(`geo-bypass:${token}`);
    if (req.cookies.get(BYPASS_COOKIE)?.value === expected) return NextResponse.next();
    if (searchParams.get("bypass") === token) {
      const clean = req.nextUrl.clone();
      clean.searchParams.delete("bypass");
      const res = NextResponse.redirect(clean);
      res.cookies.set(BYPASS_COOKIE, expected, { httpOnly: true, secure: true, sameSite: "lax", path: "/", maxAge: 60 * 60 * 24 * 365 });
      return res;
    }
  }

  if (pathname.startsWith("/api/")) {
    return NextResponse.json({ ok: false, error: "not available in your country" }, { status: 403 });
  }
  return new NextResponse(BLOCKED_HTML, {
    status: 403,
    headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" },
  });
}

export const config = {
  // Everything except Next's own static files.
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};

const BLOCKED_HTML = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex"><title>Not available in your country – DaxLab Surveys</title>
<style>body{margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;background:#fff;color:#111;font-family:-apple-system,"Segoe UI",Arial,sans-serif;padding:24px;box-sizing:border-box}
main{max-width:420px;text-align:center}.logo{font-weight:800;font-size:20px;margin-bottom:28px}.logo span{color:#F97316}
h1{font-size:26px;margin:0 0 12px}p{color:#4d4d4d;line-height:1.55;margin:0 0 10px}small{color:#666}</style></head>
<body><main><div class="logo">DaxLab <span>Surveys</span></div>
<h1>Not available in your country</h1>
<p>DaxLab Surveys is currently open in the United States, Canada, the United Kingdom, Australia, parts of Western Europe and Latin America, South Africa and Egypt.</p>
<p>If you're in one of these countries and using a VPN or proxy, turn it off and reload the page.</p>
<small>We'll announce new countries as we open them.</small></main></body></html>`;
