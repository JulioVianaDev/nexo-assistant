import {
    keepPreviousData,
    useMutation,
    useQuery,
    useQueryClient,
} from "@tanstack/react-query";
import { useSocketV1 } from "@/api/socket";
import { toast } from "sonner";
import { useTranslation } from "@/contexts/TranslationsContext";
import {
    closeAssistConversationAction,
    getAssistConsoleConversationAction,
    getAssistConsoleConversationsAction,
    getAssistConsoleTicketsAction,
    postAssistConsoleMessageAction,
    readAssistConversationAction,
    releaseAssistConversationAction,
    takeOverAssistConversationAction,
} from "@/hooks/action/assist-console/assist-console.action";
import { extractAxiosErrorMessage } from "@/lib/extract-axios-error-message";
import type { IGetAllAssistConsoleConversationsParams } from "@global-types/params/assist-console.params";
import type {
    IGetAllAssistConsoleConversationsResponse,
    IGetAssistConsoleConversationResponse,
    IGetAssistConsoleTicketsResponse,
} from "@global-types/responses/assist-conversation.response";
import {
    ASSIST_SOCKET_EVENTS,
    type IAssistConversationUpdatedSocketPayload,
} from "@global-types/socket/assist.socket";
import { queryKeys } from "../query-keys";
import type { MutationResult, QueryResult } from "../query-result.types";

export const useAssistConsoleConversationsQuery = (
    params: IGetAllAssistConsoleConversationsParams,
): QueryResult<IGetAllAssistConsoleConversationsResponse> => {
    return useQuery<IGetAllAssistConsoleConversationsResponse>({
        queryKey: queryKeys.assistConsole.list(params),
        queryFn: () => getAssistConsoleConversationsAction(params),
        placeholderData: keepPreviousData,
        refetchInterval: false,
        refetchOnWindowFocus: false,
    });
};

export const useAssistConsoleConversationQuery = (
    id: string,
): QueryResult<IGetAssistConsoleConversationResponse> => {
    return useQuery<IGetAssistConsoleConversationResponse>({
        queryKey: queryKeys.assistConsole.detail(id),
        queryFn: () => getAssistConsoleConversationAction(id),
        refetchInterval: false,
        refetchOnWindowFocus: false,
    });
};

export const useAssistConsoleTicketsQuery = (
    id: string,
): QueryResult<IGetAssistConsoleTicketsResponse> => {
    return useQuery<IGetAssistConsoleTicketsResponse>({
        queryKey: queryKeys.assistConsole.tickets(id),
        queryFn: () => getAssistConsoleTicketsAction(id),
        refetchInterval: false,
        refetchOnWindowFocus: false,
    });
};

function useConsoleMutation<TVariables extends { id: string }>(
    mutationFn: (
        variables: TVariables,
    ) => Promise<IGetAssistConsoleConversationResponse>,
): MutationResult<IGetAssistConsoleConversationResponse, TVariables> {
    const queryClient = useQueryClient();
    const { t } = useTranslation();

    return useMutation<
        IGetAssistConsoleConversationResponse,
        Error,
        TVariables
    >({
        mutationFn,
        onSuccess: (data, { id }) => {
            queryClient.setQueryData(
                queryKeys.assistConsole.detail(id),
                data,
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
        // On failure too: another analyst may have been faster.
        onSettled: () =>
            queryClient.invalidateQueries({
                queryKey: queryKeys.assistConsole.all(),
            }),
    });
}

export const useTakeOverAssistConversationMutation = () =>
    useConsoleMutation<{ id: string }>(({ id }) =>
        takeOverAssistConversationAction(id),
    );

export const useReleaseAssistConversationMutation = () =>
    useConsoleMutation<{ id: string }>(({ id }) =>
        releaseAssistConversationAction(id),
    );

export const useCloseAssistConversationMutation = () =>
    useConsoleMutation<{ id: string }>(({ id }) =>
        closeAssistConversationAction(id),
    );

export const useSendAssistConsoleMessageMutation = () =>
    useConsoleMutation<{ id: string; content: string }>(
        ({ id, content }) =>
            postAssistConsoleMessageAction(id, { content }),
    );

export const useReadAssistConversationMutation = (): MutationResult<
    { success: boolean },
    string
> => {
    const queryClient = useQueryClient();
    return useMutation<{ success: boolean }, Error, string>({
        mutationFn: (id) => readAssistConversationAction(id),
        onSuccess: () => {
            queryClient.invalidateQueries({
                queryKey: queryKeys.assistConsole.lists(),
            });
        },
    });
};

/** Refreshes the list and only the conversation that changed. */
export function useAssistConsoleSync(): void {
    const queryClient = useQueryClient();

    useSocketV1(
        ASSIST_SOCKET_EVENTS.CONVERSATION_UPDATED,
        ({ conversationId }: IAssistConversationUpdatedSocketPayload) => {
            for (const queryKey of [
                queryKeys.assistConsole.lists(),
                queryKeys.assistConsole.detail(conversationId),
                queryKeys.assistConsole.tickets(conversationId),
            ]) {
                void queryClient.invalidateQueries({ queryKey });
            }
        },
        [queryClient],
    );
    useSocketV1(
        "authenticated",
        () => {
            void queryClient.invalidateQueries({
                queryKey: queryKeys.assistConsole.all(),
            });
        },
        [queryClient],
    );
}
