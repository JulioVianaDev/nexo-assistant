import type { AssistProvider } from "@global-types/entities/assist-settings.entity-type";

/** Brand names, the same in every language. */
export const PROVIDER_LABELS: Record<AssistProvider, string> = {
    OPENAI: "OpenAI",
    ANTHROPIC: "Anthropic",
};
