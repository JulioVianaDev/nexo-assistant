import { API_ROUTES } from "@/api";
import api from "@/axios/axios.v1";
import { IAuthLoginResponse } from "@global-types/responses/auth.response";
import type {
    ILoginBodyRequest,
    IPutPasswordBodyRequest,
} from "@global-types/body-requests/auth.body-request";

export const loginAction = async (
    payload: ILoginBodyRequest,
): Promise<IAuthLoginResponse> => {
    const data = await api.post<IAuthLoginResponse>(
        API_ROUTES.AUTH.LOGIN,
        payload,
    );
    return data;
};

export const changePasswordAction = async (
    payload: IPutPasswordBodyRequest,
): Promise<IAuthLoginResponse> => {
    return api.put<IAuthLoginResponse>(API_ROUTES.AUTH.PASSWORD, payload);
};
