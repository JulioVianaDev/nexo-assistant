export const ASSIST_PROVIDERS = ["OPENAI", "ANTHROPIC"] as const;
export type AssistProvider = (typeof ASSIST_PROVIDERS)[number];

/** DEFAULT sends nothing: right for models without a reasoning setting. */
export const ASSIST_EFFORTS = ["DEFAULT", "LOW", "MEDIUM", "HIGH"] as const;
export type AssistEffort = (typeof ASSIST_EFFORTS)[number];

/** Limits accepted by the panel and by the API. */
export const ASSIST_AGENT_LIMITS = {
    /** The turn lock expires after 120 s, so a call must end well before. */
    timeoutSeconds: { min: 10, max: 90 },
    /** Percent. */
    minConfidence: { min: 0, max: 100 },
    sessionMessageLimit: { min: 1, max: 500 },
    extraInstructions: { max: 4000 },
} as const;

/** One saved agent. Only the active one answers employees. */
export interface IAssistAgentEntity {
    id: string;
    name: string;
    provider: AssistProvider;
    model: string;
    effort: AssistEffort;
    timeoutSeconds: number;
    /** Below this percent the case goes to an analyst. */
    minConfidence: number;
    sessionMessageLimit: number;
    /** Added after the fixed instructions; never replaces the rules. */
    extraInstructions: string;
    isActive: boolean;
    createdAt: Date | string;
    updatedAt: Date | string;
}

/** The key is encrypted at rest and never leaves the backend. */
export interface IAssistProviderKeyEntity {
    provider: AssistProvider;
    encryptedKey: string;
    keyHint: string;
    updatedAt: Date | string;
}

export interface IAssistProviderStatus {
    provider: AssistProvider;
    /** Where the key in use comes from; null when there is none. */
    keySource: "PANEL" | "ENV" | null;
    /** Last characters of a key saved in the panel. */
    keyHint: string | null;
}
