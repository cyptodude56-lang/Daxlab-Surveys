"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { authClient } from "@/lib/auth-client";

const input = "h-12 min-w-0 rounded-xl border-[1.5px] border-line bg-white px-3 text-base transition-colors focus:border-brand";
const primary =
  "h-12 flex-none rounded-btn bg-cta px-5 text-[15px] font-extrabold text-on-cta transition-colors hover:bg-cta-hover disabled:opacity-60";

/** Phone number entry → SMS code → verified (+100 pts). */
export function PhoneVerify({ dialCode, country }: { dialCode: string | null; country: string | null }) {
  const router = useRouter();
  const [step, setStep] = useState<"number" | "code">("number");
  const [phone, setPhone] = useState(""); // full +E.164 number once sent
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  if (!dialCode) {
    return <p className="text-sm text-muted">Phone verification isn&apos;t available for {country ?? "your country"} yet.</p>;
  }

  function toFull(local: string) {
    // Drop spaces/dashes and a leading trunk 0 (e.g. UK 07700… → +447700…).
    const digits = local.replace(/\D/g, "").replace(/^0+/, "");
    return `${dialCode}${digits}`;
  }

  async function sendCode(e?: React.FormEvent<HTMLFormElement>) {
    e?.preventDefault();
    let full = phone;
    if (e) {
      const local = String(new FormData(e.currentTarget).get("phone") ?? "");
      full = toFull(local);
      if (!/^\+[1-9]\d{7,14}$/.test(full)) return setError("Enter a valid phone number.");
    }
    setBusy(true);
    setError(null);
    setInfo(null);
    const { error } = await authClient.phoneNumber.sendOtp({ phoneNumber: full });
    setBusy(false);
    if (error) {
      return setError(error.status === 429 ? "Too many codes requested. Please try again in an hour." : (error.message ?? "Could not send the code."));
    }
    setPhone(full);
    setStep("code");
    if (!e) setInfo("New code sent.");
  }

  async function verify(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const code = String(new FormData(e.currentTarget).get("code") ?? "").replace(/\D/g, "");
    if (code.length !== 6) return setError("Enter the 6-digit code.");
    setBusy(true);
    setError(null);
    const { error } = await authClient.phoneNumber.verify({ phoneNumber: phone, code, updatePhoneNumber: true });
    setBusy(false);
    if (error) {
      const msg =
        error.code === "OTP_EXPIRED" ? "The code has expired. Send a new one." :
        error.code === "TOO_MANY_ATTEMPTS" ? "Too many wrong codes. Send a new one." :
        error.code === "INVALID_OTP" ? "Wrong code. Check the SMS and try again." :
        error.code === "PHONE_NUMBER_EXIST" ? "This number is already used by another account." :
        (error.message ?? "Could not verify the code.");
      return setError(msg);
    }
    router.refresh();
  }

  return (
    <div className="flex flex-col gap-3 pt-1">
      {step === "number" ? (
        <form onSubmit={sendCode} noValidate className="flex flex-col gap-2">
          <label htmlFor="phone" className="text-sm font-semibold">Mobile number</label>
          <div className="flex gap-2">
            <div className="flex min-w-0 flex-1 overflow-hidden rounded-xl border-[1.5px] border-line focus-within:border-brand">
              <span className="flex flex-none items-center border-r border-line bg-track px-3 text-base font-bold" aria-label={`Country code ${dialCode}`}>{dialCode}</span>
              <input id="phone" name="phone" type="tel" inputMode="tel" autoComplete="tel-national" placeholder="Phone number"
                className="h-12 min-w-0 flex-1 bg-white px-3 text-base outline-none" />
            </div>
            <button type="submit" disabled={busy} aria-busy={busy} className={primary}>{busy ? "Sending…" : "Send code"}</button>
          </div>
          <p className="text-xs text-subtle">We&apos;ll text you a 6-digit code. Must be a {country} mobile number. Standard SMS rates may apply.</p>
        </form>
      ) : (
        <form onSubmit={verify} noValidate className="flex flex-col gap-2">
          <label htmlFor="code" className="text-sm font-semibold">Enter the code sent to {phone}</label>
          <div className="flex gap-2">
            <input id="code" name="code" type="text" inputMode="numeric" autoComplete="one-time-code" maxLength={6} placeholder="123456" autoFocus
              className={`${input} flex-1 tracking-[0.3em]`} />
            <button type="submit" disabled={busy} aria-busy={busy} className={primary}>{busy ? "Checking…" : "Verify"}</button>
          </div>
          <div className="flex gap-4 text-sm">
            <button type="button" onClick={() => sendCode()} disabled={busy} className="font-semibold text-brand-strong hover:text-ink">Resend code</button>
            <button type="button" onClick={() => { setStep("number"); setError(null); setInfo(null); }} className="font-semibold text-muted hover:text-ink">Change number</button>
          </div>
        </form>
      )}
      {info && <p role="status" className="text-sm font-semibold">{info}</p>}
      {error && <p role="alert" className="rounded-xl border border-line p-3 text-sm font-semibold">{error}</p>}
    </div>
  );
}
