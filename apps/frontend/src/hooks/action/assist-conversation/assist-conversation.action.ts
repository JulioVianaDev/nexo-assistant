import { API_ROUTES } from "@/api";
import api from "@/axios/axios.v1";
import { AGENT_TURN_TIMEOUT_MS } from "@/axios/timeouts";
import type {
    IPostAssistMessageBodyRequest,
    IPutAssistDraftBodyRequest,
} from "@global-types/body-requests/assist-conversation.body-request";
import type { IGetAssistConversationResponse } from "@global-types/responses/assist-conversation.response";

export const getCurrentAssistConversationAction =
    async (): Promise<IGetAssistConversationResponse> => {
        return api.get<IGetAssistConversationResponse>(
            API_ROUTES.ASSIST_CONVERSATION.GET_CURRENT,
        );
    };

export const startAssistConversationAction =
    async (): Promise<IGetAssistConversationResponse> => {
        return api.post<IGetAssistConversationResponse>(
            API_ROUTES.ASSIST_CONVERSATION.POST,
        );
    };

export const postAssistMessageAction = async (
    conversationId: string,
    body: IPostAssistMessageBodyRequest,
): Promise<IGetAssistConversationResponse> => {
    return api.post<IGetAssistConversationResponse>(
        API_ROUTES.ASSIST_CONVERSATION.POST_MESSAGE(conversationId),
        body,
        { timeout: AGENT_TURN_TIMEOUT_MS },
    );
};

export const putAssistDraftAction = async (
    conversationId: string,
    draftId: string,
    body: IPutAssistDraftBodyRequest,
): Promise<IGetAssistConversationResponse> => {
    return api.put<IGetAssistConversationResponse>(
        API_ROUTES.ASSIST_CONVERSATION.PUT_DRAFT(
            conversationId,
            draftId,
        ),
        body,
    );
};

export const confirmAssistDraftAction = async (
    conversationId: string,
    draftId: string,
): Promise<IGetAssistConversationResponse> => {
    return api.post<IGetAssistConversationResponse>(
        API_ROUTES.ASSIST_CONVERSATION.CONFIRM_DRAFT(
            conversationId,
            draftId,
        ),
        undefined,
        { timeout: AGENT_TURN_TIMEOUT_MS },
    );
};

export const cancelAssistDraftAction = async (
    conversationId: string,
    draftId: string,
): Promise<IGetAssistConversationResponse> => {
    return api.post<IGetAssistConversationResponse>(
        API_ROUTES.ASSIST_CONVERSATION.CANCEL_DRAFT(
            conversationId,
            draftId,
        ),
    );
};
