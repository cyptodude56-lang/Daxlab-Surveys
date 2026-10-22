import Link from "next/link";

export function LogoMark({ size = 36 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 36 36" aria-hidden="true">
      <rect width="36" height="36" rx="10" style={{ fill: "var(--color-brand)" }} />
      <path d="M11 10h7a8 8 0 0 1 0 16h-7z" fill="none" style={{ stroke: "var(--color-on-brand)" }} strokeWidth="3" strokeLinejoin="round" />
      <circle cx="25.5" cy="10.5" r="3" fill="#FFFFFF" />
    </svg>
  );
}

export function Logo({ href = "/" }: { href?: string }) {
  return (
    <Link href={href} className="flex items-center gap-2.5 text-ink no-underline">
      <LogoMark />
      <span className="text-[19px] font-extrabold tracking-tight">
        DaxLab <span className="text-brand-strong">Surveys</span>
      </span>
    </Link>
  );
}
