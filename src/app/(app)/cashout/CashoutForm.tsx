"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { IconInfo } from "@/components/Icons";
import { FIRST_REVIEW_HOURS, MIN_PAYOUT_USD, PAYOUT_METHODS, POINTS_PER_USD, REVIEW_HOURS, type PayoutMethodId } from "@/lib/payouts";
import { fmtPts } from "@/lib/mockUser";
import { confirmCashout, startCashout } from "./actions";

const AMOUNTS = [10, 15, 20, 25, 50, 100];

export function CashoutForm({ availablePts, limitUsd, hasOpenRequest }: { availablePts: number; limitUsd: number; hasOpenRequest: boolean }) {
  const router = useRouter();
  const [method, setMethod] = useState<PayoutMethodId>(PAYOUT_METHODS[0].id);
  const [amount, setAmount] = useState(MIN_PAYOUT_USD);
  const [destination, setDestination] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, setPending] = useState<{ id: number; summary: string } | null>(null); // waiting for the email code
  const [code, setCode] = useState("");

  const m = PAYOUT_METHODS.find((x) => x.id === method)!;
  const pts = amount * POINTS_PER_USD;
  // Only amounts within the user's limit and balance (always show the minimum).
  const amounts = AMOUNTS.filter((v) => v === MIN_PAYOUT_USD || (v <= limitUsd && v * POINTS_PER_USD <= availablePts));

  async function submit() {
    setMsg(null);
    if (amount < m.minUsd) return setMsg({ ok: false, text: `Minimum for ${m.name} is $${m.minUsd}.` });
    if (pts > availablePts) return setMsg({ ok: false, text: "Not enough available points." });
    if (!destination.trim()) return setMsg({ ok: false, text: `Enter your ${m.fieldLabel.toLowerCase()}.` });
    setBusy(true);
    const r = await startCashout({ method, amountUsd: amount, destination });
    setBusy(false);
    if (!r.ok) return setMsg({ ok: false, text: r.error });
    setPending({ id: r.id, summary: r.summary });
  }

  async function confirm() {
    if (!pending) return;
    setBusy(true);
    const r = await confirmCashout(pending.id, code);
    setBusy(false);
    if (!r.ok) return setMsg({ ok: false, text: r.error });
    setPending(null);
    setCode("");
    setDestination("");
    setMsg({ ok: true, text: `Cash-out requested. We'll review it and send it within ${r.holdHours} hours.` });
    router.refresh();
  }

  if (hasOpenRequest && !msg) {
    return (
      <p role="status" className="rounded-xl border border-brand bg-white p-4 text-sm font-semibold">
        You have a cash-out in review. You can request another once it&apos;s paid.
      </p>
    );
  }

  if (pending) {
    return (
      <div className="flex flex-col gap-3 rounded-card border border-line bg-white p-4">
        <h2 className="text-lg font-extrabold">Check your email</h2>
        <p className="text-sm text-muted">We sent a 6-digit code to confirm <strong className="text-ink">{pending.summary}</strong>. It expires in 15 minutes.</p>
        <label className="flex flex-col gap-1.5 text-sm font-bold">
          Confirmation code
          <input value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
            inputMode="numeric" autoComplete="one-time-code" placeholder="123456"
            className="h-[54px] rounded-xl border-[1.5px] border-line px-3.5 text-center text-2xl font-bold tracking-[0.4em] focus:border-brand" />
        </label>
        {msg && !msg.ok && <p role="alert" className="text-sm font-semibold">{msg.text}</p>}
        <button type="button" onClick={confirm} disabled={busy || code.length !== 6}
          className="h-[54px] rounded-btn bg-cta text-[17px] font-extrabold text-on-cta transition-colors hover:bg-cta-hover disabled:bg-track disabled:text-muted">
          {busy ? "Confirming…" : "Confirm cash-out"}
        </button>
        <button type="button" onClick={() => { setPending(null); setMsg(null); setCode(""); }} className="text-sm font-semibold text-muted hover:text-ink">
          Cancel
        </button>
      </div>
    );
  }

  return (
    <>
      <span className="mt-1 text-sm font-bold">Choose a network (USDT)</span>
      <div className="grid grid-cols-3 gap-2.5">
        {PAYOUT_METHODS.map((p) => {
          const on = p.id === method;
          return (
            <button key={p.id} type="button" aria-pressed={on} onClick={() => { setMethod(p.id); setMsg(null); }}
              className={`flex min-h-16 flex-col justify-center gap-0.5 rounded-btn border-2 px-3.5 py-3 text-left transition-colors ${on ? "border-brand" : "border-line hover:border-ink"}`}>
              <span className="text-[15px] font-bold">{p.name.replace("USDT · ", "")}</span>
              <span className="text-xs text-subtle">Min ${p.minUsd}</span>
            </button>
          );
        })}
      </div>

      <span className="mt-1 text-sm font-bold">Amount</span>
      <div className="flex flex-wrap gap-2">
        {amounts.map((v) => {
          const on = v === amount;
          return (
            <button key={v} type="button" aria-pressed={on} onClick={() => { setAmount(v); setMsg(null); }}
              className={`min-h-12 min-w-16 flex-1 rounded-xl border-2 text-base font-bold transition-colors ${on ? "border-brand bg-brand text-on-brand" : "border-line text-muted hover:border-ink"}`}>
              ${v}
            </button>
          );
        })}
      </div>

      <label className="flex flex-col gap-1.5 text-sm font-bold">
        {m.fieldLabel}
        <input value={destination} onChange={(e) => setDestination(e.target.value)} placeholder={m.fieldHint}
          autoComplete="off" autoCapitalize="off" autoCorrect="off" spellCheck={false}
          className="h-[50px] rounded-xl border-[1.5px] border-line px-3.5 text-base font-normal focus:border-brand" />
      </label>

      <div className="flex gap-2.5 rounded-2xl border border-line bg-white p-3.5 text-[13px] leading-normal text-muted">
        <IconInfo size={20} className="flex-none text-brand-strong" />
        <span>
          Send only to a <strong className="text-ink">USDT</strong> address on <strong className="text-ink">{m.network}</strong> – crypto sent to the wrong network can&apos;t be recovered.
          Cash-outs are reviewed within {REVIEW_HOURS} hours (your first can take up to {FIRST_REVIEW_HOURS}). We&apos;ll email a code to confirm.
        </span>
      </div>

      <button type="button" onClick={submit} disabled={busy}
        className="h-[54px] rounded-btn bg-cta text-[17px] font-extrabold text-on-cta transition-colors hover:bg-cta-hover disabled:opacity-70">
        {busy ? "Sending code…" : `Withdraw $${amount} (${fmtPts(pts)} pts)`}
      </button>

      {msg && (
        <p role={msg.ok ? "status" : "alert"} className={`rounded-xl border bg-white p-3.5 text-sm font-semibold ${msg.ok ? "border-brand" : "border-line"}`}>
          {msg.text}
        </p>
      )}
    </>
  );
}
