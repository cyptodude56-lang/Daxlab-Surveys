import { NextResponse } from "next/server";
import { count, eq, sql } from "drizzle-orm";
import { getDb, schema } from "@/db";

export const dynamic = "force-dynamic";

// GET /api/health/db – proves the app can read from and write to Neon.
// Inserts a row, reads it back inside a transaction, then deletes it.
export async function GET() {
  const started = Date.now();
  try {
    const result = await getDb().transaction(async (tx) => {
      const [{ now, version }] = (
        await tx.execute<{ now: string; version: string }>(sql`select now()::text as now, version() as version`)
      ).rows;
      const [row] = await tx.insert(schema.healthCheck).values({ note: "health-check" }).returning();
      const [readBack] = await tx.select().from(schema.healthCheck).where(eq(schema.healthCheck.id, row.id));
      await tx.delete(schema.healthCheck).where(eq(schema.healthCheck.id, row.id));
      const [{ users }] = await tx.select({ users: count() }).from(schema.user);
      return { now, version: version.split(" ").slice(0, 2).join(" "), wroteAndRead: readBack?.id === row.id, users };
    });
    return NextResponse.json({ ok: true, ms: Date.now() - started, ...result });
  } catch (e) {
    const message = e instanceof Error ? e.message : String(e);
    return NextResponse.json({ ok: false, ms: Date.now() - started, error: message }, { status: 500 });
  }
}
