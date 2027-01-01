import type {
    AssistEffort,
    AssistProvider,
} from "../entities/assist-settings.entity-type";

export interface IPutAssistAgentBodyRequest {
    name: string;
    provider: AssistProvider;
    model: string;
    effort: AssistEffort;
    timeoutSeconds: number;
    minConfidence: number;
    sessionMessageLimit: number;
    extraInstructions: string;
}

export interface IPutAssistProviderKeyBodyRequest {
    apiKey: string;
}

export interface IPostAssistAgentTestBodyRequest {
    content: string;
}
