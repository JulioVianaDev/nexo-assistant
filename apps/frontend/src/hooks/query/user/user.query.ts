import { useQuery } from "@tanstack/react-query";
import type { GetUserByIdResponse } from "@global-types/responses/user.response";
import { getUserById } from "@/hooks/action/user/user";
import { useUserStore } from "@/zustand/user.store";
import { queryKeys } from "../query-keys";
import type { QueryResult } from "../query-result.types";

export const useGetUserById = (
    userId: string | undefined,
): QueryResult<GetUserByIdResponse> => {
    const setUser = useUserStore((state) => state.setUser);

    return useQuery<GetUserByIdResponse>({
        queryKey: queryKeys.user.detail(userId ?? ""),
        queryFn: async () => {
            if (!userId) return null;
            const user = await getUserById(userId);
            setUser(user);
            return user;
        },
        enabled: !!userId,
        refetchOnWindowFocus: false,
        staleTime: 60_000,
    });
};

export function ensureUserByIdQueryConfig(userId: string) {
    return {
        queryKey: queryKeys.user.detail(userId),
        queryFn: () => getUserById(userId),
        staleTime: 60_000,
    };
}
