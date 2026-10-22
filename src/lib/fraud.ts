// Email checks. IP / VPN / country checks live in security.ts. Bot checks (Turnstile) come with Cloudflare.
import disposableDomains from "disposable-email-domains";

let disposable: Set<string> | null = null;

/** True for throwaway inboxes (mailinator, 10minutemail, …) – about 120,000 known domains. */
export function isDisposableEmail(email: string) {
  disposable ??= new Set(disposableDomains as string[]);
  const domain = email.trim().toLowerCase().split("@")[1] ?? "";
  // Also catch subdomains like x.mailinator.com
  const parts = domain.split(".");
  for (let i = 0; i < parts.length - 1; i++) if (disposable.has(parts.slice(i).join("."))) return true;
  return false;
}

// Gmail ignores dots and +tags, so normalise to stop duplicate accounts.
export function normalizeEmail(email: string) {
  const [local, domain] = email.trim().toLowerCase().split("@");
  if (!domain) return email.trim().toLowerCase();
  if (domain === "gmail.com" || domain === "googlemail.com") {
    return `${local.split("+")[0].replace(/\./g, "")}@gmail.com`;
  }
  return `${local.split("+")[0]}@${domain}`;
}
