import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { getAssistUsageAction } from "@/hooks/action/assist-usage/assist-usage.action";
import type { IGetAssistUsageParams } from "@global-types/params/assist-usage.params";
import type { IGetAssistUsageResponse } from "@global-types/responses/assist-usage.response";
import { queryKeys } from "../query-keys";
import type { QueryResult } from "../query-result.types";

export const useAssistUsageQuery = (
    params: IGetAssistUsageParams,
): QueryResult<IGetAssistUsageResponse> => {
    return useQuery<IGetAssistUsageResponse>({
        queryKey: queryKeys.assistUsage.detail(params),
        queryFn: () => getAssistUsageAction(params),
        placeholderData: keepPreviousData,
    });
};
