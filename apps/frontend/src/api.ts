export const API_ROUTES = {
    AUTH: {
        LOGIN: "/auth/login",
        PASSWORD: "/auth/password",
    },
    USERS: {
        GET_BY_ID: (id: string) => `/users/${id}`,
    },
    EMPLOYEE: {
        GET_ME: "/employees/me",
    },
    ACCOUNT: {
        GET_ALL: "/accounts",
        POST: "/accounts",
        PASSWORD: (id: string) => `/accounts/${id}/password`,
        ACTIVATE: (id: string) => `/accounts/${id}/activate`,
        DEACTIVATE: (id: string) => `/accounts/${id}/deactivate`,
    },
    ASSIST_CONVERSATION: {
        GET_CURRENT: "/assist-conversations/current",
        POST: "/assist-conversations",
        POST_MESSAGE: (id: string) =>
            `/assist-conversations/${id}/messages`,
        PUT_DRAFT: (id: string, draftId: string) =>
            `/assist-conversations/${id}/drafts/${draftId}`,
        CONFIRM_DRAFT: (id: string, draftId: string) =>
            `/assist-conversations/${id}/drafts/${draftId}/confirm`,
        CANCEL_DRAFT: (id: string, draftId: string) =>
            `/assist-conversations/${id}/drafts/${draftId}/cancel`,
    },
    ASSIST_CONSOLE: {
        GET_ALL: "/assist-console/conversations",
        GET_BY_ID: (id: string) =>
            `/assist-console/conversations/${id}`,
        GET_TICKETS: (id: string) =>
            `/assist-console/conversations/${id}/tickets`,
        READ: (id: string) =>
            `/assist-console/conversations/${id}/read`,
        TAKE_OVER: (id: string) =>
            `/assist-console/conversations/${id}/take-over`,
        RELEASE: (id: string) =>
            `/assist-console/conversations/${id}/release`,
        CLOSE: (id: string) =>
            `/assist-console/conversations/${id}/close`,
        POST_MESSAGE: (id: string) =>
            `/assist-console/conversations/${id}/messages`,
    },
    ASSIST_USAGE: {
        GET: "/assist-usage",
    },
    ASSIST_SETTINGS: {
        GET: "/assist-settings",
        CREATE_AGENT: "/assist-settings/agents",
        AGENT: (id: string) => `/assist-settings/agents/${id}`,
        ACTIVATE_AGENT: (id: string) =>
            `/assist-settings/agents/${id}/activate`,
        TEST_AGENT: (id: string) => `/assist-settings/agents/${id}/test`,
        MODELS: (provider: string) =>
            `/assist-settings/providers/${provider}/models`,
        KEY: (provider: string) =>
            `/assist-settings/providers/${provider}/key`,
    },
};
