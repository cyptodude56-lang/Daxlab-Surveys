import Link from "next/link";
import { IconCheck } from "@/components/Icons";
import { SignOutButton } from "@/components/SignOutButton";
import { CopyLink } from "@/components/profile/CopyLink";
import { FaqList } from "@/components/profile/FaqList";
import { PhoneVerify } from "@/components/profile/PhoneVerify";
import { eq } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { DIAL_CODES } from "@/lib/phone";
import { FAQ_GROUPS, TOP_QUESTIONS } from "@/lib/faq";
import { fmtPts } from "@/lib/mockUser";
import { POINTS_PER_USD, REFERRAL_BONUS_PTS } from "@/lib/payouts";
import { getReferralStats } from "@/lib/referrals";
import { isAdmin } from "@/lib/admin";
import { getTotals } from "@/lib/ledger";
import { getProfileAnswers } from "@/lib/profileData";
import { PROFILE_QUESTIONS } from "@/lib/profileQuestions";
import { requireUser } from "@/lib/session";
import { saveProfileAnswers } from "./actions";

export const metadata = { title: "Profile – DaxLab Surveys" };

const TABS = [
  { id: "questions", label: "Profile questions" },
  { id: "verification", label: "Verification" },
  { id: "invite", label: "Invite friends" },
  { id: "faq", label: "Help & FAQ" },
] as const;
type Tab = (typeof TABS)[number]["id"];


function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-3 text-sm">
      <span className="text-muted">{label}</span>
      <span className="font-extrabold">{value}</span>
    </div>
  );
}

function QuestionsTab({ answers, saved }: { answers: Record<string, string>; saved: boolean }) {
  const done = PROFILE_QUESTIONS.filter((q) => answers[q.key]).length;
  const pct = Math.round((done / PROFILE_QUESTIONS.length) * 100);
  return (
    <form action={saveProfileAnswers} className="flex flex-col gap-5">
      <div className="flex flex-col gap-2 rounded-card border border-line bg-white p-4">
        <div className="flex justify-between text-sm">
          <span className="font-bold">{done} of {PROFILE_QUESTIONS.length} answered</span>
          <span className="text-subtle">{pct}%</span>
        </div>
        <div className="h-2 rounded-full bg-track">
          <div className="h-2 rounded-full bg-brand" style={{ width: `${pct}%` }} />
        </div>
        <p className="text-sm text-muted">Survey partners use these answers to match you. A complete profile means more surveys and fewer screen-outs.</p>
      </div>

      {saved && <p role="status" className="rounded-xl border border-brand bg-white p-3 text-sm font-semibold">Saved. Your answers will be used for new survey matches.</p>}

      <div className="flex flex-col rounded-card border border-line bg-white">
        {PROFILE_QUESTIONS.map((q, i) => (
          <div key={q.key} className={`flex flex-col gap-2 p-4 ${i < PROFILE_QUESTIONS.length - 1 ? "border-b border-line" : ""}`}>
            <label htmlFor={q.key} className="flex items-center justify-between gap-3 text-[15px] font-semibold">
              {q.label}
              {answers[q.key] && <IconCheck size={18} className="flex-none text-brand-strong" />}
            </label>
            <select id={q.key} name={q.key} defaultValue={answers[q.key] ?? ""}
              className="h-12 rounded-xl border-[1.5px] border-line bg-white px-3 text-base focus:border-brand">
              <option value="" disabled>Choose an answer</option>
              {q.options.map((o) => <option key={o}>{o}</option>)}
            </select>
          </div>
        ))}
      </div>

      <button type="submit" className="h-[54px] rounded-btn bg-cta text-[17px] font-extrabold text-on-cta transition-colors hover:bg-cta-hover">
        Save answers
      </button>
    </form>
  );
}

type PhoneState = { number: string | null; verified: boolean };

function maskPhone(n: string) {
  return n.length > 6 ? `${n.slice(0, -4).replace(/\d(?=\d{2})/g, "•")}${n.slice(-4)}` : n;
}

