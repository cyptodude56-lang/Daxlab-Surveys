import Link from "next/link";
import { desc, eq } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { methodName } from "@/lib/payouts";
import { approveWithdrawal, markWithdrawalPaid, rejectWithdrawal } from "../actions";
import { btnGhost, btnPrimary, fmtDate, input, Table, usd } from "../ui";

export const dynamic = "force-dynamic";

const FILTERS = ["pending", "approved", "paid", "rejected"] as const;
type Filter = (typeof FILTERS)[number];

export default async function AdminWithdrawals({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  const { status: raw } = await searchParams;
  const status: Filter = FILTERS.includes(raw as Filter) ? (raw as Filter) : "pending";

  const rows = await getDb()
    .select({ w: schema.withdrawal, email: schema.user.email, risk: schema.user.riskScore, userStatus: schema.user.status, trust: schema.user.trustLevel })
    .from(schema.withdrawal)
    .innerJoin(schema.user, eq(schema.user.id, schema.withdrawal.userId))
    .where(eq(schema.withdrawal.status, status))
    .orderBy(desc(schema.withdrawal.createdAt))
    .limit(100);

  return (
    <div className="flex flex-col gap-5">
      <h1 className="text-2xl font-extrabold tracking-tight">Withdrawals</h1>
      <nav aria-label="Filter" className="flex flex-wrap gap-2">
        {FILTERS.map((f) => (
          <Link key={f} href={`/admin/withdrawals?status=${f}`} aria-current={f === status ? "page" : undefined}
            className={`rounded-full border px-4 py-1.5 text-sm font-semibold capitalize ${f === status ? "border-brand bg-brand text-on-brand" : "border-line hover:border-ink"}`}>
            {f}
          </Link>
        ))}
      </nav>

      {status === "pending" && <p className="text-sm text-muted">Review each request. Approve when the hold time has passed and nothing looks wrong; reject to refund the points.</p>}
      {status === "approved" && <p className="text-sm text-muted">Send the money (manually for now), paste the transaction reference, then mark as paid.</p>}

      {rows.length === 0 ? (
        <p className="rounded-card border border-line p-4 text-sm text-muted">Nothing here.</p>
      ) : (
        <Table head={["Requested", "User", "Amount", "Method → destination", "Checks", "Action"]}>
          {rows.map(({ w, email, risk, userStatus, trust }) => {
            const holdOver = w.holdUntil <= new Date();
            return (
              <tr key={w.id}>
                <td>
                  <div>{fmtDate(w.confirmedAt ?? w.createdAt)}</div>
                  <div className="text-xs text-subtle">#{w.id}</div>
                </td>
                <td>
                  <Link href={`/admin/users/${w.userId}`} className="font-semibold underline">{email}</Link>
                  <div className="text-xs text-subtle capitalize">{trust} · {userStatus}</div>
                </td>
                <td className="font-extrabold">{usd(w.amountPts)}</td>
                <td>
                  <div className="font-semibold">{methodName(w.method)}</div>
                  <div className="break-all text-xs text-muted">{w.destination}</div>
                </td>
                <td className="text-xs">
                  <div className={risk >= 30 ? "font-bold" : ""}>Risk score: {risk}</div>
                  {w.flags && <div className="font-bold">Flag: {w.flags.replaceAll("_", " ")}</div>}
                  {status === "pending" && <div>{holdOver ? "Hold finished" : `On hold until ${fmtDate(w.holdUntil)}`}</div>}
                  {w.adminNote && <div className="text-muted">Note: {w.adminNote}</div>}
                  {w.payoutRef && <div className="break-all text-muted">Ref: {w.payoutRef}</div>}
                </td>
                <td>
                  {status === "pending" && (
                    <div className="flex flex-col gap-2">
                      <form action={approveWithdrawal}>
                        <input type="hidden" name="id" value={w.id} />
                        <button className={btnPrimary} disabled={userStatus !== "active"}>Approve</button>
                      </form>
                      <form action={rejectWithdrawal} className="flex gap-1.5">
                        <input type="hidden" name="id" value={w.id} />
                        <input name="note" placeholder="Reason" aria-label="Reject reason" className={`${input} w-28`} />
                        <button className={btnGhost}>Reject</button>
                      </form>
                    </div>
                  )}
                  {status === "approved" && (
                    <form action={markWithdrawalPaid} className="flex gap-1.5">
                      <input type="hidden" name="id" value={w.id} />
                      <input name="ref" placeholder="Payment ref" aria-label="Payment reference" className={`${input} w-32`} />
                      <button className={btnPrimary}>Mark paid</button>
                    </form>
                  )}
                  {(status === "paid" || status === "rejected") && <span className="text-xs text-subtle">{fmtDate(w.paidAt ?? w.reviewedAt)}</span>}
                </td>
              </tr>
            );
          })}
        </Table>
      )}
    </div>
  );
}
