import { and, desc, eq, gte, like } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { STREAK_BONUS_PTS, STREAK_DAYS } from "./payouts";

// Weekly streak: complete at least one survey per day (UTC). Day 7 in a row pays
// STREAK_BONUS_PTS, then the streak starts over. Computed from the ledger – nothing extra stored.

const DAY = 86_400_000;
const dayKey = (d: Date) => d.toISOString().slice(0, 10); // YYYY-MM-DD in UTC

export type Streak = { days: number; doneToday: boolean };

export async function getStreak(userId: string): Promise<Streak> {
  const db = getDb();
  const since = new Date(Date.now() - (STREAK_DAYS + 1) * DAY);

  // The streak restarts the day after the last streak bonus.
  const [lastBonus] = await db
    .select({ refId: schema.ledgerEntry.refId })
    .from(schema.ledgerEntry)
    .where(and(eq(schema.ledgerEntry.userId, userId), like(schema.ledgerEntry.refId, "streak:%")))
    .orderBy(desc(schema.ledgerEntry.createdAt))
    .limit(1);
  const lastBonusDay = lastBonus?.refId?.split(":")[2] ?? "";
  const today = dayKey(new Date());
  if (lastBonusDay === today) return { days: STREAK_DAYS, doneToday: true }; // show the full week until tomorrow

  const rows = await db
    .select({ at: schema.ledgerEntry.createdAt })
    .from(schema.ledgerEntry)
    .where(and(eq(schema.ledgerEntry.userId, userId), eq(schema.ledgerEntry.type, "survey_credit"), gte(schema.ledgerEntry.createdAt, since)));
  const days = new Set(rows.map((r) => dayKey(r.at)).filter((d) => d > lastBonusDay));

  const doneToday = days.has(today);
  // Count back from today (or yesterday, if today isn't done yet – the streak is still alive).
  let n = 0;
  for (let i = doneToday ? 0 : 1; i < STREAK_DAYS + 1; i++) {
    if (days.has(dayKey(new Date(Date.now() - i * DAY)))) n++;
    else break;
  }
  return { days: Math.min(n, STREAK_DAYS), doneToday };
}

/** Call after a survey credit. Pays the bonus when today completes a 7-day run. */
export async function awardStreakIfDue(userId: string) {
  const { days, doneToday } = await getStreak(userId);
  if (!doneToday || days < STREAK_DAYS) return false;
  const refId = `streak:${userId}:${dayKey(new Date())}`;
  const db = getDb();
  const [already] = await db.select({ id: schema.ledgerEntry.id }).from(schema.ledgerEntry).where(eq(schema.ledgerEntry.refId, refId)).limit(1);
  if (already) return false;
  // Pending like survey credits: if the surveys behind it are reversed, you can withhold it.
  await db.insert(schema.ledgerEntry).values({
    userId, amountPts: STREAK_BONUS_PTS, type: "bonus", status: "pending", refId, note: `${STREAK_DAYS}-day streak bonus`,
  });
  return true;
}
