import { createHmac, randomInt, timingSafeEqual } from "crypto";
import { and, count, desc, eq, inArray, ne, sql } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { sendWithdrawalCode } from "./email";
import { getBalances } from "./ledger";
import { cleanAddress, FIRST_REVIEW_HOURS, methodName, PAYOUT_METHODS, POINTS_PER_USD, REVIEW_HOURS, TRUST_LIMITS } from "./payouts";

// Withdrawal lifecycle:
//   unconfirmed --(email code)--> pending --(admin)--> approved --(admin, after payout)--> paid
//                                      \--(admin)--> rejected (points refunded)
// Points leave the balance when the code is confirmed (a "withdrawal" ledger entry).

const CODE_TTL_MIN = 15;
const MAX_CODE_ATTEMPTS = 5;
/** Hours a confirmed withdrawal waits before it can be paid (first one waits longer). */
const HOLD_HOURS_FIRST = Number(process.env.FIRST_WITHDRAWAL_HOLD_HOURS ?? FIRST_REVIEW_HOURS);
const HOLD_HOURS_NEXT = Number(process.env.WITHDRAWAL_HOLD_HOURS ?? REVIEW_HOURS);

export class WithdrawalError extends Error {}

function hashCode(withdrawalId: number, code: string) {
  return createHmac("sha256", process.env.BETTER_AUTH_SECRET ?? "dev").update(`${withdrawalId}:${code}`).digest("hex");
}

type Me = { id: string; email: string; emailVerified: boolean; trustLevel?: string | null; status?: string | null };

/** Step 1: validate and email a 6-digit code. Returns the new withdrawal id. */
export async function requestWithdrawal(me: Me, input: { method: string; amountUsd: number; destination: string; securityFlags?: string[] }) {
  const method = PAYOUT_METHODS.find((m) => m.id === input.method);
  if (!method) throw new WithdrawalError("Choose a payout method.");
  const destination = cleanAddress(method.id, input.destination);
  if (!destination) throw new WithdrawalError(`That doesn't look like a ${method.network} address. Check it and try again.`);
  const [fresh] = await getDb()
    .select({ status: schema.user.status, trustLevel: schema.user.trustLevel, emailVerified: schema.user.emailVerified })
    .from(schema.user).where(eq(schema.user.id, me.id)).limit(1);
  if (!fresh?.emailVerified) throw new WithdrawalError("Verify your email before cashing out.");
  if (fresh.status !== "active") throw new WithdrawalError("Your account is under review. Contact support.");

  const amountUsd = Math.round(input.amountUsd);
  const limit = TRUST_LIMITS[fresh.trustLevel as keyof typeof TRUST_LIMITS] ?? TRUST_LIMITS.bronze;
  if (amountUsd < method.minUsd) throw new WithdrawalError(`Minimum for ${method.name} is $${method.minUsd}.`);
  if (amountUsd > limit) throw new WithdrawalError(`Your current limit is $${limit} per cash-out.`);

  const amountPts = amountUsd * POINTS_PER_USD;
  const { available } = await getBalances(me.id);
  if (amountPts > available) throw new WithdrawalError("Not enough available points.");

  const db = getDb();
  const [open] = await db
    .select({ n: count() })
    .from(schema.withdrawal)
    .where(and(eq(schema.withdrawal.userId, me.id), inArray(schema.withdrawal.status, ["pending", "approved"])));
  if (open.n > 0) throw new WithdrawalError("You already have a cash-out in review. Please wait for it to finish.");

  // Fraud flag: same payout destination used by another account.
  const [shared] = await db
    .select({ n: count() })
    .from(schema.withdrawal)
    .where(and(eq(schema.withdrawal.destination, destination), ne(schema.withdrawal.userId, me.id)));
  const flagList = [...(shared.n > 0 ? ["shared_destination"] : []), ...(input.securityFlags ?? [])];
  const flags = flagList.length ? flagList.join(", ") : null;
  if (shared.n > 0) {
    await db.insert(schema.riskEvent).values({ userId: me.id, signal: "shared_payout_destination", points: 50 });
    await db.update(schema.user).set({ riskScore: sql`${schema.user.riskScore} + 50` }).where(eq(schema.user.id, me.id));
  }

  // Cancel any earlier unconfirmed request, then create this one.
  await db
    .update(schema.withdrawal)
    .set({ status: "cancelled" })
    .where(and(eq(schema.withdrawal.userId, me.id), eq(schema.withdrawal.status, "unconfirmed")));

  const [w] = await db
    .insert(schema.withdrawal)
    .values({ userId: me.id, method: method.id, destination, amountPts, status: "unconfirmed", holdUntil: new Date(), flags })
    .returning({ id: schema.withdrawal.id });

  const code = String(randomInt(0, 1_000_000)).padStart(6, "0");
  await db
    .update(schema.withdrawal)
    .set({ codeHash: hashCode(w.id, code), codeExpiresAt: new Date(Date.now() + CODE_TTL_MIN * 60_000) })
    .where(eq(schema.withdrawal.id, w.id));

  await sendWithdrawalCode(me.email, code, `$${amountUsd} via ${method.name}`);
  return { id: w.id, summary: `$${amountUsd} via ${method.name} to ${destination}` };
}

