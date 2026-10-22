import { BottomNav } from "@/components/BottomNav";
import { requireUser } from "@/lib/session";

// Logged-in area: visitors without a session go to /login, new Google users to /welcome.
// Phones get a single column; Earn uses the extra width on desktop (grid + sidebar).
export default async function AppLayout({ children }: { children: React.ReactNode }) {
  await requireUser();
  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-[1180px] flex-col bg-page">
      <div className="flex-1">{children}</div>
      <BottomNav />
    </div>
  );
}
