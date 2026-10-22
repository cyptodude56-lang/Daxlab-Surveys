import Link from "next/link";
import { Logo } from "@/components/Logo";
import { IconCheck } from "@/components/Icons";
import { FIRST_REVIEW_HOURS, MIN_PAYOUT_USD, REVIEW_HOURS } from "@/lib/payouts";

const btnPrimary =
  "inline-flex items-center justify-center rounded-btn bg-cta px-7 py-4 text-[17px] font-bold text-on-cta no-underline transition-colors hover:bg-cta-hover";
const btnGhost =
  "inline-flex items-center justify-center rounded-btn border-[1.5px] border-line bg-white px-7 py-4 text-[17px] font-semibold text-ink no-underline transition-colors hover:border-ink";

const preview = [
  { id: "48213", min: 8, pts: "650" },
  { id: "48377", min: 3, pts: "240" },
  { id: "49102", min: 15, pts: "1,200" },
];

const steps = [
  ["Create your account", "Sign up with email or Google and fill in a short profile so we can match you to surveys."],
  ["Take surveys", "Pick any survey on your wall. Answer honestly and carefully – every completion adds points."],
  ["Cash out", `Once you reach $${MIN_PAYOUT_USD}, withdraw in USDT on Solana, BEP-20 or TRC-20.`],
];

const payouts = [
  ["USDT · Solana", "Fast, low fees"],
  ["USDT · BEP-20", "BNB Smart Chain"],
  ["USDT · TRC-20", "Tron network"],
  [`$${MIN_PAYOUT_USD} minimum`, `Reviewed within ${REVIEW_HOURS} hours`],
];

const faqs = [
  ["Why was I screened out of a survey?", "Researchers look for specific groups of people. If you don't match, the survey ends early. It's normal – just try the next one."],
  ["Why were my points reversed?", "Our partners review answers. Rushed, inconsistent or VPN-based completions can be reversed. Answer honestly and take your time."],
  ["How long do payouts take?", `Cash-outs are reviewed within ${REVIEW_HOURS} hours, then sent. Your first cash-out can take up to ${FIRST_REVIEW_HOURS} hours.`],
  ["Can I have more than one account?", "No. One account per person and device. Duplicate accounts are closed."],
];

