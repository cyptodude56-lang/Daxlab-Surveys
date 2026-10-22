"use client";

import { useState } from "react";
import type { Faq, FaqGroup } from "@/lib/faq";

function Item({ f }: { f: Faq }) {
  return (
    <details className="group border-b border-line last:border-b-0">
      <summary className="flex cursor-pointer list-none items-center justify-between gap-3 py-3.5 text-[15px] font-semibold">
        {f.q}
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" aria-hidden="true"
          className="flex-none transition-transform group-open:rotate-180"><path d="M6 9l6 6 6-6" /></svg>
      </summary>
      <p className="pb-4 text-sm leading-relaxed text-muted">{f.a}</p>
    </details>
  );
}

export function FaqList({ top, groups }: { top: Faq[]; groups: FaqGroup[] }) {
  const [q, setQ] = useState("");
  const term = q.trim().toLowerCase();
  const matches = term
    ? [...top, ...groups.flatMap((g) => g.items)].filter((f) => (f.q + " " + f.a).toLowerCase().includes(term))
    : [];

  return (
    <div className="flex flex-col gap-4">
      <label className="relative">
        <span className="sr-only">Search help</span>
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true"
          className="absolute left-3.5 top-1/2 -translate-y-1/2 text-subtle"><circle cx="11" cy="11" r="7" /><path d="M20 20l-3.5-3.5" /></svg>
        <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search"
          className="h-12 w-full rounded-xl border-[1.5px] border-line bg-white pl-10 pr-3.5 text-base focus:border-brand" />
      </label>

      {term ? (
        <div className="rounded-card border border-line bg-white px-4">
          {matches.length ? matches.map((f) => <Item key={f.q} f={f} />) : <p className="py-4 text-sm text-muted">No answers found. Try another word, or contact support.</p>}
        </div>
      ) : (
        <>
          <div className="rounded-card border border-line bg-white px-4 pt-3 shadow-[0_2px_10px_rgba(0,0,0,0.04)]">
            <h3 className="flex items-center gap-2 text-base font-extrabold">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="var(--color-brand)" aria-hidden="true"><path d="M12 2l3 6.5 7 .8-5.2 4.8 1.4 7L12 17.6 5.8 21l1.4-7L2 9.3l7-.8z" /></svg>
              Top questions
            </h3>
            {top.map((f) => <Item key={f.q} f={f} />)}
          </div>
          {groups.map((g) => (
            <details key={g.title} className="group rounded-card border border-line bg-white px-4">
              <summary className="flex cursor-pointer list-none items-center justify-between py-4 text-base font-extrabold">
                {g.title}
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" aria-hidden="true"
                  className="transition-transform group-open:rotate-180"><path d="M6 9l6 6 6-6" /></svg>
              </summary>
              <div className="border-t border-line">{g.items.map((f) => <Item key={f.q} f={f} />)}</div>
            </details>
          ))}
        </>
      )}
    </div>
  );
}
