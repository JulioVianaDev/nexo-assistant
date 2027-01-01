import { API_ROUTES } from "@/api";
import api from "@/axios/axios.v1";
import type { IPostAssistMessageBodyRequest } from "@global-types/body-requests/assist-conversation.body-request";
import type { IGetAllAssistConsoleConversationsParams } from "@global-types/params/assist-console.params";
import type {
    IGetAllAssistConsoleConversationsResponse,
    IGetAssistConsoleConversationResponse,
    IGetAssistConsoleTicketsResponse,
} from "@global-types/responses/assist-conversation.response";

export const getAssistConsoleConversationsAction = async (
    params: IGetAllAssistConsoleConversationsParams,
): Promise<IGetAllAssistConsoleConversationsResponse> => {
    return api.get<IGetAllAssistConsoleConversationsResponse>(
        API_ROUTES.ASSIST_CONSOLE.GET_ALL,
        { params },
    );
};

export const getAssistConsoleConversationAction = async (
    id: string,
): Promise<IGetAssistConsoleConversationResponse> => {
    return api.get<IGetAssistConsoleConversationResponse>(
        API_ROUTES.ASSIST_CONSOLE.GET_BY_ID(id),
    );
};

export const getAssistConsoleTicketsAction = async (
    id: string,
): Promise<IGetAssistConsoleTicketsResponse> => {
    return api.get<IGetAssistConsoleTicketsResponse>(
        API_ROUTES.ASSIST_CONSOLE.GET_TICKETS(id),
    );
};

export const readAssistConversationAction = async (
    id: string,
): Promise<{ success: boolean }> => {
    return api.post<{ success: boolean }>(
        API_ROUTES.ASSIST_CONSOLE.READ(id),
    );
};

export const takeOverAssistConversationAction = async (
    id: string,
): Promise<IGetAssistConsoleConversationResponse> => {
    return api.post<IGetAssistConsoleConversationResponse>(
        API_ROUTES.ASSIST_CONSOLE.TAKE_OVER(id),
    );
};

export const releaseAssistConversationAction = async (
    id: string,
): Promise<IGetAssistConsoleConversationResponse> => {
    return api.post<IGetAssistConsoleConversationResponse>(
        API_ROUTES.ASSIST_CONSOLE.RELEASE(id),
    );
};

export const closeAssistConversationAction = async (
    id: string,
): Promise<IGetAssistConsoleConversationResponse> => {
    return api.post<IGetAssistConsoleConversationResponse>(
        API_ROUTES.ASSIST_CONSOLE.CLOSE(id),
    );
};

export const postAssistConsoleMessageAction = async (
    id: string,
    body: IPostAssistMessageBodyRequest,
): Promise<IGetAssistConsoleConversationResponse> => {
    return api.post<IGetAssistConsoleConversationResponse>(
        API_ROUTES.ASSIST_CONSOLE.POST_MESSAGE(id),
        body,
    );
};
