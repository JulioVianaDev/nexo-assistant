import type { AssistAction } from "../entities/assist-conversation.entity-type";

export interface IAssistUsageTotals {
    conversations: number;
    /** Everything the agent answered, draft buttons included. */
    answers: number;
    /** Answers that called the language model. */
    modelAnswers: number;
    toolCalls: number;
    /** Hand-overs to an analyst, those of a confirmed critical ticket included. */
    transfers: number;
    /** The model or the ticket system did not respond. */
    failures: number;
    inputTokens: number;
    cachedInputTokens: number;
    outputTokens: number;
    /** Null while no answer used the model. */
    avgLatencyMs: number | null;
    p95LatencyMs: number | null;
    /** From 0 to 1. */
    avgConfidence: number | null;
}

export interface IGetAssistUsageResponse {
    totals: IAssistUsageTotals;
    /** Tools the model asked for. */
    tools: { name: string; calls: number }[];
    /** What the system executed in the turns. */
    steps: {
        key: string;
        runs: number;
        failures: number;
        avgMs: number;
    }[];
    actions: { action: AssistAction; count: number }[];
    /** Rules that changed, completed or blocked a proposal. */
    rules: { rule: string; count: number }[];
    models: {
        model: string;
        answers: number;
        inputTokens: number;
        outputTokens: number;
        avgLatencyMs: number;
    }[];
    /** One item per day of the period, empty days included. */
    daily: { day: string; answers: number; toolCalls: number }[];
}
