"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { safeAssess } from "@/lib/security";
import { requireUser } from "@/lib/session";
import { confirmWithdrawal, requestWithdrawal, WithdrawalError } from "@/lib/withdrawals";

type Result<T> = ({ ok: true } & T) | { ok: false; error: string };

function fail(e: unknown): { ok: false; error: string } {
  if (e instanceof WithdrawalError) return { ok: false, error: e.message };
  console.error("[cashout]", e);
  return { ok: false, error: "Something went wrong. Please try again." };
}

export async function startCashout(input: { method: string; amountUsd: number; destination: string }): Promise<Result<{ id: number; summary: string }>> {
  const me = await requireUser();
  try {
    // IP / VPN / country check. Findings are attached to the request for admin review.
    const check = await safeAssess({ userId: me.id, accountCountry: me.country, headers: await headers(), context: "cashout" });
    if (check?.block) return { ok: false, error: check.block };
    const r = await requestWithdrawal(me, { ...input, securityFlags: check?.signals ?? [] });
    return { ok: true, ...r };
  } catch (e) {
    return fail(e);
  }
}

export async function confirmCashout(id: number, code: string): Promise<Result<{ holdHours: number }>> {
  const me = await requireUser();
  try {
    const r = await confirmWithdrawal(me.id, id, code);
    revalidatePath("/cashout");
    revalidatePath("/earn");
    return { ok: true, ...r };
  } catch (e) {
    return fail(e);
  }
}
