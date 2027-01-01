import { API_ROUTES } from "@/api";
import api from "@/axios/axios.v1";
import { AGENT_TURN_TIMEOUT_MS } from "@/axios/timeouts";
import type {
    IPostAssistAgentTestBodyRequest,
    IPutAssistAgentBodyRequest,
    IPutAssistProviderKeyBodyRequest,
} from "@global-types/body-requests/assist-settings.body-request";
import type {
    AssistProvider,
    IAssistAgentEntity,
    IAssistProviderStatus,
} from "@global-types/entities/assist-settings.entity-type";
import type {
    IGetAssistProviderModelsResponse,
    IGetAssistSettingsResponse,
    IPostAssistAgentTestResponse,
} from "@global-types/responses/assist-settings.response";

export const getAssistSettingsAction =
    async (): Promise<IGetAssistSettingsResponse> => {
        return api.get<IGetAssistSettingsResponse>(
            API_ROUTES.ASSIST_SETTINGS.GET,
        );
    };

export const createAssistAgentAction = async (
    data: IPutAssistAgentBodyRequest,
): Promise<IAssistAgentEntity> => {
    return api.post<IAssistAgentEntity>(
        API_ROUTES.ASSIST_SETTINGS.CREATE_AGENT,
        data,
    );
};

export const updateAssistAgentAction = async (
    id: string,
    data: IPutAssistAgentBodyRequest,
): Promise<IAssistAgentEntity> => {
    return api.put<IAssistAgentEntity>(
        API_ROUTES.ASSIST_SETTINGS.AGENT(id),
        data,
    );
};

export const activateAssistAgentAction = async (
    id: string,
): Promise<IAssistAgentEntity> => {
    return api.post<IAssistAgentEntity>(
        API_ROUTES.ASSIST_SETTINGS.ACTIVATE_AGENT(id),
    );
};

export const deleteAssistAgentAction = async (
    id: string,
): Promise<{ success: boolean }> => {
    return api.delete<{ success: boolean }>(
        API_ROUTES.ASSIST_SETTINGS.AGENT(id),
    );
};

export const testAssistAgentAction = async (
    id: string,
    data: IPostAssistAgentTestBodyRequest,
): Promise<IPostAssistAgentTestResponse> => {
    return api.post<IPostAssistAgentTestResponse>(
        API_ROUTES.ASSIST_SETTINGS.TEST_AGENT(id),
        data,
        { timeout: AGENT_TURN_TIMEOUT_MS },
    );
};

export const getAssistProviderModelsAction = async (
    provider: AssistProvider,
): Promise<IGetAssistProviderModelsResponse> => {
    return api.get<IGetAssistProviderModelsResponse>(
        API_ROUTES.ASSIST_SETTINGS.MODELS(provider),
    );
};

export const saveAssistProviderKeyAction = async (
    provider: AssistProvider,
    data: IPutAssistProviderKeyBodyRequest,
): Promise<IAssistProviderStatus> => {
    return api.put<IAssistProviderStatus>(
        API_ROUTES.ASSIST_SETTINGS.KEY(provider),
        data,
    );
};

export const deleteAssistProviderKeyAction = async (
    provider: AssistProvider,
): Promise<IAssistProviderStatus> => {
    return api.delete<IAssistProviderStatus>(
        API_ROUTES.ASSIST_SETTINGS.KEY(provider),
    );
};