function VerificationTab({ emailVerified, email, phone, country }: { emailVerified: boolean; email: string; phone: PhoneState; country: string | null }) {
  const rows = [
    { title: "Email", detail: email, done: emailVerified, note: emailVerified ? "Verified" : "Check your inbox" },
    {
      title: "Phone number",
      detail: phone.verified && phone.number ? maskPhone(phone.number) : "One-time +100 pts bonus",
      done: phone.verified,
      note: phone.verified ? "Verified" : "+100 pts",
      phone: true,
    },
    { title: "Identity (ID check)", detail: "Only needed for large cash-outs", done: false, note: "Not required yet" },
  ];
  return (
    <div className="flex flex-col gap-4">
      <p className="text-sm text-muted">Verified accounts get higher cash-out limits and are matched to more surveys.</p>
      <ul className="flex flex-col rounded-card border border-line bg-white">
        {rows.map((r, i) => (
          <li key={r.title} className={`flex flex-col gap-2 p-4 ${i < rows.length - 1 ? "border-b border-line" : ""}`}>
            <div className="flex items-center gap-3">
              <span className={`flex h-9 w-9 flex-none items-center justify-center rounded-full ${r.done ? "bg-brand text-on-brand" : "bg-track text-subtle"}`}>
                {r.done ? <IconCheck size={18} /> : <span className="h-2 w-2 rounded-full bg-current" />}
              </span>
              <div className="flex min-w-0 flex-1 flex-col">
                <span className="font-bold">{r.title}</span>
                <span className="truncate text-sm text-subtle">{r.detail}</span>
              </div>
              <span className={`text-sm font-bold ${r.done ? "text-brand-strong" : r.phone ? "text-ink" : "text-muted"}`}>{r.note}</span>
            </div>
            {r.phone && !r.done && <PhoneVerify dialCode={country ? (DIAL_CODES[country] ?? null) : null} country={country} />}
          </li>
        ))}
      </ul>
    </div>
  );
}

function InviteTab({ link, joined, bonusPts }: { link: string; joined: number; bonusPts: number }) {
  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-3 rounded-card bg-brand p-5 text-on-brand">
        <span className="text-sm font-semibold">Earn ${(REFERRAL_BONUS_PTS / POINTS_PER_USD).toFixed(2)} ({fmtPts(REFERRAL_BONUS_PTS)} pts) per friend</span>
        <div className="flex gap-8">
          <div className="flex flex-col">
            <span className="text-[40px] font-extrabold leading-none">{joined}</span>
            <span className="text-xs font-semibold">friends joined</span>
          </div>
          <div className="flex flex-col">
            <span className="text-[40px] font-extrabold leading-none">${(bonusPts / POINTS_PER_USD).toFixed(2)}</span>
            <span className="text-xs font-semibold">earned from referrals</span>
          </div>
        </div>
        <span className="text-sm">You get the bonus when a friend who joined with your link gets their first cash-out paid.</span>
      </div>
      <div className="flex flex-col gap-2 rounded-card border border-line bg-white p-4">
        <span className="font-bold">Your referral link</span>
        <CopyLink url={link} />
        <p className="text-xs text-subtle">Bonuses are only paid for real, new people. Self-referrals, shared devices or wallets, and duplicate accounts don&apos;t count.</p>
      </div>
    </div>
  );
}

