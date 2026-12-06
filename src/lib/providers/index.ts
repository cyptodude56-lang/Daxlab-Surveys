import { mockEnabled, mockProvider } from "./mock";
import type { SurveyProvider } from "./types";

// Register real providers here later (Phase 7), e.g. cpx: cpxProvider.
// The mock provider is registered only when mockEnabled() says so: in
// production without ENABLE_MOCK=1, /api/postback/mock answers 404
// ("unknown provider"), so the fake provider can never credit real points.
export const providers: Record<string, SurveyProvider> = {
  ...(mockEnabled() ? { mock: mockProvider } : {}),
};
