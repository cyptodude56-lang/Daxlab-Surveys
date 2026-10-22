import Link from "next/link";
import { LogoMark } from "@/components/Logo";
import { requireAdmin } from "@/lib/admin";

export const metadata = { title: "Admin – DaxLab Surveys", robots: { index: false } };

const NAV = [
  { href: "/admin", label: "Dashboard" },
  { href: "/admin/withdrawals", label: "Withdrawals" },
  { href: "/admin/users", label: "Users" },
  { href: "/admin/postbacks", label: "Postbacks" },
];

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const admin = await requireAdmin();
  return (
    <div className="min-h-dvh bg-white">
      <header className="border-b border-line">
        <div className="mx-auto flex max-w-[1200px] flex-wrap items-center gap-x-6 gap-y-2 px-4 py-3 sm:px-6">
          <Link href="/admin" className="flex items-center gap-2 font-extrabold">
            <LogoMark size={28} /> DaxLab <span className="text-brand-strong">Admin</span>
          </Link>
          <nav aria-label="Admin" className="flex flex-wrap gap-1 text-sm font-semibold">
            {NAV.map((n) => (
              <Link key={n.href} href={n.href} className="rounded-lg px-3 py-2 hover:bg-track">{n.label}</Link>
            ))}
          </nav>
          <span className="ml-auto text-xs text-subtle">{admin.email} · <Link href="/earn" className="underline">Back to app</Link></span>
        </div>
      </header>
      <main className="mx-auto max-w-[1200px] px-4 py-6 sm:px-6">{children}</main>
    </div>
  );
}