export default function Landing() {
  return (
    <div className="min-h-screen bg-page">
      <header className="border-b border-line">
        <div className="mx-auto flex max-w-[1160px] flex-wrap items-center justify-between gap-4 px-4 py-4 sm:px-6">
          <Logo />
          <nav aria-label="Main" className="flex flex-wrap items-center gap-x-6 gap-y-2 text-[15px] font-medium">
            <a href="#how" className="hidden text-muted sm:inline">How it works</a>
            <a href="#payouts" className="hidden text-muted sm:inline">Payouts</a>
            <a href="#faq" className="hidden text-muted sm:inline">FAQ</a>
            <Link href="/login" className="text-muted">Log in</Link>
            <Link href="/signup" className="rounded-xl bg-cta px-5 py-3 font-bold text-on-cta transition-colors hover:bg-cta-hover">Sign up free</Link>
          </nav>
        </div>
      </header>

      <section className="mx-auto flex max-w-[1160px] flex-wrap items-center gap-12 px-4 pb-16 pt-14 sm:px-6 sm:pt-20">
        <div className="flex min-w-0 flex-[1_1_420px] flex-col gap-6">
          <h1 className="text-[clamp(38px,6vw,60px)] font-extrabold leading-[1.05] tracking-[-0.03em]">
            Share your opinion.<br />
            <span className="text-brand-strong">Get paid for it.</span>
          </h1>
          <p className="max-w-[520px] text-[19px] leading-relaxed text-muted">
            Take paid surveys from trusted research partners, earn points on every completion and cash out in USDT crypto.
          </p>
          <div className="flex flex-wrap gap-3">
            <Link href="/signup" className={btnPrimary}>Create free account</Link>
            <a href="#how" className={btnGhost}>See how it works</a>
          </div>
          <div className="flex flex-wrap gap-5 text-sm text-muted">
            {[`Cash out from $${MIN_PAYOUT_USD}`, "New surveys daily", "Works on any phone"].map((t) => (
              <span key={t} className="flex items-center gap-1.5"><IconCheck size={18} className="text-brand-strong" />{t}</span>
            ))}
          </div>
        </div>

        <div className="flex min-w-0 flex-[1_1_340px] justify-center">
          <div className="flex w-full max-w-[380px] flex-col gap-4 rounded-[28px] border border-line bg-white p-5 shadow-[0_24px_60px_rgba(0,0,0,0.08)]">
            <div className="flex flex-col gap-1 rounded-[20px] bg-brand p-5 text-on-brand">
              <span className="text-[13px] font-semibold">Your balance</span>
              <span className="text-[34px] font-extrabold tracking-tight">4,250 pts</span>
              <span className="text-sm font-medium">≈ $4.25 · Example account</span>
            </div>
            {preview.map((s) => (
              <div key={s.id} className="flex items-center gap-3 rounded-2xl bg-white p-3.5">
                <div className="flex h-11 w-11 flex-none items-center justify-center rounded-xl bg-brand font-extrabold text-on-brand">{s.min}m</div>
                <div className="flex flex-1 flex-col gap-0.5">
                  <span className="text-[15px] font-semibold">Survey #{s.id}</span>
                  <span className="text-[13px] text-subtle">{s.min} min</span>
                </div>
                <span className="font-extrabold text-brand-strong">+{s.pts}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section id="how" className="mx-auto flex max-w-[1160px] flex-col gap-10 px-4 py-16 sm:px-6">
        <div className="flex flex-col items-center gap-2.5 text-center">
          <h2 className="text-[clamp(28px,4vw,40px)] font-extrabold tracking-tight">How it works</h2>
          <p className="max-w-[560px] text-[17px] text-muted">Three steps from sign-up to your first cash-out.</p>
        </div>
        <div className="grid grid-cols-[repeat(auto-fit,minmax(260px,1fr))] gap-5">
          {steps.map(([title, body], i) => (
            <div key={title} className="flex flex-col gap-3 rounded-[22px] bg-white p-7">
              <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand text-[19px] font-extrabold text-on-brand">{i + 1}</span>
              <h3 className="text-[21px] font-bold">{title}</h3>
              <p className="leading-relaxed text-muted">{body}</p>
            </div>
          ))}
        </div>
      </section>

      <section id="payouts">
        <div className="mx-auto flex max-w-[1160px] flex-wrap items-center gap-12 px-4 py-16 sm:px-6">
          <div className="flex min-w-0 flex-[1_1_380px] flex-col gap-3.5">
            <h2 className="text-[clamp(28px,4vw,40px)] font-extrabold tracking-tight">Cash out your way</h2>
            <p className="text-[17px] leading-relaxed text-muted">
              1,000 points = $1.00. Cash-outs are paid in USDT to your wallet on Solana, BNB Smart Chain (BEP-20) or Tron (TRC-20). Each one is reviewed for security first.
            </p>
            <p className="text-[15px] text-muted">
              <strong className="text-ink">Available in:</strong> United States, Canada, United Kingdom, Australia, Western Europe, Latin America, South Africa, Egypt and more.
            </p>
          </div>
          <div className="grid min-w-0 flex-[1_1_420px] grid-cols-2 gap-3.5">
            {payouts.map(([name, sub]) => (
              <div key={name} className="flex flex-col gap-1.5 rounded-[18px] border border-line bg-white p-5">
                <span className="text-[17px] font-bold">{name}</span>
                <span className="text-sm text-subtle">{sub}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section id="faq" className="mx-auto flex max-w-[820px] flex-col gap-3.5 px-4 py-16 sm:px-6">
        <h2 className="mb-3 text-center text-[clamp(28px,4vw,40px)] font-extrabold tracking-tight">Questions</h2>
        {faqs.map(([q, a], i) => (
          <details key={q} open={i === 0} className="rounded-2xl bg-white px-[22px] py-[18px]">
            <summary className="cursor-pointer text-[17px] font-bold">{q}</summary>
            <p className="mt-3 leading-relaxed text-muted">{a}</p>
          </details>
        ))}
      </section>

      <section className="mx-auto max-w-[1160px] px-4 pb-16 sm:px-6">
        <div className="flex flex-wrap items-center justify-between gap-6 rounded-[28px] bg-brand px-8 py-12 text-on-brand">
          <div className="flex flex-[1_1_320px] flex-col gap-2">
            <h2 className="text-[clamp(26px,3.5vw,36px)] font-extrabold tracking-tight">Your first survey is waiting.</h2>
            <p className="text-[17px] font-medium">Join free in under a minute.</p>
          </div>
          <Link href="/signup" className="rounded-btn bg-white px-7 py-4 text-[17px] font-extrabold text-ink">Create free account</Link>
        </div>
      </section>

      <footer className="border-t border-line">
        <div className="mx-auto flex max-w-[1160px] flex-wrap justify-between gap-4 px-4 py-8 text-sm text-muted sm:px-6">
          <span>© 2026 DaxLab Surveys · 18+ only</span>
          <div className="flex flex-wrap gap-5">
            <Link href="/terms" className="text-brand-strong hover:text-ink">Terms</Link>
            <Link href="/privacy" className="text-brand-strong hover:text-ink">Privacy</Link>
            <Link href="/privacy#cookies" className="text-brand-strong hover:text-ink">Cookie policy</Link>
            <Link href="/support" className="text-brand-strong hover:text-ink">Support</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
