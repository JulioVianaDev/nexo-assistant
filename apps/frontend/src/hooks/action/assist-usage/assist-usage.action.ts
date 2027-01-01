import { API_ROUTES } from "@/api";
import api from "@/axios/axios.v1";
import type { IGetAssistUsageParams } from "@global-types/params/assist-usage.params";
import type { IGetAssistUsageResponse } from "@global-types/responses/assist-usage.response";

export const getAssistUsageAction = async (
    params: IGetAssistUsageParams,
): Promise<IGetAssistUsageResponse> => {
    return api.get<IGetAssistUsageResponse>(API_ROUTES.ASSIST_USAGE.GET, {
        params,
    });
};
