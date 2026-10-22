// Every survey provider (mock, CPX Research, BitLabs, ...) implements this.
// Swapping mock -> real is then a config change, not a rewrite.

export type Survey = {
  id: string;
  provider: string;
  minutes: number;
  points: number; // points the USER receives (your cut already removed)
  kind: "quick" | "high";
};

export type SurveyUser = {
  id: string;
  country: string;
  ip?: string;
  userAgent?: string;
};

export type PostbackEvent = {
  txId: string; // unique per completion – used to ignore duplicates
  userId: string;
  surveyId: string;
  payoutUsd: number; // what the provider pays YOU
  status: "complete" | "reversal";
};

export interface SurveyProvider {
  name: string;
  listSurveys(user: SurveyUser): Promise<Survey[]>;
  buildEntryUrl(user: SurveyUser, survey: Survey): string;
  verifyPostback(rawBody: string, signature: string | null): boolean;
  parsePostback(rawBody: string): PostbackEvent;
}
