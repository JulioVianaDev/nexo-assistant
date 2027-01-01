/** Only identifiers travel by socket; data is always read through the API. */
export const ASSIST_SOCKET_EVENTS = {
    STEP: "assist:step",
    CONVERSATION_UPDATED: "assist:conversation-updated",
} as const;

export interface IAssistStepSocketPayload {
    conversationId: string;
    label: string;
}

export interface IAssistConversationUpdatedSocketPayload {
    conversationId: string;
}
