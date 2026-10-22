import { desc, ilike } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { fmtDate, input, Table } from "../ui";

export const dynamic = "force-dynamic";

export default async function AdminPostbacks({ searchParams }: { searchParams: Promise<{ tx?: string }> }) {
  const { tx = "" } = await searchParams;
  const rows = await getDb()
    .select()
    .from(schema.postback)
    .where(tx.trim() ? ilike(schema.postback.txId, `%${tx.trim()}%`) : undefined)
    .orderBy(desc(schema.postback.processedAt))
    .limit(100);

  return (
    <div className="flex flex-col gap-5">
      <h1 className="text-2xl font-extrabold tracking-tight">Postbacks</h1>
      <p className="text-sm text-muted">Every callback from survey providers, newest first. Use this to check missing-credit claims.</p>
      <form className="flex gap-2">
        <input name="tx" defaultValue={tx} placeholder="Search transaction ID" aria-label="Search transaction ID" className={`${input} h-11 w-full max-w-sm text-base`} />
        <button className="h-11 rounded-lg bg-cta px-4 font-bold text-on-cta">Search</button>
      </form>
      <Table head={["Received", "Provider", "Transaction", "Signature", "Payload"]}>
        {rows.map((p) => (
          <tr key={p.id}>
            <td>{fmtDate(p.processedAt)}</td>
            <td>{p.provider}</td>
            <td className="break-all font-semibold">{p.txId}</td>
            <td>{p.signatureOk ? "OK" : "Bad"}</td>
            <td className="max-w-[420px] break-all font-mono text-xs text-muted">{p.rawPayload}</td>
          </tr>
        ))}
      </Table>
    </div>
  );
}
