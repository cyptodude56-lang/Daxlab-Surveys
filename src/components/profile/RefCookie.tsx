"use client";

import { useEffect } from "react";

// Remembers who referred this visitor (from /signup?ref=...) for 30 days.
// The sign-up hook in src/lib/auth.ts reads it when the account is created.
export function RefCookie({ code }: { code?: string }) {
  useEffect(() => {
    if (code && /^[A-Za-z0-9_-]{6,64}$/.test(code)) {
      document.cookie = `dax_ref=${code}; Max-Age=${60 * 60 * 24 * 30}; Path=/; SameSite=Lax`;
    }
  }, [code]);
  return null;
}
