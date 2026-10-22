import { LoadingHold } from "@/components/NavProgress";

// Shown instantly while an Earn / Cash out / Profile page loads its data.
export default function Loading() {
  return (
    <div role="status" aria-live="polite" className="flex min-h-[60dvh] flex-col items-center justify-center gap-3">
      <LoadingHold />
      <span className="h-9 w-9 motion-safe:animate-spin rounded-full border-[3px] border-track border-t-brand" />
      <span className="text-sm font-semibold text-muted">Loading…</span>
    </div>
  );
}
