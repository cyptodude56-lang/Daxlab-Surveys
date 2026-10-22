import { and, desc, eq, isNull, sql } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { POINTS_PER_USD } from "./payouts";
import { providers } from "./providers";
import { awardStreakIfDue } from "./streak";

// The heart of the site: providers call /api/postback/<provider> when a user
// completes (or is reversed on) a survey. Every call is logged; the unique
// (provider, tx_id) index makes it impossible to credit the same completion twice.

/** Share of the provider payout that goes to the user. */
export const USER_SHARE = Number(process.env.USER_SHARE ?? 0.65);

export type PostbackResult = { status: number; body: Record<string, unknown> };

export async function handlePostback(name: string, raw: string, signature: string | null): Promise<PostbackResult> {
  const provider = providers[name];
  if (!provider) return { status: 404, body: { ok: false, error: "unknown provider" } };

  const signatureOk = provider.verifyPostback(raw, signature);
  if (!signatureOk) return { status: 401, body: { ok: false, error: "bad signature" } };

  const event = provider.parsePostback(raw);
  const db = getDb();

  const result = await db.transaction(async (tx) => {
    // 1. Log the callback. A duplicate tx_id inserts nothing → already processed.
    const inserted = await tx
      .insert(schema.postback)
      .values({ provider: name, txId: event.txId, rawPayload: raw, signatureOk })
      .onConflictDoNothing()
      .returning({ id: schema.postback.id });
    if (!inserted.length) return { status: 200, body: { ok: true, duplicate: true } }; // 200 so the provider stops retrying

    const [u] = await tx.select({ id: schema.user.id }).from(schema.user).where(eq(schema.user.id, event.userId)).limit(1);
    if (!u) return { status: 200, body: { ok: true, ignored: "unknown user" } };

    const points = Math.round(event.payoutUsd * USER_SHARE * POINTS_PER_USD);
    const refId = `${name}:${event.txId}`;

    if (event.status === "complete") {
      // 2. Pending credit (released after CREDIT_HOLD_HOURS).
      await tx.insert(schema.ledgerEntry).values({
        userId: u.id, amountPts: points, type: "survey_credit", status: "pending", refId, note: `Survey #${event.surveyId}`,
      });
      // 3. Close the open survey attempt, if any.
      const [attempt] = await tx
        .select({ id: schema.surveyAttempt.id })
        .from(schema.surveyAttempt)
        .where(and(eq(schema.surveyAttempt.userId, u.id), eq(schema.surveyAttempt.surveyId, event.surveyId), isNull(schema.surveyAttempt.finishedAt)))
        .orderBy(desc(schema.surveyAttempt.startedAt))
        .limit(1);
      if (attempt) {
        await tx.update(schema.surveyAttempt).set({ finishedAt: new Date(), outcome: "complete" }).where(eq(schema.surveyAttempt.id, attempt.id));
      }
    } else {
      // Reversal: take the points back (the balance may go negative – that blocks cash-outs).
      await tx.insert(schema.ledgerEntry).values({
        userId: u.id, amountPts: -points, type: "reversal", status: "available", refId, note: `Survey #${event.surveyId} reversed`,
      });
      await tx.insert(schema.riskEvent).values({ userId: u.id, signal: "provider_reversal", points: 20 });
      await tx.update(schema.user).set({ riskScore: sql`${schema.user.riskScore} + 20` }).where(eq(schema.user.id, u.id));
    }
    return { status: 200, body: { ok: true, points }, creditedUser: event.status === "complete" ? u.id : undefined };
  });

  // Weekly streak bonus (outside the transaction – a failure here must not undo the credit).
  if ("creditedUser" in result && result.creditedUser) {
    await awardStreakIfDue(result.creditedUser).catch((e) => console.error("[streak]", e));
  }
  return { status: result.status, body: result.body };
}
