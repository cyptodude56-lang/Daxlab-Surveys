// Fraud checks interface. Mock always passes.
// Phase 7: replace with IPQualityScore (VPN/proxy), Fingerprint (device) and Turnstile (bots).

export type IpCheck = { country: string; isVpn: boolean; isProxy: boolean; fraudScore: number };

export interface FraudChecker {
  checkIp(ip: string): Promise<IpCheck>;
  verifyTurnstile(token: string | null): Promise<boolean>;
}

export const mockFraud: FraudChecker = {
  async checkIp() {
    return { country: "US", isVpn: false, isProxy: false, fraudScore: 0 };
  },
  async verifyTurnstile() {
    return true;
  },
};

// Gmail ignores dots and +tags, so normalise to stop duplicate accounts.
export function normalizeEmail(email: string) {
  const [local, domain] = email.trim().toLowerCase().split("@");
  if (!domain) return email.trim().toLowerCase();
  if (domain === "gmail.com" || domain === "googlemail.com") {
    return `${local.split("+")[0].replace(/\./g, "")}@gmail.com`;
  }
  return `${local.split("+")[0]}@${domain}`;
}
