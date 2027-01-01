export const ASSIST_CONSOLE_FILTERS = [
    "TODAS",
    "PARA_VOCE",
    "COM_O_AGENT",
    "MINHAS",
    "ENCERRADAS",
] as const;
export type AssistConsoleFilter =
    (typeof ASSIST_CONSOLE_FILTERS)[number];

export interface IGetAllAssistConsoleConversationsParams {
    page?: number;
    pageSize?: number;
    filter?: AssistConsoleFilter;
    search?: string;
}