export default async function ProfilePage({ searchParams }: { searchParams: Promise<{ tab?: string; saved?: string }> }) {
  const me = await requireUser();
  const { tab: rawTab, saved } = await searchParams;
  const tab: Tab = TABS.some((t) => t.id === rawTab) ? (rawTab as Tab) : "questions";

  const [answers, refStats, totals, phoneRow] = await Promise.all([
    getProfileAnswers(me.id),
    getReferralStats(me.id),
    getTotals(me.id),
    // Read fresh from the database (the session cookie can be up to 5 minutes old).
    getDb().select({ number: schema.user.phoneNumber, verified: schema.user.phoneNumberVerified }).from(schema.user).where(eq(schema.user.id, me.id)).limit(1),
  ]);
  const phone: PhoneState = phoneRow[0] ?? { number: null, verified: false };
  const displayName = me.name || me.email.split("@")[0];
  const initials = displayName.slice(0, 2).toUpperCase();
  const memberSince = new Date(me.createdAt).getFullYear();
  const baseUrl = process.env.BETTER_AUTH_URL ?? "http://localhost:3000";

  return (
    <div className="mx-auto flex w-full max-w-[1000px] flex-col gap-6 px-4 pb-8 pt-6 sm:px-6 lg:flex-row lg:items-start lg:pt-10">
      {/* Left column: summary + menu */}
      <aside className="flex flex-col gap-5 lg:sticky lg:top-6 lg:w-[280px] lg:flex-none">
        <section aria-label="Account summary" className="flex flex-col items-center gap-3 rounded-card border border-line bg-white p-5">
          <div className="flex h-16 w-16 items-center justify-center rounded-full bg-brand text-xl font-extrabold text-on-brand">{initials}</div>
          <div className="flex flex-col items-center">
            <span className="text-lg font-extrabold capitalize">{displayName}</span>
            <span className="text-xs text-subtle">Member since {memberSince} · {me.country}</span>
          </div>
          <div className="h-px w-full bg-line" />
          <div className="flex w-full flex-col gap-2.5">
            <Stat label="Lifetime points" value={fmtPts(totals.lifetimePts)} />
            <Stat label="All-time earnings" value={`$${(totals.lifetimePts / POINTS_PER_USD).toFixed(2)}`} />
            <Stat label="Earned this year" value={fmtPts(totals.thisYearPts)} />
            <Stat label="Cashed out" value={`$${(totals.cashedOutPts / POINTS_PER_USD).toFixed(2)}`} />
            <Stat label="Friends referred" value={String(refStats.joined)} />
            <Stat label="Trust level" value={(me.trustLevel ?? "bronze").replace(/^./, (c) => c.toUpperCase())} />
          </div>
        </section>

        <nav aria-label="Profile sections" className="flex flex-col rounded-card border border-line bg-white p-2">
          <span className="px-3 pb-1 pt-2 text-xs font-bold uppercase tracking-wide text-subtle">Settings</span>
          {TABS.map((t) => {
            const on = t.id === tab;
            return (
              <Link key={t.id} href={`/profile?tab=${t.id}`} aria-current={on ? "page" : undefined}
                className={`flex min-h-11 items-center justify-between rounded-xl px-3 text-[15px] transition-colors ${on ? "bg-track font-bold" : "font-medium hover:bg-track"}`}>
                {t.label}
                {t.id === "questions" && (
                  <span className="text-xs text-subtle">
                    {PROFILE_QUESTIONS.filter((q) => answers[q.key]).length}/{PROFILE_QUESTIONS.length}
                  </span>
                )}
              </Link>
            );
          })}
          {isAdmin(me) && (
            <Link href="/admin" className="mt-1 flex min-h-11 items-center justify-between rounded-xl border-t border-line px-3 pt-1 text-[15px] font-bold text-brand-strong hover:bg-track">
              Admin panel <span aria-hidden="true">→</span>
            </Link>
          )}
        </nav>

        <div className="hidden flex-col gap-2 lg:flex">
          <SignOutButton />
          <p className="text-center text-xs text-subtle">Signed in as {me.email}</p>
        </div>
      </aside>

      {/* Main column */}
      <main className="flex min-w-0 flex-1 flex-col gap-4">
        <h1 className="text-2xl font-extrabold tracking-tight">{TABS.find((t) => t.id === tab)?.label}</h1>
        {tab === "questions" && <QuestionsTab answers={answers} saved={saved === "1"} />}
        {tab === "verification" && <VerificationTab emailVerified={me.emailVerified} email={me.email} phone={phone} country={me.country ?? null} />}
        {tab === "invite" && <InviteTab link={`${baseUrl}/signup?ref=${me.id}`} joined={refStats.joined} bonusPts={refStats.bonusPts} />}
        {tab === "faq" && <FaqList top={TOP_QUESTIONS} groups={FAQ_GROUPS} />}

        <div className="flex flex-col gap-2 lg:hidden">
          <SignOutButton />
          <p className="text-center text-xs text-subtle">Signed in as {me.email}</p>
        </div>
      </main>
    </div>
  );
}
