import Link from "next/link";
import { desc, ilike, or } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { fmtDate, input, Table } from "../ui";

export const dynamic = "force-dynamic";

export default async function AdminUsers({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { q = "" } = await searchParams;
  const term = q.trim();
  const rows = await getDb()
    .select()
    .from(schema.user)
    .where(term ? or(ilike(schema.user.email, `%${term}%`), ilike(schema.user.name, `%${term}%`)) : undefined)
    .orderBy(desc(schema.user.createdAt))
    .limit(50);

  return (
    <div className="flex flex-col gap-5">
      <h1 className="text-2xl font-extrabold tracking-tight">Users</h1>
      <form className="flex gap-2">
        <input name="q" defaultValue={term} placeholder="Search email or name" aria-label="Search users" className={`${input} h-11 w-full max-w-sm text-base`} />
        <button className="h-11 rounded-lg bg-cta px-4 font-bold text-on-cta">Search</button>
      </form>
      <Table head={["Joined", "Email", "Country", "Status", "Trust", "Risk", "Verified"]}>
        {rows.map((u) => (
          <tr key={u.id}>
            <td>{fmtDate(u.createdAt)}</td>
            <td><Link href={`/admin/users/${u.id}`} className="font-semibold underline">{u.email}</Link></td>
            <td>{u.country ?? "—"}</td>
            <td className={u.status === "active" ? "" : "font-bold"}>{u.status}</td>
            <td className="capitalize">{u.trustLevel}</td>
            <td className={u.riskScore >= 30 ? "font-bold" : ""}>{u.riskScore}</td>
            <td>{u.emailVerified ? "Yes" : "No"}</td>
          </tr>
        ))}
      </Table>
    </div>
  );
}
