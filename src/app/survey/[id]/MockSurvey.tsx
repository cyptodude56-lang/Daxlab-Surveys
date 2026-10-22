"use client";

import Link from "next/link";
import { useState } from "react";
import { IconBack, IconCheck } from "@/components/Icons";
import { fmtPts } from "@/lib/mockUser";

const QUESTIONS = [
  { q: "How often do you shop online?", o: ["Daily", "Weekly", "Monthly", "Rarely or never"] },
  { q: "Which device do you shop on most?", o: ["Phone", "Laptop or desktop", "Tablet", "In store only"] },
  { q: 'To show you are reading carefully, please select "Blue".', o: ["Red", "Green", "Blue", "Yellow"] },
  { q: "What matters most when you buy?", o: ["Price", "Delivery speed", "Reviews", "Brand"] },
];

export function MockSurvey({ id, points }: { id: string; points: number }) {
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [status, setStatus] = useState<"idle" | "sending" | "done" | "error">("idle");

  const cur = QUESTIONS[step];
  const picked = answers[step];
  const last = step === QUESTIONS.length - 1;

  async function next() {
    if (picked === undefined) return;
    if (!last) return setStep(step + 1);
    setStatus("sending");
    // Simulates the provider calling our postback URL after completion.
    const res = await fetch("/api/mock-complete", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ surveyId: id }),
    });
    setStatus(res.ok ? "done" : "error");
  }

  return (
    <main className="mx-auto flex min-h-dvh max-w-[480px] flex-col bg-page sm:border-x sm:border-line">
      <header className="flex items-center gap-3 border-b border-line px-5 py-4">
        <Link href="/earn" aria-label="Back to surveys" className="flex h-11 w-11 items-center justify-center rounded-xl border border-line transition-colors hover:border-ink">
          <IconBack size={22} />
        </Link>
        <div className="flex flex-col">
          <span className="font-semibold">Survey #{id}</span>
          <span className="text-xs text-subtle">+{fmtPts(points)} pts</span>
        </div>
      </header>

      {status !== "done" ? (
        <div className="flex flex-1 flex-col gap-5 px-5 py-6">
          <div className="flex flex-col gap-2">
            <span className="text-[13px] font-semibold text-subtle">Question {step + 1} of {QUESTIONS.length}</span>
            <div className="h-2 rounded-full bg-track">
              <div className="h-2 rounded-full bg-brand transition-[width]" style={{ width: `${((step + 1) / QUESTIONS.length) * 100}%` }} />
            </div>
          </div>

          <h1 id="question" className="text-[23px] font-bold leading-snug">{cur.q}</h1>

          <div role="radiogroup" aria-labelledby="question" className="flex flex-col gap-2.5">
            {cur.o.map((label, i) => {
              const on = picked === i;
              return (
                <button
                  key={label}
                  type="button"
                  role="radio"
                  aria-checked={on}
                  onClick={() => setAnswers({ ...answers, [step]: i })}
                  className={`flex min-h-14 items-center gap-3 rounded-btn border-2 px-4 text-left text-base font-semibold transition-colors ${on ? "border-brand" : "border-line hover:border-ink"}`}
                >
                  <span className={`h-5 w-5 flex-none rounded-full ${on ? "border-[6px] border-brand" : "border-2 border-line"}`} />
                  {label}
                </button>
              );
            })}
          </div>

          <div className="flex-1" />
          {status === "error" && <p role="alert" className="text-sm font-semibold">Something went wrong. Please try again.</p>}
          <button
            type="button"
            onClick={next}
            disabled={picked === undefined || status === "sending"}
            aria-busy={status === "sending"}
            className="h-[54px] rounded-btn bg-cta text-[17px] font-extrabold text-on-cta transition-colors hover:bg-cta-hover disabled:bg-track disabled:text-muted"
          >
            {status === "sending" ? "Submitting…" : last ? "Submit" : "Next"}
          </button>
        </div>
      ) : (
        <div className="flex flex-1 flex-col items-center justify-center gap-4 px-6 py-8 text-center">
          <div className="flex h-[88px] w-[88px] items-center justify-center rounded-[28px] bg-brand text-on-brand">
            <IconCheck size={44} />
          </div>
          <h2 className="text-[28px] font-extrabold tracking-tight">+{fmtPts(points)} points</h2>
          <p className="max-w-[290px] leading-relaxed text-muted">
            Survey complete. Points are pending until the partner confirms – usually within a few minutes.
          </p>
          <Link href="/earn" className="mt-2 flex h-[54px] w-full items-center justify-center rounded-btn bg-cta text-[17px] font-extrabold text-on-cta">
            Find another survey
          </Link>
        </div>
      )}
    </main>
  );
}
