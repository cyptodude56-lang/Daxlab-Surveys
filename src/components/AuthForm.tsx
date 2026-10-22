"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { authClient } from "@/lib/auth-client";
import { COUNTRIES } from "@/lib/countries";
import { LogoMark } from "./Logo";


const input =
  "h-[50px] rounded-xl border-[1.5px] bg-white px-3.5 text-base font-normal transition-colors focus:border-brand";
const textLink = "font-semibold text-brand-strong hover:text-ink";

type Errors = Partial<Record<"email" | "password" | "adult" | "form", string>>;

function FieldError({ id, msg }: { id: string; msg?: string }) {
  if (!msg) return null;
  return <p id={id} className="text-[13px] font-semibold text-ink">{msg}</p>;
}

export function AuthForm({ mode, initialError }: { mode: "signup" | "login"; initialError?: string }) {
  const router = useRouter();
  const [errors, setErrors] = useState<Errors>(initialError ? { form: initialError } : {});
  const [busy, setBusy] = useState(false);
  const [sentTo, setSentTo] = useState<string | null>(null); // "check your email" screen
  const [resent, setResent] = useState(false);
  const [linkMode, setLinkMode] = useState(false); // "check your email" screen is for a sign-in link
  const isSignup = mode === "signup";

  async function google() {
    setBusy(true);
    const { error } = await authClient.signIn.social({ provider: "google", callbackURL: "/earn" });
    if (error) {
      setBusy(false);
      setErrors({ form: error.message ?? "Google sign-in failed. Please try again." });
    }
  }

  async function emailLink() {
    const field = document.getElementById("email") as HTMLInputElement | null;
    const email = field?.value.trim() ?? "";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      field?.focus();
      return setErrors({ email: "Enter your email first, then tap “Email me a sign-in link”." });
    }
    setErrors({});
    setBusy(true);
    const { error } = await authClient.signIn.magicLink({ email, callbackURL: "/earn", errorCallbackURL: "/login" });
    setBusy(false);
    if (error) {
      return setErrors({ form: error.status === 429 ? "Too many links requested. Please wait a few minutes." : (error.message ?? "Could not send the link.") });
    }
    setLinkMode(true);
    setSentTo(email);
  }

  async function resend() {
    if (!sentTo) return;
    if (linkMode) {
      await authClient.signIn.magicLink({ email: sentTo, callbackURL: "/earn", errorCallbackURL: "/login" });
      return setResent(true);
    }
    await authClient.sendVerificationEmail({ email: sentTo, callbackURL: "/earn" });
    setResent(true);
  }

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const f = new FormData(form);
    const next: Errors = {};
    const email = String(f.get("email") ?? "").trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) next.email = "Enter a valid email address.";
    if (String(f.get("password") ?? "").length < 8) next.password = "Use at least 8 characters.";
    if (isSignup && !f.get("adult")) next.adult = "You must be 18 or older and accept the Terms.";
    setErrors(next);

    const first = Object.keys(next)[0];
    if (first) {
      (form.elements.namedItem(first) as HTMLElement | null)?.focus();
      return;
    }
    setBusy(true);
    const password = String(f.get("password"));

    if (isSignup) {
      const { error } = await authClient.signUp.email({
        email,
        password,
        name: email.split("@")[0],
        country: String(f.get("country") ?? ""),
        adultConfirmed: true,
        callbackURL: "/earn", // where the link in the verification email lands
      });
      setBusy(false);
      if (error) return setErrors({ form: error.message ?? "Could not create your account." });
      setSentTo(email);
      return;
    }

    const { error } = await authClient.signIn.email({ email, password, callbackURL: "/earn" });
    if (error) {
      setBusy(false);
      if (error.status === 403) {
        setSentTo(email); // not verified yet – Better Auth re-sends the link
        return;
      }
      return setErrors({ form: error.message ?? "Wrong email or password." });
    }
    router.push("/earn");
    router.refresh();
  }

  if (sentTo) {
    return (
      <main className="mx-auto flex min-h-screen max-w-[440px] flex-col gap-5 px-6 py-7">
        <Link href="/" className="flex items-center gap-2.5 self-start text-ink">
          <LogoMark size={34} />
          <span className="text-lg font-extrabold tracking-tight">DaxLab <span className="text-brand-strong">Surveys</span></span>
        </Link>
        <div className="mt-6 flex flex-col gap-3" role="status">
          <h1 className="text-[30px] font-extrabold tracking-tight">Check your email</h1>
          <p className="text-[15px] leading-relaxed text-muted">
            {linkMode ? (
              <>If <strong className="text-ink">{sentTo}</strong> has a DaxLab account, we sent it a sign-in link. Tap it to log in – it works once, for 15 minutes.</>
            ) : (
              <>We sent a verification link to <strong className="text-ink">{sentTo}</strong>. Tap it to activate your account and start earning.</>
            )}
          </p>
          <p className="text-sm text-subtle">Can&apos;t find it? Check your spam folder.</p>
        </div>
        <button type="button" onClick={resend} disabled={resent}
          className="h-[52px] rounded-btn border-[1.5px] border-line bg-white text-base font-semibold transition-colors hover:border-ink disabled:opacity-60">
          {resent ? "Link sent again" : "Resend link"}
        </button>
        {linkMode ? (
          <button type="button" onClick={() => { setSentTo(null); setLinkMode(false); setResent(false); }} className={`${textLink} text-center text-sm`}>Back to log in</button>
        ) : (
          <Link href="/login" className={`${textLink} text-center text-sm`}>Back to log in</Link>
        )}
      </main>
    );
  }

  const border = (k: keyof Errors) => (errors[k] ? "border-ink" : "border-line");

  return (
    <main className="mx-auto flex min-h-screen max-w-[440px] flex-col gap-5 px-6 py-7">
      <Link href="/" className="flex items-center gap-2.5 self-start text-ink">
        <LogoMark size={34} />
        <span className="text-lg font-extrabold tracking-tight">DaxLab <span className="text-brand-strong">Surveys</span></span>
      </Link>

      <div className="mt-2 flex flex-col gap-1.5">
        <h1 className="text-[30px] font-extrabold tracking-tight">{isSignup ? "Create your account" : "Welcome back"}</h1>
        <p className="text-[15px] text-muted">{isSignup ? "Start earning in under a minute." : "Log in to keep earning."}</p>
      </div>

      <button type="button" onClick={google} disabled={busy} className="flex h-[52px] items-center justify-center gap-2.5 rounded-btn border-[1.5px] border-line bg-white text-base font-semibold transition-colors hover:border-ink disabled:opacity-60">
        Continue with Google
      </button>

      <div className="flex items-center gap-3 text-[13px] text-subtle">
        <span className="h-px flex-1 bg-line" />or with email<span className="h-px flex-1 bg-line" />
      </div>

      <form onSubmit={onSubmit} className="flex flex-col gap-3.5" noValidate>
        <div className="flex flex-col gap-1.5">
          <label htmlFor="email" className="text-sm font-semibold">Email</label>
          <input id="email" name="email" type="email" autoComplete="email" inputMode="email" placeholder="you@example.com"
            aria-invalid={!!errors.email} aria-describedby={errors.email ? "email-error" : undefined} className={`${input} ${border("email")}`} />
          <FieldError id="email-error" msg={errors.email} />
        </div>

        <div className="flex flex-col gap-1.5">
          <div className="flex items-center justify-between">
            <label htmlFor="password" className="text-sm font-semibold">Password</label>
            {!isSignup && <Link href="/forgot-password" className={`${textLink} text-sm`}>Forgot password?</Link>}
          </div>
          <input id="password" name="password" type="password" autoComplete={isSignup ? "new-password" : "current-password"}
            aria-invalid={!!errors.password} aria-describedby={errors.password ? "password-error" : "password-help"} className={`${input} ${border("password")}`} />
          {errors.password ? <FieldError id="password-error" msg={errors.password} /> : <p id="password-help" className="text-[13px] text-subtle">At least 8 characters.</p>}
        </div>

        {isSignup && (
          <>
            <div className="flex flex-col gap-1.5">
              <label htmlFor="country" className="text-sm font-semibold">Country</label>
              <select id="country" name="country" className={`${input} border-line`} defaultValue="United States">
                {COUNTRIES.map((c) => <option key={c}>{c}</option>)}
              </select>
            </div>
            <div className="flex flex-col gap-1.5">
              <label className="flex items-start gap-2.5 text-sm leading-snug text-muted">
                <input name="adult" type="checkbox" aria-invalid={!!errors.adult} aria-describedby={errors.adult ? "adult-error" : undefined}
                  className="mt-0.5 h-5 w-5 flex-none accent-brand" />
                <span>I&apos;m 18 or older and agree to the <Link href="/terms" className={textLink}>Terms</Link> and <Link href="/privacy" className={textLink}>Privacy Policy</Link>.</span>
              </label>
              <FieldError id="adult-error" msg={errors.adult} />
            </div>
            <div className="flex h-16 items-center justify-center rounded-xl border border-dashed border-line text-[13px] text-subtle">
              [Cloudflare Turnstile check]
            </div>
          </>
        )}

        {errors.form && <p role="alert" className="rounded-xl border border-line p-3 text-sm font-semibold text-ink">{errors.form}</p>}
        <button type="submit" disabled={busy} aria-busy={busy}
          className="h-[54px] rounded-btn bg-cta text-[17px] font-extrabold text-on-cta transition-colors hover:bg-cta-hover disabled:opacity-70">
          {busy ? (isSignup ? "Creating account…" : "Logging in…") : isSignup ? "Create account" : "Log in"}
        </button>
        {!isSignup && (
          <button type="button" onClick={emailLink} disabled={busy}
            className="h-[52px] rounded-btn border-[1.5px] border-line bg-white text-base font-semibold transition-colors hover:border-ink disabled:opacity-60">
            Email me a sign-in link
          </button>
        )}
      </form>

      <p className="text-center text-sm text-muted">
        {isSignup ? "Already have an account? " : "New here? "}
        <Link href={isSignup ? "/login" : "/signup"} className={textLink}>{isSignup ? "Log in" : "Create an account"}</Link>
      </p>
    </main>
  );
}
