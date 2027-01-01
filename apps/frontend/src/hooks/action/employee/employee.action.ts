import { API_ROUTES } from "@/api";
import api from "@/axios/axios.v1";
import type { IGetMyEmployeeResponse } from "@global-types/responses/assist-conversation.response";

export const getMyEmployeeAction =
    async (): Promise<IGetMyEmployeeResponse> => {
        return api.get<IGetMyEmployeeResponse>(
            API_ROUTES.EMPLOYEE.GET_ME,
        );
    };
