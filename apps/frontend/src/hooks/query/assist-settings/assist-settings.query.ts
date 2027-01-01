import {
    useMutation,
    useQuery,
    useQueryClient,
} from "@tanstack/react-query";
import { toast } from "sonner";
import { useTranslation } from "@/contexts/TranslationsContext";
import {
    activateAssistAgentAction,
    createAssistAgentAction,
    deleteAssistAgentAction,
    deleteAssistProviderKeyAction,
    getAssistProviderModelsAction,
    getAssistSettingsAction,
    saveAssistProviderKeyAction,
    testAssistAgentAction,
    updateAssistAgentAction,
} from "@/hooks/action/assist-settings/assist-settings.action";
import { extractAxiosErrorMessage } from "@/lib/extract-axios-error-message";
import type { IPutAssistAgentBodyRequest } from "@global-types/body-requests/assist-settings.body-request";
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
import { queryKeys } from "../query-keys";
import type { MutationResult, QueryResult } from "../query-result.types";

export const useAssistSettingsQuery =
    (): QueryResult<IGetAssistSettingsResponse> => {
        return useQuery<IGetAssistSettingsResponse>({
            queryKey: queryKeys.assistSettings.detail(),
            queryFn: getAssistSettingsAction,
            refetchOnWindowFocus: false,
        });
    };

/** Asks the provider itself, so it runs only when there is a key. */
export const useAssistProviderModelsQuery = (
    provider: AssistProvider,
    enabled: boolean,
): QueryResult<IGetAssistProviderModelsResponse> => {
    return useQuery<IGetAssistProviderModelsResponse>({
        queryKey: queryKeys.assistSettings.models(provider),
        queryFn: () => getAssistProviderModelsAction(provider),
        enabled,
        retry: false,
        staleTime: 5 * 60 * 1000,
        refetchOnWindowFocus: false,
    });
};

function useSettingsMutation<TData, TVariables>(
    mutationFn: (variables: TVariables) => Promise<TData>,
    successMessage?: string,
): MutationResult<TData, TVariables> {
    const queryClient = useQueryClient();
    const { t } = useTranslation();
    return useMutation<TData, Error, TVariables>({
        mutationFn,
        onSuccess: () => {
            if (successMessage) toast.success(t(successMessage));
            // Models too: another key may see other models.
            return queryClient.invalidateQueries({
                queryKey: queryKeys.assistSettings.all(),
            });
        },
        onError: (error) => {
            toast.error(
                extractAxiosErrorMessage(
                    error,
                    t("assist.errors.tryAgain"),
                ),
            );
        },
    });
}

export const useSaveAssistAgentMutation = () =>
    useSettingsMutation<
        IAssistAgentEntity,
        { id?: string; data: IPutAssistAgentBodyRequest }
    >(
        ({ id, data }) =>
            id
                ? updateAssistAgentAction(id, data)
                : createAssistAgentAction(data),
        "assistSettings.saved",
    );

export const useActivateAssistAgentMutation = () =>
    useSettingsMutation<IAssistAgentEntity, string>(
        activateAssistAgentAction,
        "assistSettings.activated",
    );

export const useDeleteAssistAgentMutation = () =>
    useSettingsMutation<{ success: boolean }, string>(
        deleteAssistAgentAction,
        "assistSettings.deleted",
    );

export const useSaveAssistProviderKeyMutation = () =>
    useSettingsMutation<
        IAssistProviderStatus,
        { provider: AssistProvider; apiKey: string }
    >(
        ({ provider, apiKey }) =>
            saveAssistProviderKeyAction(provider, { apiKey }),
        "assistSettings.keySaved",
    );

export const useDeleteAssistProviderKeyMutation = () =>
    useSettingsMutation<IAssistProviderStatus, AssistProvider>(
        deleteAssistProviderKeyAction,
        "assistSettings.keyRemoved",
    );

/** Changes nothing on the server, so nothing is refetched. */
export const useTestAssistProviderMutation = (): MutationResult<
    IGetAssistProviderModelsResponse,
    AssistProvider
> => {
    const { t } = useTranslation();
    return useMutation<
        IGetAssistProviderModelsResponse,
        Error,
        AssistProvider
    >({
        mutationFn: getAssistProviderModelsAction,
        onSuccess: ({ models }) => {
            toast.success(
                t("assistSettings.keyWorks", {
                    count: String(models.length),
                }),
            );
        },
        onError: (error) => {
            toast.error(
                extractAxiosErrorMessage(
                    error,
                    t("assist.errors.tryAgain"),
                ),
            );
        },
    });
};

export const useTestAssistAgentMutation = (): MutationResult<
    IPostAssistAgentTestResponse,
    { id: string; content: string }
> => {
    const { t } = useTranslation();
    return useMutation<
        IPostAssistAgentTestResponse,
        Error,
        { id: string; content: string }
    >({
        mutationFn: ({ id, content }) =>
            testAssistAgentAction(id, { content }),
        onError: (error) => {
            toast.error(
                extractAxiosErrorMessage(
                    error,
                    t("assist.errors.tryAgain"),
                ),
            );
        },
    });
};
