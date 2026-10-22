import Link from "next/link";
import { notFound } from "next/navigation";
import { desc, eq } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { getBalances } from "@/lib/ledger";
import { fmtPts } from "@/lib/mockUser";
import { methodName } from "@/lib/payouts";
import { adjustPoints, setTrustLevel, setUserStatus } from "../../actions";
import { btnGhost, btnPrimary, Card, fmtDate, input, Table, usd } from "../../ui";

export const dynamic = "force-dynamic";

export default async function AdminUser({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const db = getDb();
  const [u] = await db.select().from(schema.user).where(eq(schema.user.id, id)).limit(1);
  if (!u) notFound();

  const [balances, ledger, devices, risks, withdrawals, referrer] = await Promise.all([
    getBalances(id),
    db.select().from(schema.ledgerEntry).where(eq(schema.ledgerEntry.userId, id)).orderBy(desc(schema.ledgerEntry.createdAt)).limit(50),
    db.select().from(schema.deviceSeen).where(eq(schema.deviceSeen.userId, id)).orderBy(desc(schema.deviceSeen.seenAt)).limit(20),
    db.select().from(schema.riskEvent).where(eq(schema.riskEvent.userId, id)).orderBy(desc(schema.riskEvent.createdAt)).limit(20),
    db.select().from(schema.withdrawal).where(eq(schema.withdrawal.userId, id)).orderBy(desc(schema.withdrawal.createdAt)).limit(20),
    u.referredById ? db.select({ email: schema.user.email }).from(schema.user).where(eq(schema.user.id, u.referredById)).limit(1) : Promise.resolve([]),
  ]);
  const riskTotal = risks.reduce((t, r) => t + r.points, 0);

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-baseline gap-3">
        <h1 className="text-2xl font-extrabold tracking-tight">{u.email}</h1>
        <span className="text-sm text-subtle">{u.country ?? "—"} · joined {fmtDate(u.createdAt)} · {u.emailVerified ? "email verified" : "email NOT verified"} · {u.phoneNumberVerified && u.phoneNumber ? `phone ${u.phoneNumber}` : "no phone"}</span>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Card title="Balance">
          <div className="text-3xl font-extrabold">{fmtPts(balances.available)} pts</div>
          <div className="text-sm text-muted">{usd(balances.available)} available · {fmtPts(balances.pending)} pending</div>
          {referrer[0] && <div className="text-sm">Referred by {referrer[0].email}</div>}
          <form action={adjustPoints} className="flex flex-wrap gap-2 border-t border-line pt-3">
            <input type="hidden" name="userId" value={u.id} />
            <input name="amount" type="number" required placeholder="± points" aria-label="Points to add or remove" className={`${input} w-28`} />
            <input name="note" required placeholder="Reason (shown to user)" aria-label="Reason" className={`${input} min-w-0 flex-1`} />
            <button className={btnPrimary}>Adjust</button>
          </form>
        </Card>

        <Card title="Account">
          <div className="text-sm">Status: <strong>{u.status}</strong> · Role: {u.role} · Risk score: <strong>{u.riskScore}</strong> (events: {riskTotal})</div>
          <form action={setUserStatus} className="flex flex-wrap gap-2">
            <input type="hidden" name="userId" value={u.id} />
            <input name="note" placeholder="Reason" aria-label="Reason" className={`${input} min-w-0 flex-1`} />
            {u.status !== "active" && <button name="status" value="active" className={btnGhost}>Reactivate</button>}
            {u.status !== "frozen" && <button name="status" value="frozen" className={btnGhost}>Freeze</button>}
            {u.status !== "banned" && <button name="status" value="banned" className={btnGhost}>Ban</button>}
          </form>
          <p className="text-xs text-subtle">Freeze or ban logs the user out everywhere and blocks log-in and cash-outs.</p>
        </Card>

        <Card title="Trust level">
          <div className="text-sm">Current: <strong className="capitalize">{u.trustLevel}</strong> (cash-out limit $5 / $10 / $25)</div>
          <form action={setTrustLevel} className="flex gap-2">
            <input type="hidden" name="userId" value={u.id} />
            {["bronze", "silver", "gold"].map((l) => (
              <button key={l} name="level" value={l} disabled={l === u.trustLevel} className={`${btnGhost} capitalize disabled:opacity-40`}>{l}</button>
            ))}
          </form>
        </Card>
      </div>

      <Card title="Withdrawals">
        {withdrawals.length === 0 ? <p className="text-sm text-muted">None.</p> : (
          <Table head={["Requested", "Amount", "Method", "Destination", "Status", "Flags"]}>
            {withdrawals.map((w) => (
              <tr key={w.id}>
                <td>{fmtDate(w.createdAt)}</td>
                <td className="font-bold">{usd(w.amountPts)}</td>
                <td>{methodName(w.method)}</td>
                <td className="break-all">{w.destination}</td>
                <td>{w.status}</td>
                <td>{w.flags ?? "—"}</td>
              </tr>
            ))}
          </Table>
        )}
      </Card>

      <Card title="Ledger (last 50)">
        {ledger.length === 0 ? <p className="text-sm text-muted">No entries.</p> : (
          <Table head={["When", "Type", "Points", "Status", "Note", "Ref"]}>
            {ledger.map((l) => (
              <tr key={l.id}>
                <td>{fmtDate(l.createdAt)}</td>
                <td>{l.type}</td>
                <td className="font-bold">{l.amountPts > 0 ? "+" : ""}{fmtPts(l.amountPts)}</td>
                <td>{l.status}</td>
                <td>{l.note ?? "—"}</td>
                <td className="break-all text-xs text-subtle">{l.refId ?? "—"}</td>
              </tr>
            ))}
          </Table>
        )}
      </Card>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card title="Devices & IPs">
          {devices.length === 0 ? <p className="text-sm text-muted">None recorded.</p> : (
            <ul className="flex flex-col gap-2 text-sm">
              {devices.map((d) => (
                <li key={d.id} className="border-b border-line pb-2 last:border-0">
                  <span className="font-semibold">{d.ip}</span>
                  {d.country && <span className="text-xs"> · {d.country}</span>}
                  {d.ipType && <span className={`text-xs ${d.isProxy ? "font-bold" : ""}`}> · {d.isProxy ? `${d.ipType} (proxy)` : d.ipType}</span>}
                  <span className="text-xs text-subtle"> · {d.context ?? "—"} · {fmtDate(d.seenAt)}</span>
                  <div className="truncate text-xs text-muted">{d.userAgent}</div>
                </li>
              ))}
            </ul>
          )}
        </Card>
        <Card title="Risk events">
          {risks.length === 0 ? <p className="text-sm text-muted">None.</p> : (
            <ul className="flex flex-col gap-1.5 text-sm">
              {risks.map((r) => (
                <li key={r.id} className="flex justify-between gap-3">
                  <span>
                    <span className="font-semibold">{r.signal.replaceAll("_", " ")}</span>
                    {r.detail && <span className="block text-xs text-muted">{r.detail}{r.ip ? ` · ${r.ip}` : ""}</span>}
                  </span>
                  <span className="flex-none text-subtle">+{r.points} · {fmtDate(r.createdAt)}</span>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>

      <Link href="/admin/users" className="text-sm font-semibold underline">← All users</Link>
    </div>
  );
}
