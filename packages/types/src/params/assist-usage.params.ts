export const ASSIST_USAGE_PERIODS = [1, 7, 30, 90] as const;
/** Days counted back from today, today included. */
export type AssistUsagePeriod = (typeof ASSIST_USAGE_PERIODS)[number];

export interface IGetAssistUsageParams {
    days: AssistUsagePeriod;
}
