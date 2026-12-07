"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { IconGrid, IconList, IconUser, IconWallet } from "./Icons";

const items = [
  { href: "/earn", label: "Earn", Icon: IconList },
  { href: "/offers", label: "Offers", Icon: IconGrid },
  { href: "/cashout", label: "Cash out", Icon: IconWallet },
  { href: "/profile", label: "Profile", Icon: IconUser },
];

export function BottomNav() {
  const path = usePathname();
  return (
    <nav
      aria-label="App"
      className="sticky bottom-0 mx-auto grid w-full max-w-[480px] grid-cols-4 border-t border-line bg-white sm:rounded-t-2xl sm:border-x px-3 pb-[max(14px,env(safe-area-inset-bottom))] pt-2"
    >
      {items.map(({ href, label, Icon }) => {
        const active = path.startsWith(href);
        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? "page" : undefined}
            className={`relative flex min-h-12 flex-col items-center justify-center gap-1 p-1.5 text-xs transition-colors ${active ? "font-bold text-brand-strong" : "font-semibold text-muted hover:text-ink"}`}
          >
            <Icon />
            {label}
          </Link>
        );
      })}
    </nav>
  );
}
