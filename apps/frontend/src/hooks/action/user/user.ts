import { API_ROUTES } from "@/api";
import api from "@/axios/axios.v1";
import type { GetUserByIdResponse } from "@global-types/responses/user.response";

export const getUserById = async (
    userId: string,
): Promise<GetUserByIdResponse> => {
    return api.get<GetUserByIdResponse>(API_ROUTES.USERS.GET_BY_ID(userId));
};
