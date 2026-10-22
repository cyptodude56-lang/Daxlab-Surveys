"use server";

import { and, eq } from "drizzle-orm";
import { payReferralBonusIfDue } from "@/lib/referrals";
import { revalidatePath } from "next/cache";
import { getDb, schema } from "@/db";
import { audit, requireAdmin } from "@/lib/admin";
import { mockPayoutRail, type PayoutMethodId } from "@/lib/payouts";

function done(paths: string[]) {
  for (const p of paths) revalidatePath(p);
}

// ---------- Withdrawals ----------

export async function approveWithdrawal(formData: FormData) {
  const admin = await requireAdmin();
  const id = Number(formData.get("id"));
  const res = await getDb()
    .update(schema.withdrawal)
    .set({ status: "approved", reviewedBy: admin.id, reviewedAt: new Date() })
    .where(and(eq(schema.withdrawal.id, id), eq(schema.withdrawal.status, "pending")))
    .returning({ id: schema.withdrawal.id });
  if (res.length) await audit(admin.id, "withdrawal.approve", "withdrawal", id);
  done(["/admin/withdrawals", "/admin"]);
}

export async function rejectWithdrawal(formData: FormData) {
  const admin = await requireAdmin();
  const id = Number(formData.get("id"));
  const note = String(formData.get("note") ?? "").slice(0, 500) || "Rejected";
  await getDb().transaction(async (tx) => {
    const [w] = await tx
      .update(schema.withdrawal)
      .set({ status: "rejected", reviewedBy: admin.id, reviewedAt: new Date(), adminNote: note })
      .where(and(eq(schema.withdrawal.id, id), eq(schema.withdrawal.status, "pending")))
      .returning();
    if (!w) return;
    // Give the points back.
    await tx.insert(schema.ledgerEntry).values({
      userId: w.userId, amountPts: w.amountPts, type: "withdrawal_refund", status: "available",
      refId: `withdrawal:${w.id}`, note: "Withdrawal refunded",
    });
    await tx.insert(schema.adminAudit).values({ adminId: admin.id, action: "withdrawal.reject", targetType: "withdrawal", targetId: String(id), details: note });
  });
  done(["/admin/withdrawals", "/admin"]);
}

export async function markWithdrawalPaid(formData: FormData) {
  const admin = await requireAdmin();
  const id = Number(formData.get("id"));
  const db = getDb();
  const [w] = await db.select().from(schema.withdrawal).where(eq(schema.withdrawal.id, id)).limit(1);
  if (!w || w.status !== "approved") return;

  // Mock rail for now. Later: a real USDT payout rail.
  // Until then, pay manually and paste the transaction reference here.
  const manualRef = String(formData.get("ref") ?? "").trim();
  const result = manualRef
    ? { status: "sent" as const, externalRef: manualRef }
    : await mockPayoutRail.send({ userId: w.userId, method: w.method as PayoutMethodId, destination: w.destination, amountPts: w.amountPts });
  if (result.status !== "sent") return;

  await db
    .update(schema.withdrawal)
    .set({ status: "paid", paidAt: new Date(), payoutRef: result.externalRef ?? null })
    .where(and(eq(schema.withdrawal.id, id), eq(schema.withdrawal.status, "approved")));
  await audit(admin.id, "withdrawal.paid", "withdrawal", id, result.externalRef);

  // Referral bonus for whoever invited this user (first paid cash-out only).
  const referral = await payReferralBonusIfDue(w.userId);
  if (referral === "paid" || referral.startsWith("blocked")) await audit(admin.id, `referral.${referral}`, "user", w.userId);
  done(["/admin/withdrawals", "/admin"]);
}

// ---------- Users ----------

export async function setUserStatus(formData: FormData) {
  const admin = await requireAdmin();
  const userId = String(formData.get("userId"));
  const status = String(formData.get("status")) as "active" | "frozen" | "banned";
  if (!["active", "frozen", "banned"].includes(status) || userId === admin.id) return;
  const db = getDb();
  await db.update(schema.user).set({ status }).where(eq(schema.user.id, userId));
  // Frozen / banned users are logged out everywhere immediately.
  if (status !== "active") await db.delete(schema.session).where(eq(schema.session.userId, userId));
  await audit(admin.id, `user.${status}`, "user", userId, String(formData.get("note") ?? "") || undefined);
  done([`/admin/users/${userId}`, "/admin/users"]);
}

export async function setTrustLevel(formData: FormData) {
  const admin = await requireAdmin();
  const userId = String(formData.get("userId"));
  const level = String(formData.get("level"));
  if (!["bronze", "silver", "gold"].includes(level)) return;
  await getDb().update(schema.user).set({ trustLevel: level }).where(eq(schema.user.id, userId));
  await audit(admin.id, "user.trust_level", "user", userId, level);
  done([`/admin/users/${userId}`]);
}

export async function adjustPoints(formData: FormData) {
  const admin = await requireAdmin();
  const userId = String(formData.get("userId"));
  const amount = Math.trunc(Number(formData.get("amount")));
  const note = String(formData.get("note") ?? "").trim().slice(0, 200);
  if (!amount || Math.abs(amount) > 1_000_000 || !note) return; // a note is required for every adjustment
  await getDb().insert(schema.ledgerEntry).values({
    userId, amountPts: amount, type: amount > 0 ? "bonus" : "adjustment", status: "available", note,
  });
  await audit(admin.id, "user.adjust_points", "user", userId, `${amount} pts: ${note}`);
  done([`/admin/users/${userId}`]);
}
