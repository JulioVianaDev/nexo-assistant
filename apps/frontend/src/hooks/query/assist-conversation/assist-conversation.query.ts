import { useEffect, useState } from "react";
import {
    useMutation,
    useQuery,
    useQueryClient,
} from "@tanstack/react-query";
import { useSocketV1 } from "@/api/socket";
import { toast } from "sonner";
import { useTranslation } from "@/contexts/TranslationsContext";
import {
    cancelAssistDraftAction,
    confirmAssistDraftAction,
    getCurrentAssistConversationAction,
    postAssistMessageAction,
    putAssistDraftAction,
    startAssistConversationAction,
} from "@/hooks/action/assist-conversation/assist-conversation.action";
import { extractAxiosErrorMessage } from "@/lib/extract-axios-error-message";
import type { IPutAssistDraftBodyRequest } from "@global-types/body-requests/assist-conversation.body-request";
import type { IGetAssistConversationResponse } from "@global-types/responses/assist-conversation.response";
import {
    ASSIST_SOCKET_EVENTS,
    type IAssistStepSocketPayload,
} from "@global-types/socket/assist.socket";
import { queryKeys } from "../query-keys";
import type { MutationResult, QueryResult } from "../query-result.types";

export const useCurrentAssistConversationQuery =
    (): QueryResult<IGetAssistConversationResponse> => {
        return useQuery<IGetAssistConversationResponse>({
            queryKey: queryKeys.assistConversation.current(),
            queryFn: () => getCurrentAssistConversationAction(),
            refetchInterval: false,
            refetchOnWindowFocus: false,
        });
    };

/** Every command answers with the whole conversation, already updated. */
function useConversationMutation<TVariables>(
    mutationFn: (
        variables: TVariables,
    ) => Promise<IGetAssistConversationResponse>,
): MutationResult<IGetAssistConversationResponse, TVariables> {
    const queryClient = useQueryClient();
    const { t } = useTranslation();
    const queryKey = queryKeys.assistConversation.current();

    return useMutation<
        IGetAssistConversationResponse,
        Error,
        TVariables
    >({
        mutationFn,
        onSuccess: async (data) => {
            // A refetch started mid-turn would bring back older data.
            await queryClient.cancelQueries({ queryKey });
            queryClient.setQueryData(queryKey, data);
        },
        onError: (error) => {
            queryClient.invalidateQueries({ queryKey });
            toast.error(
                extractAxiosErrorMessage(
                    error,
                    t("assist.errors.tryAgain"),
                ),
            );
        },
    });
}

export const useStartAssistConversationMutation = () =>
    useConversationMutation<void>(() =>
        startAssistConversationAction(),
    );

export const useSendAssistMessageMutation = () =>
    useConversationMutation<{
        conversationId: string;
        content: string;
    }>(({ conversationId, content }) =>
        postAssistMessageAction(conversationId, { content }),
    );

export const useUpdateAssistDraftMutation = () =>
    useConversationMutation<{
        conversationId: string;
        draftId: string;
        payload: IPutAssistDraftBodyRequest;
    }>(({ conversationId, draftId, payload }) =>
        putAssistDraftAction(conversationId, draftId, payload),
    );

export const useConfirmAssistDraftMutation = () =>
    useConversationMutation<{
        conversationId: string;
        draftId: string;
    }>(({ conversationId, draftId }) =>
        confirmAssistDraftAction(conversationId, draftId),
    );

export const useCancelAssistDraftMutation = () =>
    useConversationMutation<{
        conversationId: string;
        draftId: string;
    }>(({ conversationId, draftId }) =>
        cancelAssistDraftAction(conversationId, draftId),
    );

/**
 * Keeps the chat live: refetches on every notice (and after a
 * reconnection, when notices may have been lost) and collects what the
 * agent is doing right now.
 */
export function useAssistConversationSync(
    conversationId: string | undefined,
    isAnswering: boolean,
): { liveSteps: string[] } {
    const queryClient = useQueryClient();
    const [liveSteps, setLiveSteps] = useState<string[]>([]);

    const refresh = () => {
        void queryClient.invalidateQueries({
            queryKey: queryKeys.assistConversation.current(),
        });
    };

    useSocketV1(
        ASSIST_SOCKET_EVENTS.CONVERSATION_UPDATED,
        refresh,
        [queryClient],
    );
    useSocketV1("authenticated", refresh, [queryClient]);
    useSocketV1(
        ASSIST_SOCKET_EVENTS.STEP,
        (payload: IAssistStepSocketPayload) => {
            if (payload.conversationId !== conversationId) return;
            setLiveSteps((steps) =>
                steps.includes(payload.label)
                    ? steps
                    : [...steps, payload.label],
            );
        },
        [conversationId],
    );

    useEffect(() => {
        if (!isAnswering) setLiveSteps([]);
    }, [isAnswering]);

    return { liveSteps };
}
