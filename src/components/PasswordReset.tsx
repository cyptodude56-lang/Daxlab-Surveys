"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { authClient } from "@/lib/auth-client";
import { LogoMark } from "./Logo";

const input = "h-[50px] rounded-xl border-[1.5px] border-line bg-white px-3.5 text-base transition-colors focus:border-brand";
const primary =
  "h-[54px] rounded-btn bg-cta text-[17px] font-extrabold text-on-cta transition-colors hover:bg-cta-hover disabled:opacity-70";
const textLink = "font-semibold text-brand-strong hover:text-ink";

function Shell({ title, sub, children }: { title: string; sub: React.ReactNode; children: React.ReactNode }) {
  return (
    <main className="mx-auto flex min-h-screen max-w-[440px] flex-col gap-5 px-6 py-7">
      <Link href="/" className="flex items-center gap-2.5 self-start text-ink">
        <LogoMark size={34} />
        <span className="text-lg font-extrabold tracking-tight">DaxLab <span className="text-brand-strong">Surveys</span></span>
      </Link>
      <div className="mt-2 flex flex-col gap-1.5">
        <h1 className="text-[30px] font-extrabold tracking-tight">{title}</h1>
        <p className="text-[15px] leading-relaxed text-muted">{sub}</p>
      </div>
      {children}
    </main>
  );
}

export function ForgotPasswordForm() {
  const [busy, setBusy] = useState(false);
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const email = String(new FormData(e.currentTarget).get("email") ?? "").trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return setError("Enter a valid email address.");
    setBusy(true);
    setError(null);
    const { error } = await authClient.requestPasswordReset({ email, redirectTo: "/reset-password" });
    setBusy(false);
    if (error && error.status === 429) return setError("Too many requests. Please wait a few minutes and try again.");
    // Same message whether or not the account exists, so nobody can probe which emails are registered.
    setSentTo(email);
  }

  if (sentTo) {
    return (
      <Shell title="Check your email" sub={<>If an account exists for <strong className="text-ink">{sentTo}</strong>, we sent a link to choose a new password. It works for 1 hour.</>}>
        <p className="text-sm text-subtle">Can&apos;t find it? Check your spam folder.</p>
        <Link href="/login" className={`${textLink} text-center text-sm`}>Back to log in</Link>
      </Shell>
    );
  }

  return (
    <Shell title="Forgot password?" sub="Enter your account email and we’ll send you a link to choose a new password.">
      <form onSubmit={onSubmit} noValidate className="flex flex-col gap-3.5">
        <div className="flex flex-col gap-1.5">
          <label htmlFor="email" className="text-sm font-semibold">Email</label>
          <input id="email" name="email" type="email" autoComplete="email" inputMode="email" placeholder="you@example.com" className={input} autoFocus />
        </div>
        {error && <p role="alert" className="rounded-xl border border-line p-3 text-sm font-semibold">{error}</p>}
        <button type="submit" disabled={busy} aria-busy={busy} className={primary}>{busy ? "Sending…" : "Send reset link"}</button>
      </form>
      <p className="text-center text-sm text-muted">Remembered it? <Link href="/login" className={textLink}>Log in</Link></p>
    </Shell>
  );
}

export function ResetPasswordForm({ token, invalid }: { token?: string; invalid?: boolean }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  if (invalid || !token) {
    return (
      <Shell title="Link expired" sub="This reset link is invalid or has expired. Links work once, for 1 hour.">
        <Link href="/forgot-password" className={`${primary} flex items-center justify-center`}>Send a new link</Link>
      </Shell>
    );
  }

  if (done) {
    return (
      <Shell title="Password changed" sub="Your new password is set. For safety, you’ve been logged out on all devices.">
        <button type="button" onClick={() => router.push("/login")} className={primary}>Log in</button>
      </Shell>
    );
  }

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const pw = String(f.get("password") ?? "");
    if (pw.length < 8) return setError("Use at least 8 characters.");
    if (pw !== String(f.get("confirm") ?? "")) return setError("The two passwords don’t match.");
    setBusy(true);
    setError(null);
    const { error } = await authClient.resetPassword({ newPassword: pw, token: token! });
    setBusy(false);
    if (error) return setError(error.code === "INVALID_TOKEN" ? "This link has expired. Request a new one." : (error.message ?? "Could not change the password."));
    setDone(true);
  }

  return (
    <Shell title="Choose a new password" sub="Use at least 8 characters. Don’t reuse a password from another site.">
      <form onSubmit={onSubmit} noValidate className="flex flex-col gap-3.5">
        <div className="flex flex-col gap-1.5">
          <label htmlFor="password" className="text-sm font-semibold">New password</label>
          <input id="password" name="password" type="password" autoComplete="new-password" className={input} autoFocus />
        </div>
        <div className="flex flex-col gap-1.5">
          <label htmlFor="confirm" className="text-sm font-semibold">Confirm new password</label>
          <input id="confirm" name="confirm" type="password" autoComplete="new-password" className={input} />
        </div>
        {error && <p role="alert" className="rounded-xl border border-line p-3 text-sm font-semibold">{error}</p>}
        <button type="submit" disabled={busy} aria-busy={busy} className={primary}>{busy ? "Saving…" : "Save new password"}</button>
      </form>
    </Shell>
  );
}
