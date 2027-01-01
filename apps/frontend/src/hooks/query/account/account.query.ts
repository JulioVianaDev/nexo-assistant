import {
    useMutation,
    useQuery,
    useQueryClient,
} from "@tanstack/react-query";
import { toast } from "sonner";
import { useTranslation } from "@/contexts/TranslationsContext";
import {
    createAccountAction,
    getAllAccountsAction,
    resetAccountPasswordAction,
    setAccountActiveAction,
} from "@/hooks/action/account/account.action";
import { extractAxiosErrorMessage } from "@/lib/extract-axios-error-message";
import type { IPostAccountBodyRequest } from "@global-types/body-requests/account.body-request";
import type { IAccountEntity } from "@global-types/entities/account.entity-type";
import type { IGetAllAccountsResponse } from "@global-types/responses/account.response";
import { queryKeys } from "../query-keys";
import type { MutationResult, QueryResult } from "../query-result.types";

export const useAccountsQuery =
    (): QueryResult<IGetAllAccountsResponse> => {
        return useQuery<IGetAllAccountsResponse>({
            queryKey: queryKeys.account.all(),
            queryFn: getAllAccountsAction,
            refetchOnWindowFocus: false,
        });
    };

function useAccountMutation<TData, TVariables>(
    mutationFn: (variables: TVariables) => Promise<TData>,
    successMessage: (variables: TVariables) => string,
): MutationResult<TData, TVariables> {
    const queryClient = useQueryClient();
    const { t } = useTranslation();
    return useMutation<TData, Error, TVariables>({
        mutationFn,
        onSuccess: (_data, variables) => {
            toast.success(t(successMessage(variables)));
            return queryClient.invalidateQueries({
                queryKey: queryKeys.account.all(),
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

export const useCreateAccountMutation = () =>
    useAccountMutation<IAccountEntity, IPostAccountBodyRequest>(
        createAccountAction,
        () => "accounts.created",
    );

export const useSetAccountActiveMutation = () =>
    useAccountMutation<
        { success: boolean },
        { id: string; isActive: boolean }
    >(
        ({ id, isActive }) => setAccountActiveAction(id, isActive),
        ({ isActive }) =>
            isActive ? "accounts.activated" : "accounts.deactivated",
    );

export const useResetAccountPasswordMutation = () =>
    useAccountMutation<
        { success: boolean },
        { id: string; password: string }
    >(
        ({ id, password }) => resetAccountPasswordAction(id, { password }),
        () => "accounts.passwordReset",
    );
