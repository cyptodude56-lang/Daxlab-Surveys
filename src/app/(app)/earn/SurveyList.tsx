"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { IconArrowRight, IconClock } from "@/components/Icons";
import type { Survey } from "@/lib/providers/types";
import { fmtPts } from "@/lib/mockUser";

const SORTS = {
  best: { label: "Best match", fn: () => 0 },
  rate: { label: "Most pts per minute", fn: (a: Survey, b: Survey) => b.points / b.minutes - a.points / a.minutes },
  points: { label: "Highest points", fn: (a: Survey, b: Survey) => b.points - a.points },
  quick: { label: "Shortest first", fn: (a: Survey, b: Survey) => a.minutes - b.minutes },
} as const;

type SortKey = keyof typeof SORTS;

export function SurveyList({ surveys }: { surveys: Survey[] }) {
  const [sort, setSort] = useState<SortKey>("best");
  const list = useMemo(() => [...surveys].sort(SORTS[sort].fn), [surveys, sort]);

  return (
    <section aria-label="Available surveys" className="flex flex-col gap-4">
      <div className="flex items-center gap-3">
        <label htmlFor="sort" className="flex items-center gap-2 text-sm text-muted">
          Sort by:
          <select
            id="sort"
            value={sort}
            onChange={(e) => setSort(e.target.value as SortKey)}
            className="rounded-lg bg-transparent py-1 font-bold text-ink focus:outline-none"
          >
            {Object.entries(SORTS).map(([k, v]) => (
              <option key={k} value={k}>{v.label}</option>
            ))}
          </select>
        </label>
        <span className="h-px flex-1 bg-line" aria-hidden="true" />
        <span className="text-xs text-subtle">{list.length} available</span>
      </div>

      <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {list.map((s) => (
          <li key={s.id} className="flex flex-col gap-3 rounded-card border border-line bg-white p-4 shadow-[0_2px_10px_rgba(0,0,0,0.04)]">
            <div className="flex items-start justify-between">
              <div className="flex flex-col">
                <span className="text-xs text-subtle">Survey ID</span>
                <span className="text-sm font-bold">{s.id}</span>
              </div>
              <span className="flex items-center gap-1 text-sm font-bold">
                <IconClock size={18} /> {s.minutes} min
              </span>
            </div>
            <div className="flex flex-col items-center">
              <span className="text-[30px] font-extrabold leading-tight text-brand-strong">
                {fmtPts(s.points)} <span className="text-lg">pts</span>
              </span>
              <span className="text-xs font-semibold text-subtle">{Math.round(s.points / s.minutes)} pts/min</span>
            </div>
            <Link
              href={`/survey/${s.id}`}
              aria-label={`Start survey ${s.id}, ${s.minutes} minutes, ${s.points} points`}
              className="flex h-12 items-center justify-center gap-2 rounded-full bg-cta text-base font-extrabold text-on-cta transition-colors hover:bg-cta-hover"
            >
              Start survey <IconArrowRight size={20} />
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
