import { and, desc, eq, inArray, lte, ne, sql, sum } from "drizzle-orm";
import { getDb, schema } from "@/db";

// The points ledger. Every change to a balance is one row in ledger_entry; balances are sums.
//   pending   = survey credits still inside the hold window (can be reversed by the partner)
//   available = everything else (credits after the hold, bonuses, withdrawals, refunds…)

/** Hours a survey credit stays "pending" before it can be cashed out. */
export const CREDIT_HOLD_HOURS = Number(process.env.CREDIT_HOLD_HOURS ?? (process.env.NODE_ENV === "production" ? 24 : 0));

/** Moves this user's survey credits past the hold window from pending to available. */
export async function releaseMaturedCredits(userId: string) {
  await getDb()
    .update(schema.ledgerEntry)
    .set({ status: "available" })
    .where(
      and(
        eq(schema.ledgerEntry.userId, userId),
        eq(schema.ledgerEntry.status, "pending"),
        lte(schema.ledgerEntry.createdAt, sql`now() - make_interval(hours => ${CREDIT_HOLD_HOURS})`),
      ),
    );
}

export async function getBalances(userId: string) {
  await releaseMaturedCredits(userId);
  const rows = await getDb()
    .select({ status: schema.ledgerEntry.status, total: sum(schema.ledgerEntry.amountPts) })
    .from(schema.ledgerEntry)
    .where(eq(schema.ledgerEntry.userId, userId))
    .groupBy(schema.ledgerEntry.status);
  const get = (s: string) => Number(rows.find((r) => r.status === s)?.total ?? 0);
  return { available: get("available"), pending: get("pending") };
}

/** Lifetime totals for the profile summary. */
export async function getTotals(userId: string) {
  const db = getDb();
  const [earned] = await db
    .select({ total: sum(schema.ledgerEntry.amountPts) })
    .from(schema.ledgerEntry)
    .where(and(eq(schema.ledgerEntry.userId, userId), inArray(schema.ledgerEntry.type, ["survey_credit", "bonus", "reversal", "adjustment"])));
  const [earnedThisYear] = await db
    .select({ total: sum(schema.ledgerEntry.amountPts) })
    .from(schema.ledgerEntry)
    .where(
      and(
        eq(schema.ledgerEntry.userId, userId),
        inArray(schema.ledgerEntry.type, ["survey_credit", "bonus", "reversal", "adjustment"]),
        sql`${schema.ledgerEntry.createdAt} >= date_trunc('year', now())`,
      ),
    );
  const [paid] = await db
    .select({ total: sum(schema.withdrawal.amountPts) })
    .from(schema.withdrawal)
    .where(and(eq(schema.withdrawal.userId, userId), eq(schema.withdrawal.status, "paid")));
  return {
    lifetimePts: Number(earned?.total ?? 0),
    thisYearPts: Number(earnedThisYear?.total ?? 0),
    cashedOutPts: Number(paid?.total ?? 0),
  };
}

export type ActivityItem = { id: number; label: string; when: Date; kind: "pending" | "credited" | "withdrawal" | "reversed" | "refund" | "bonus"; points: number };

export async function getActivity(userId: string, limit = 20): Promise<ActivityItem[]> {
  const rows = await getDb()
    .select()
    .from(schema.ledgerEntry)
    .where(and(eq(schema.ledgerEntry.userId, userId), ne(schema.ledgerEntry.amountPts, 0))) // hide 0-pt bookkeeping rows
    .orderBy(desc(schema.ledgerEntry.createdAt))
    .limit(limit);
  return rows.map((r) => {
    const base = { id: r.id, when: r.createdAt, points: r.amountPts };
    switch (r.type) {
      case "survey_credit":
        return { ...base, label: r.note ?? "Survey", kind: r.status === "pending" ? "pending" : "credited" };
      case "reversal":
        return { ...base, label: r.note ?? "Survey reversed", kind: "reversed" };
      case "withdrawal":
        return { ...base, label: r.note ?? "Withdrawal", kind: "withdrawal" };
      case "withdrawal_refund":
        return { ...base, label: r.note ?? "Withdrawal refunded", kind: "refund" };
      default:
        return { ...base, label: r.note ?? (r.type === "bonus" ? "Bonus" : "Adjustment"), kind: r.amountPts >= 0 ? "bonus" : "reversed" };
    }
  });
}
