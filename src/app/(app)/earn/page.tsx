import Link from "next/link";
import { IconCheck } from "@/components/Icons";
import { providers } from "@/lib/providers";
import { fmtPts } from "@/lib/mockUser";
import { MIN_PAYOUT_USD, POINTS_PER_USD, STREAK_BONUS_PTS, STREAK_DAYS } from "@/lib/payouts";
import { getStreak, type Streak } from "@/lib/streak";
import { getBalances } from "@/lib/ledger";
import { getProfileProgress } from "@/lib/profileData";
import { requireUser } from "@/lib/session";
import { Greeting } from "./Greeting";
import { SurveyList } from "./SurveyList";

export const metadata = { title: "Earn – DaxLab Surveys" };

// The minimum cash-out is the first goal.
const MIN_CASHOUT_PTS = MIN_PAYOUT_USD * POINTS_PER_USD;

/** Half-circle gauge: how close the balance is to the minimum cash-out. */
function BalanceCard({ points }: { points: number }) {
  const pct = Math.min(points / MIN_CASHOUT_PTS, 1);
  const ready = points >= MIN_CASHOUT_PTS;
  const arc = Math.PI * 80; // length of the semicircle (r = 80)
  return (
    <section aria-label="Your balance" className="flex flex-col items-center gap-3 rounded-card border border-line bg-white p-5">
      <div className="w-full max-w-[240px]">
        <div className="relative">
          <svg viewBox="0 0 200 110" className="w-full" aria-hidden="true">
            <path d="M20 100 A80 80 0 0 1 180 100" fill="none" stroke="var(--color-track)" strokeWidth="16" strokeLinecap="round" />
            {pct > 0 && (
              <path d="M20 100 A80 80 0 0 1 180 100" fill="none" stroke="var(--color-brand)" strokeWidth="16" strokeLinecap="round"
                strokeDasharray={`${arc * pct} ${arc}`} />
            )}
          </svg>
          {/* Number sits inside the arc, clear of the stroke */}
          <span className="absolute inset-x-0 bottom-0 text-center text-[34px] font-extrabold leading-none tracking-tight">{fmtPts(points)}</span>
        </div>
        {/* Scale labels line up under the two ends of the arc */}
        <div className="mt-1.5 flex justify-between px-[4%] text-xs text-subtle">
          <span>0</span>
          <span>{fmtPts(MIN_CASHOUT_PTS)}</span>
        </div>
      </div>
      <p className="-mt-1 text-center text-sm font-semibold text-muted">
        {ready ? "You're ready to cash out!" : `${fmtPts(MIN_CASHOUT_PTS - points)} pts to your first cash-out`}
      </p>
      <Link href="/cashout"
        className="flex h-12 w-full max-w-[240px] items-center justify-center rounded-full bg-cta text-base font-extrabold text-on-cta transition-colors hover:bg-cta-hover">
        Cash out
      </Link>
    </section>
  );
}

/** Weekly streak: a survey a day; day 7 in a row pays a bonus, then it starts over. */
function StreakCard({ streak }: { streak: Streak }) {
  const { days, doneToday } = streak;
  const status =
    days === 0 ? "Take a survey today to start your streak."
    : doneToday ? (days >= STREAK_DAYS ? "Streak complete – bonus added!" : `Day ${days} done. Come back tomorrow for day ${days + 1}.`)
    : `Day ${days} done. Take a survey today to keep it going.`;
  return (
    <section aria-label="Daily streak bonus" className="flex flex-col gap-3 rounded-card border border-line bg-white p-4">
      <div className="flex items-center justify-between">
        <span className="rounded-md border border-line px-2 py-0.5 text-[11px] font-bold tracking-wide text-muted">BONUS</span>
        <span className="flex items-center gap-1.5 text-xs font-bold text-ink">
          <span className={`h-2 w-2 rounded-full ${doneToday ? "bg-brand" : "bg-track"}`} aria-hidden="true" /> {doneToday ? "Done today" : "Not done today"}
        </span>
      </div>
      <div className="flex flex-col gap-1">
        <h2 className="text-lg font-extrabold text-brand-strong">Daily streak</h2>
        <p className="text-sm leading-snug text-muted">Complete at least 1 survey a day. Day {STREAK_DAYS} in a row pays <strong className="text-ink">+{STREAK_BONUS_PTS} pts</strong>.</p>
      </div>
      <ol className="flex justify-between" aria-label={`${days} of ${STREAK_DAYS} days done`}>
        {Array.from({ length: STREAK_DAYS }, (_, i) => {
          const done = i < days;
          return (
            <li key={i} className="flex flex-col items-center gap-1">
              <span className={`flex h-7 w-7 items-center justify-center rounded-full ${done ? "bg-brand text-on-brand" : "bg-track"}`}>
                {done && <IconCheck size={16} />}
              </span>
              <span className="text-[11px] text-subtle">{i === 0 ? "Day 1" : i + 1}</span>
            </li>
          );
        })}
      </ol>
      <p className="text-xs font-semibold text-muted">{status}</p>
    </section>
  );
}

function ProfileCard({ done, total }: { done: number; total: number }) {
  const pct = Math.round((done / total) * 100);
  return (
    <Link href="/profile?tab=questions" aria-label="Complete your profile questions"
      className="flex flex-col gap-2.5 rounded-card border border-line bg-white p-4 transition-colors hover:border-brand">
      <span className="font-bold">{done === total ? "Profile complete" : "Complete your profile"}</span>
      <span className="text-sm text-muted">
        Profile questions match you to more surveys. {done} of {total} done.
      </span>
      <div className="h-2 rounded-full bg-track">
        <div className="h-2 rounded-full bg-brand" style={{ width: `${pct}%` }} />
      </div>
    </Link>
  );
}

export default async function EarnPage() {
  const me = await requireUser();
  // In production the mock provider is off unless ENABLE_MOCK=1; then the list is simply empty.
  const surveys = providers.mock ? await providers.mock.listSurveys({ id: me.id, country: me.country ?? "US" }) : [];
  const [progress, balances, streak] = await Promise.all([getProfileProgress(me.id), getBalances(me.id), getStreak(me.id)]);
  const points = Math.max(balances.available, 0);
  const firstName = (me.name || me.email.split("@")[0]).split(" ")[0];

  return (
    <div className="flex flex-col gap-5 px-4 pb-6 pt-6 sm:px-6 lg:flex-row lg:items-start lg:gap-8 lg:pt-10">
      {/* Main column */}
      <div className="flex min-w-0 flex-1 flex-col gap-5">
        <Greeting name={firstName} />

        {/* On phones the balance sits above the list; on desktop it moves to the sidebar */}
        <div className="lg:hidden">
          <BalanceCard points={points} />
        </div>

        <SurveyList surveys={surveys} />
      </div>

      {/* Sidebar */}
      <aside className="flex flex-col gap-4 lg:sticky lg:top-6 lg:w-[300px] lg:flex-none">
        <div className="hidden lg:block">
          <BalanceCard points={points} />
        </div>
        <StreakCard streak={streak} />
        <ProfileCard done={progress.done} total={progress.total} />
      </aside>
    </div>
  );
}
