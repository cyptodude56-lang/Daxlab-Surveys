"use client";

import { useState } from "react";

export function CopyLink({ url }: { url: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <div className="flex gap-2">
      <input readOnly value={url} aria-label="Your referral link" onFocus={(e) => e.currentTarget.select()}
        className="h-12 min-w-0 flex-1 rounded-xl border-[1.5px] border-line bg-white px-3.5 text-sm" />
      <button type="button"
        onClick={async () => { await navigator.clipboard.writeText(url); setCopied(true); setTimeout(() => setCopied(false), 2000); }}
        className="h-12 flex-none rounded-xl bg-cta px-4 text-sm font-extrabold text-on-cta transition-colors hover:bg-cta-hover">
        {copied ? "Copied" : "Copy"}
      </button>
    </div>
  );
}