/** Step 2: check the code; on success the points leave the balance and the request goes to review. */
export async function confirmWithdrawal(userId: string, withdrawalId: number, code: string) {
  const db = getDb();
  return db.transaction(async (tx) => {
    // Lock the user row so two confirmations can't spend the same points.
    await tx.execute(sql`select id from "user" where id = ${userId} for update`);

    const [w] = await tx.select().from(schema.withdrawal).where(and(eq(schema.withdrawal.id, withdrawalId), eq(schema.withdrawal.userId, userId))).limit(1);
    if (!w || w.status !== "unconfirmed") throw new WithdrawalError("This request has expired. Start again.");
    if (!w.codeExpiresAt || w.codeExpiresAt < new Date()) throw new WithdrawalError("The code has expired. Start again.");
    if (w.codeAttempts >= MAX_CODE_ATTEMPTS) throw new WithdrawalError("Too many wrong codes. Start again.");

    const expected = Buffer.from(w.codeHash ?? "");
    const given = Buffer.from(hashCode(w.id, code.trim()));
    if (expected.length !== given.length || !timingSafeEqual(expected, given)) {
      await tx.update(schema.withdrawal).set({ codeAttempts: w.codeAttempts + 1 }).where(eq(schema.withdrawal.id, w.id));
      throw new WithdrawalError(`Wrong code. ${MAX_CODE_ATTEMPTS - w.codeAttempts - 1} tries left.`);
    }

    const [{ total }] = await tx
      .select({ total: sql<string>`coalesce(sum(${schema.ledgerEntry.amountPts}), 0)` })
      .from(schema.ledgerEntry)
      .where(and(eq(schema.ledgerEntry.userId, userId), eq(schema.ledgerEntry.status, "available")));
    if (Number(total) < w.amountPts) throw new WithdrawalError("Not enough available points.");

    const [{ n: previous }] = await tx
      .select({ n: count() })
      .from(schema.withdrawal)
      .where(and(eq(schema.withdrawal.userId, userId), inArray(schema.withdrawal.status, ["pending", "approved", "paid"])));
    const holdHours = previous === 0 ? HOLD_HOURS_FIRST : HOLD_HOURS_NEXT;

    await tx.insert(schema.ledgerEntry).values({
      userId, amountPts: -w.amountPts, type: "withdrawal", status: "available",
      refId: `withdrawal:${w.id}`, note: `${methodName(w.method)} withdrawal`,
    });
    await tx
      .update(schema.withdrawal)
      .set({ status: "pending", confirmedAt: new Date(), codeHash: null, holdUntil: new Date(Date.now() + holdHours * 3_600_000) })
      .where(eq(schema.withdrawal.id, w.id));
    return { holdHours };
  });
}

export async function getWithdrawals(userId: string, limit = 10) {
  return getDb()
    .select()
    .from(schema.withdrawal)
    .where(and(eq(schema.withdrawal.userId, userId), ne(schema.withdrawal.status, "unconfirmed"), ne(schema.withdrawal.status, "cancelled")))
    .orderBy(desc(schema.withdrawal.createdAt))
    .limit(limit);
}
