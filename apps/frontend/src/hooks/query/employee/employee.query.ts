import { useQuery } from "@tanstack/react-query";
import { getMyEmployeeAction } from "@/hooks/action/employee/employee.action";
import type { IGetMyEmployeeResponse } from "@global-types/responses/assist-conversation.response";
import { queryKeys } from "../query-keys";
import type { QueryResult } from "../query-result.types";

export function ensureMyEmployeeQueryConfig() {
    return {
        queryKey: queryKeys.employee.me(),
        queryFn: () => getMyEmployeeAction(),
        staleTime: Infinity,
    };
}

export const useMyEmployeeQuery =
    (): QueryResult<IGetMyEmployeeResponse> => {
        return useQuery<IGetMyEmployeeResponse>({
            ...ensureMyEmployeeQueryConfig(),
            refetchOnMount: false,
            refetchInterval: false,
            refetchOnWindowFocus: false,
        });
    };
