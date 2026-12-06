import { createHmac, timingSafeEqual } from "crypto";
import type { PostbackEvent, Survey, SurveyProvider } from "./types";

/**
 * The mock provider is a dev/testing tool, never a production provider.
 * It is enabled in development, and in production only when ENABLE_MOCK=1.
 */
export function mockEnabled() {
  return process.env.NODE_ENV !== "production" || process.env.ENABLE_MOCK === "1";
}

/**
 * The secret that signs mock postbacks.
 * In production there is NO fallback: if MOCK_POSTBACK_SECRET is not set,
 * this returns null and every mock postback is rejected. The old fallback
 * value was printed in this public repo, so anyone could forge a postback
 * signed with it and credit themselves real points.
 * In development only, a throwaway fallback keeps local testing friction-free.
 */
export function mockSecret(): string | null {
  const fromEnv = process.env.MOCK_POSTBACK_SECRET?.trim();
  if (fromEnv) return fromEnv;
  return process.env.NODE_ENV === "production" ? null : "dev-secret-change-me";
}

const SURVEYS: Survey[] = [
  { id: "48213", provider: "mock", minutes: 8, points: 650, kind: "quick" },
  { id: "48377", provider: "mock", minutes: 3, points: 240, kind: "quick" },
  { id: "49102", provider: "mock", minutes: 15, points: 1200, kind: "high" },
  { id: "49250", provider: "mock", minutes: 5, points: 380, kind: "quick" },
  { id: "49618", provider: "mock", minutes: 20, points: 1750, kind: "high" },
  { id: "50034", provider: "mock", minutes: 6, points: 420, kind: "quick" },
];

export function signMock(body: string) {
  const secret = mockSecret();
  if (!secret) throw new Error("MOCK_POSTBACK_SECRET is not set, so mock postbacks cannot be signed.");
  return createHmac("sha256", secret).update(body).digest("hex");
}

export const mockProvider: SurveyProvider = {
  name: "mock",
  async listSurveys() {
    return SURVEYS;
  },
  buildEntryUrl(_user, survey) {
    return `/survey/${survey.id}`;
  },
  verifyPostback(rawBody, signature) {
    if (!signature || !mockSecret()) return false;
    const expected = Buffer.from(signMock(rawBody));
    const given = Buffer.from(signature);
    return expected.length === given.length && timingSafeEqual(expected, given);
  },
  parsePostback(rawBody): PostbackEvent {
    const b = JSON.parse(rawBody);
    return {
      txId: String(b.txId),
      userId: String(b.userId),
      surveyId: String(b.surveyId),
      payoutUsd: Number(b.payoutUsd),
      status: b.status === "reversal" ? "reversal" : "complete",
    };
  },
};

export function getSurvey(id: string) {
  return SURVEYS.find((s) => s.id === id);
}
