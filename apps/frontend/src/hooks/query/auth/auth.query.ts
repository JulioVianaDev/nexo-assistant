import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import {
    changePasswordAction,
    loginAction,
} from "@/hooks/action/auth/auth.action";
import { useUserStore } from "@/zustand/user.store";
import type {
    ILoginBodyRequest,
    IPutPasswordBodyRequest,
} from "@global-types/body-requests/auth.body-request";
import { getHomePath } from "@/lib/home-path";
import { IAuthLoginResponse } from "@global-types/responses/auth.response";
import type { MutationResult } from "../query-result.types";

function getRedirectPath(): string {
    const home = getHomePath(useUserStore.getState().userAuth?.role);
    if (typeof window === "undefined") return home;
    const params = new URLSearchParams(window.location.search);
    return params.get("redirect") || home;
}

function applyAuthPayload(data: IAuthLoginResponse) {
    return {
        id: data.id,
        token: data.token,
        role: data.role,
        email: data.email,
    };
}

export function useLoginMutation(): MutationResult<
    IAuthLoginResponse,
    ILoginBodyRequest
> {
    const navigate = useNavigate();
    const queryClient = useQueryClient();
    const setUserAuth = useUserStore((s) => s.setUserAuth);

    return useMutation<IAuthLoginResponse, Error, ILoginBodyRequest>({
        mutationFn: (payload) => loginAction(payload),
        onSuccess: async (data: IAuthLoginResponse) => {
            // Never show cached data of whoever used this browser before.
            queryClient.clear();
            setUserAuth(applyAuthPayload(data));
            navigate({ to: getRedirectPath() });
        },
    });
}

/** Keeps this session with the new token; the other ones end. */
export function useChangePasswordMutation(): MutationResult<
    IAuthLoginResponse,
    IPutPasswordBodyRequest
> {
    const setUserAuth = useUserStore((s) => s.setUserAuth);
    return useMutation<IAuthLoginResponse, Error, IPutPasswordBodyRequest>({
        mutationFn: changePasswordAction,
        onSuccess: (data) => setUserAuth(applyAuthPayload(data)),
    });
}
