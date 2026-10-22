import { createHmac, timingSafeEqual } from "crypto";
import type { PostbackEvent, Survey, SurveyProvider } from "./types";

const SECRET = process.env.MOCK_POSTBACK_SECRET ?? "dev-secret-change-me";

const SURVEYS: Survey[] = [
  { id: "48213", provider: "mock", minutes: 8, points: 650, kind: "quick" },
  { id: "48377", provider: "mock", minutes: 3, points: 240, kind: "quick" },
  { id: "49102", provider: "mock", minutes: 15, points: 1200, kind: "high" },
  { id: "49250", provider: "mock", minutes: 5, points: 380, kind: "quick" },
  { id: "49618", provider: "mock", minutes: 20, points: 1750, kind: "high" },
  { id: "50034", provider: "mock", minutes: 6, points: 420, kind: "quick" },
];

export function signMock(body: string) {
  return createHmac("sha256", SECRET).update(body).digest("hex");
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
    if (!signature) return false;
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
