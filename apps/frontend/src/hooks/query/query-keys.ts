import { API_ROUTES } from "@/api";
import type { IGetAllAssistConsoleConversationsParams } from "@global-types/params/assist-console.params";
import type { IGetAssistUsageParams } from "@global-types/params/assist-usage.params";

export const queryKeys = {
    user: {
        detail: (id: string) => [API_ROUTES.USERS.GET_BY_ID(id)] as const,
    },

    employee: {
        me: () => [API_ROUTES.EMPLOYEE.GET_ME] as const,
    },

    account: {
        all: () => [API_ROUTES.ACCOUNT.GET_ALL] as const,
    },
    assistConversation: {
        current: () =>
            [API_ROUTES.ASSIST_CONVERSATION.GET_CURRENT] as const,
    },

    assistConsole: {
        all: () => [API_ROUTES.ASSIST_CONSOLE.GET_ALL] as const,
        list: (p: IGetAllAssistConsoleConversationsParams) =>
            [API_ROUTES.ASSIST_CONSOLE.GET_ALL, "list", p] as const,
        lists: () =>
            [API_ROUTES.ASSIST_CONSOLE.GET_ALL, "list"] as const,
        detail: (id: string) =>
            [API_ROUTES.ASSIST_CONSOLE.GET_ALL, "detail", id] as const,
        tickets: (id: string) =>
            [API_ROUTES.ASSIST_CONSOLE.GET_ALL, "tickets", id] as const,
    },
    assistUsage: {
        detail: (p: IGetAssistUsageParams) =>
            [API_ROUTES.ASSIST_USAGE.GET, p] as const,
    },
    assistSettings: {
        all: () => [API_ROUTES.ASSIST_SETTINGS.GET] as const,
        detail: () => [API_ROUTES.ASSIST_SETTINGS.GET, "detail"] as const,
        models: (provider: string) =>
            [API_ROUTES.ASSIST_SETTINGS.GET, "models", provider] as const,
    },
} as const;
