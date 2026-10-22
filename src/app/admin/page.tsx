import Link from "next/link";
import { count, desc, eq, gte, sql, sum } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { fmtPts } from "@/lib/mockUser";
import { Card, fmtDate, Table, usd } from "./ui";

export const dynamic = "force-dynamic";

export default async function AdminDashboard() {
  const db = getDb();
  const dayAgo = sql`now() - interval '24 hours'`;
  const [[users], [newUsers], [pendingW], [pendingPts], [credited24], [completes24], recentAudit, recentRisk] = await Promise.all([
    db.select({ n: count() }).from(schema.user),
    db.select({ n: count() }).from(schema.user).where(gte(schema.user.createdAt, dayAgo)),
    db.select({ n: count(), pts: sum(schema.withdrawal.amountPts) }).from(schema.withdrawal).where(eq(schema.withdrawal.status, "pending")),
    db.select({ pts: sum(schema.ledgerEntry.amountPts) }).from(schema.ledgerEntry).where(eq(schema.ledgerEntry.status, "pending")),
    db.select({ pts: sum(schema.ledgerEntry.amountPts) }).from(schema.ledgerEntry).where(sql`${schema.ledgerEntry.type} = 'survey_credit' and ${schema.ledgerEntry.createdAt} >= ${dayAgo}`),
    db.select({ n: count() }).from(schema.postback).where(gte(schema.postback.processedAt, dayAgo)),
    db.select().from(schema.adminAudit).orderBy(desc(schema.adminAudit.createdAt)).limit(10),
    db.select({ r: schema.riskEvent, email: schema.user.email, score: schema.user.riskScore })
      .from(schema.riskEvent).innerJoin(schema.user, eq(schema.user.id, schema.riskEvent.userId))
      .orderBy(desc(schema.riskEvent.createdAt)).limit(15),
  ]);

  const stats = [
    { label: "Users", value: String(users.n), sub: `+${newUsers.n} in 24h` },
    { label: "Withdrawals to review", value: String(pendingW.n), sub: usd(Number(pendingW.pts ?? 0)), href: "/admin/withdrawals" },
    { label: "Points pending (on hold)", value: fmtPts(Number(pendingPts.pts ?? 0)), sub: usd(Number(pendingPts.pts ?? 0)) },
    { label: "Credited in 24h", value: fmtPts(Number(credited24.pts ?? 0)), sub: `${completes24.n} postbacks` },
  ];

  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-2xl font-extrabold tracking-tight">Dashboard</h1>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {stats.map((s) => {
          const body = (
            <>
              <span className="text-xs font-semibold text-muted">{s.label}</span>
              <span className="text-2xl font-extrabold">{s.value}</span>
              <span className="text-xs text-subtle">{s.sub}</span>
            </>
          );
          return s.href ? (
            <Link key={s.label} href={s.href} className="flex flex-col gap-1 rounded-card border border-line bg-white p-4 hover:border-brand">{body}</Link>
          ) : (
            <div key={s.label} className="flex flex-col gap-1 rounded-card border border-line bg-white p-4">{body}</div>
          );
        })}
      </div>

      <Card title="Recent security flags">
        {recentRisk.length === 0 ? (
          <p className="text-sm text-muted">No flags yet. VPNs, country mismatches and shared IPs show up here.</p>
        ) : (
          <Table head={["When", "User", "Flag", "Details", "Score"]}>
            {recentRisk.map(({ r, email, score }) => (
              <tr key={r.id}>
                <td>{fmtDate(r.createdAt)}</td>
                <td><Link className="font-semibold underline" href={`/admin/users/${r.userId}`}>{email}</Link></td>
                <td className="font-semibold">{r.signal.replaceAll("_", " ")} <span className="text-subtle">+{r.points}</span></td>
                <td className="text-muted">{r.detail ?? "—"}{r.ip ? ` · ${r.ip}` : ""}</td>
                <td className={score >= 30 ? "font-bold" : ""}>{score}</td>
              </tr>
            ))}
          </Table>
        )}
      </Card>

      <Card title="Recent admin actions">
        {recentAudit.length === 0 ? (
          <p className="text-sm text-muted">No admin actions yet.</p>
        ) : (
          <Table head={["When", "Action", "Target", "Details"]}>
            {recentAudit.map((a) => (
              <tr key={a.id}>
                <td>{fmtDate(a.createdAt)}</td>
                <td className="font-semibold">{a.action}</td>
                <td>{a.targetType} {a.targetType === "user" ? <Link className="underline" href={`/admin/users/${a.targetId}`}>{a.targetId.slice(0, 8)}…</Link> : `#${a.targetId}`}</td>
                <td className="text-muted">{a.details ?? "—"}</td>
              </tr>
            ))}
          </Table>
        )}
      </Card>
    </div>
  );
}
