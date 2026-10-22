import { count, eq } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { PROFILE_QUESTIONS } from "./profileQuestions";

/** The user's saved profile answers, keyed by question. */
export async function getProfileAnswers(userId: string) {
  const rows = await getDb()
    .select({ key: schema.profileAnswer.questionKey, answer: schema.profileAnswer.answer })
    .from(schema.profileAnswer)
    .where(eq(schema.profileAnswer.userId, userId));
  return Object.fromEntries(rows.map((r) => [r.key, r.answer])) as Record<string, string>;
}

export async function getProfileProgress(userId: string) {
  const answers = await getProfileAnswers(userId);
  const done = PROFILE_QUESTIONS.filter((q) => answers[q.key]).length;
  return { done, total: PROFILE_QUESTIONS.length };
}

/** How many people signed up with this user's referral link. */
export async function getReferralCount(userId: string) {
  const [row] = await getDb().select({ n: count() }).from(schema.user).where(eq(schema.user.referredById, userId));
  return row?.n ?? 0;
}
