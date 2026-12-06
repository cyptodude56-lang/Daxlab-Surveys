// Small shared pieces for admin pages.
import { POINTS_PER_USD } from "@/lib/payouts";
export function Card({ title, children }: { title?: string; children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-3 rounded-card border border-line bg-white p-4">
      {title && <h2 className="text-base font-extrabold">{title}</h2>}
      {children}
    </section>
  );
}

export function Table({ head, children }: { head: string[]; children: React.ReactNode }) {
  return (
    <div className="overflow-x-auto rounded-card border border-line">
      <table className="w-full min-w-[720px] text-left text-sm">
        <thead className="bg-track text-xs uppercase tracking-wide text-muted">
          <tr>{head.map((h) => <th key={h} className="px-3 py-2.5 font-bold">{h}</th>)}</tr>
        </thead>
        <tbody className="[&>tr]:border-t [&>tr]:border-line [&_td]:px-3 [&_td]:py-2.5 [&_td]:align-top">{children}</tbody>
      </table>
    </div>
  );
}

export const btn = "h-9 rounded-lg px-3 text-sm font-bold transition-colors";
export const btnPrimary = `${btn} bg-cta text-on-cta hover:bg-cta-hover`;
export const btnGhost = `${btn} border border-line bg-white hover:border-ink`;
export const input = "h-9 rounded-lg border border-line bg-white px-2.5 text-sm focus:border-brand";

export const fmtDate = (d: Date | null | undefined) =>
  d ? new Date(d).toLocaleString("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" }) : "—";
export const usd = (pts: number) => `$${(pts / POINTS_PER_USD).toFixed(2)}`;
