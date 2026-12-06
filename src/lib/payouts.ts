// Payout methods and the interface every payout rail implements.
// Mock implementation only – a real crypto payout rail comes in Phase 7.

// For now DaxLab pays in USDT only, on one of three networks.
export type PayoutMethodId = "usdt_sol" | "usdt_bep20" | "usdt_trc20";

export type PayoutMethod = {
  id: PayoutMethodId;
  name: string;
  network: string;
  minUsd: number;
  fieldLabel: string;
  fieldHint: string;
};

/** Smallest cash-out, in USD. */
export const MIN_PAYOUT_USD = 10;

export const PAYOUT_METHODS: PayoutMethod[] = [
  { id: "usdt_sol", name: "USDT · Solana", network: "Solana", minUsd: MIN_PAYOUT_USD, fieldLabel: "USDT wallet address (Solana)", fieldHint: "e.g. 7Xf…9kQ" },
  { id: "usdt_bep20", name: "USDT · BEP-20", network: "BNB Smart Chain (BEP-20)", minUsd: MIN_PAYOUT_USD, fieldLabel: "USDT wallet address (BEP-20)", fieldHint: "0x…" },
  { id: "usdt_trc20", name: "USDT · TRC-20", network: "Tron (TRC-20)", minUsd: MIN_PAYOUT_USD, fieldLabel: "USDT wallet address (TRC-20)", fieldHint: "T…" },
];

// Names for methods used by older (test) cash-outs.
const LEGACY_NAMES: Record<string, string> = { paypal: "PayPal", gift: "Gift card", usdt: "USDT · TRC-20", momo: "Mobile money" };
export function methodName(id: string) {
  return PAYOUT_METHODS.find((m) => m.id === id)?.name ?? LEGACY_NAMES[id] ?? id;
}

/** Checks the wallet address format for the chosen network. Returns the cleaned address, or null. */
export function cleanAddress(method: PayoutMethodId, raw: string) {
  const a = raw.trim();
  if (method === "usdt_sol") return /^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(a) ? a : null; // base58
  if (method === "usdt_bep20") return /^0x[0-9a-fA-F]{40}$/.test(a) ? a.toLowerCase() : null;
  if (method === "usdt_trc20") return /^T[1-9A-HJ-NP-Za-km-z]{33}$/.test(a) ? a : null;
  return null;
}

export const POINTS_PER_USD = 100;

/** Bonus paid to the referrer when a referred friend's first cash-out is paid. */
export const REFERRAL_BONUS_PTS = 250; // $2.50

/** Weekly streak: a survey on 7 days in a row pays this, then the streak starts over. */
export const STREAK_DAYS = 7;
export const STREAK_BONUS_PTS = 10; // $0.10

/** Cash-outs: reviewed within this many hours; the first one can take up to FIRST. */
export const REVIEW_HOURS = 12;
export const FIRST_REVIEW_HOURS = 24;

// Cash-out limit per trust level (USD). Everyone starts at bronze; you raise it per user in /admin.
export const TRUST_LIMITS = { bronze: 25, silver: 50, gold: 100 } as const;

export type PayoutRequest = { userId: string; method: PayoutMethodId; destination: string; amountPts: number };
export type PayoutResult = { status: "sent" | "failed"; externalRef?: string };

export interface PayoutRail {
  send(req: PayoutRequest): Promise<PayoutResult>;
}

export const mockPayoutRail: PayoutRail = {
  async send() {
    return { status: "sent", externalRef: `mock_${Date.now()}` };
  },
};
