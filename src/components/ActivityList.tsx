import type { ActivityItem } from "@/lib/ledger";
import { fmtPts } from "@/lib/mockUser";

// Label + amount colour per activity type.
// Credited = green (only use of green); pending = orange; withdrawal/reversed = black.
const STYLE: Record<ActivityItem["kind"], { label: string; amount: string }> = {
  pending: { label: "Pending", amount: "text-brand-strong" },
  credited: { label: "Credited", amount: "text-credited" },
  bonus: { label: "Credited", amount: "text-credited" },
  refund: { label: "Refunded", amount: "text-credited" },
  withdrawal: { label: "Withdrawal", amount: "text-ink" },
  reversed: { label: "Reversed", amount: "text-ink" },
};

function when(d: Date) {
  return new Date(d).toLocaleString("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });
}

export function ActivityList({ items }: { items: ActivityItem[] }) {
  return (
    <section aria-labelledby="activity-title" className="flex flex-col gap-2">
      <h2 id="activity-title" className="mt-2 text-sm font-bold lg:mt-0 lg:text-base">Recent activity</h2>
      {items.length === 0 ? (
        <p className="rounded-card border border-line bg-white p-4 text-sm text-muted">No activity yet. Complete a survey and your points will show up here.</p>
      ) : (
        <ul className="flex flex-col rounded-card border border-line bg-white">
          {items.map((a, i) => {
            const s = STYLE[a.kind];
            return (
              <li key={a.id} className={`flex items-center gap-3 px-4 py-3.5 ${i < items.length - 1 ? "border-b border-line" : ""}`}>
                <div className="flex flex-1 flex-col gap-0.5">
                  <span className="text-sm font-semibold">{a.label}</span>
                  <span className="text-xs text-subtle">{when(a.when)}</span>
                </div>
                <span className="text-xs font-semibold text-ink">{s.label}</span>
                <span className={`text-sm font-extrabold ${s.amount}`}>
                  {a.points >= 0 ? "+" : "−"}{fmtPts(Math.abs(a.points))}
                </span>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
