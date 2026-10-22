import { ActivityList } from "@/components/ActivityList";
import { getActivity, getBalances } from "@/lib/ledger";
import { fmtPts } from "@/lib/mockUser";
import { methodName, MIN_PAYOUT_USD, POINTS_PER_USD, TRUST_LIMITS } from "@/lib/payouts";
import { requireUser } from "@/lib/session";
import { getWithdrawals } from "@/lib/withdrawals";
import { CashoutForm } from "./CashoutForm";

export const metadata = { title: "Cash out – DaxLab Surveys" };

const STATUS_LABEL: Record<string, string> = { pending: "In review", approved: "Approved – sending", paid: "Paid", rejected: "Rejected – points refunded" };

export default async function CashoutPage() {
  const me = await requireUser();
  const [balances, activity, withdrawals] = await Promise.all([getBalances(me.id), getActivity(me.id), getWithdrawals(me.id, 5)]);
  const trust = (me.trustLevel ?? "bronze") as keyof typeof TRUST_LIMITS;
  const limit = TRUST_LIMITS[trust] ?? TRUST_LIMITS.bronze;
  const hasOpenRequest = withdrawals.some((w) => w.status === "pending" || w.status === "approved");
  const available = Math.max(balances.available, 0);

  return (
    <div className="mx-auto flex w-full max-w-[1000px] flex-col gap-4 px-4 pb-8 pt-6 sm:px-6 lg:pt-10">
      <h1 className="text-2xl font-extrabold tracking-tight">Cash out</h1>

      {/* Desktop: activity on the left, cash-out options on the right. Phones: cash-out first. */}
      <div className="flex flex-col gap-6 lg:flex-row-reverse lg:items-start lg:gap-8">
        <div className="flex w-full flex-col gap-4 lg:max-w-[460px] lg:flex-none">
          <div className="flex flex-col gap-3 rounded-[22px] bg-brand p-5 text-on-brand">
            <div className="flex items-end justify-between">
              <div className="flex flex-col gap-0.5">
                <span className="text-[13px] font-semibold">Available</span>
                <span className="text-[32px] font-extrabold tracking-tight">{fmtPts(available)} pts</span>
                <span className="text-sm font-medium">≈ ${(available / POINTS_PER_USD).toFixed(2)}</span>
              </div>
              <div className="flex flex-col items-end gap-0.5">
                <span className="text-xs font-semibold">Pending</span>
                <span className="text-base font-extrabold">{fmtPts(balances.pending)} pts</span>
              </div>
            </div>
            <div className="h-px bg-black/15" />
            <span className="text-[13px] font-semibold capitalize">
              {trust} accounts: up to ${limit} per cash-out · limit grows with clean history
            </span>
          </div>

          {available < MIN_PAYOUT_USD * POINTS_PER_USD && !hasOpenRequest ? (
            <p className="rounded-xl border border-line bg-white p-4 text-sm text-muted">
              You need at least {fmtPts(MIN_PAYOUT_USD * POINTS_PER_USD)} available points (${MIN_PAYOUT_USD}) to cash out in USDT. Keep taking surveys!
            </p>
          ) : (
            <CashoutForm availablePts={available} limitUsd={limit} hasOpenRequest={hasOpenRequest} />
          )}

          {withdrawals.length > 0 && (
            <section aria-labelledby="cashouts-title" className="flex flex-col gap-2">
              <h2 id="cashouts-title" className="mt-2 text-sm font-bold">Your cash-outs</h2>
              <ul className="flex flex-col rounded-card border border-line bg-white">
                {withdrawals.map((w, i) => (
                  <li key={w.id} className={`flex items-center justify-between gap-3 px-4 py-3 text-sm ${i < withdrawals.length - 1 ? "border-b border-line" : ""}`}>
                    <span className="font-semibold">${(w.amountPts / POINTS_PER_USD).toFixed(2)} · {methodName(w.method)}</span>
                    <span className={w.status === "paid" ? "font-bold text-ink" : "font-semibold text-muted"}>{STATUS_LABEL[w.status] ?? w.status}</span>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>

        <div className="min-w-0 flex-1 lg:sticky lg:top-6">
          <ActivityList items={activity} />
        </div>
      </div>
    </div>
  );
}
