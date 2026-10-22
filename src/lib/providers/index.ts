import { mockProvider } from "./mock";
import type { SurveyProvider } from "./types";

// Register real providers here later (Phase 7), e.g. cpx: cpxProvider.
export const providers: Record<string, SurveyProvider> = {
  mock: mockProvider,
};
