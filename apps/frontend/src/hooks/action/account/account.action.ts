import { API_ROUTES } from "@/api";
import api from "@/axios/axios.v1";
import type {
    IPostAccountBodyRequest,
    IPutAccountPasswordBodyRequest,
} from "@global-types/body-requests/account.body-request";
import type { IAccountEntity } from "@global-types/entities/account.entity-type";
import type { IGetAllAccountsResponse } from "@global-types/responses/account.response";

export const getAllAccountsAction =
    async (): Promise<IGetAllAccountsResponse> => {
        return api.get<IGetAllAccountsResponse>(API_ROUTES.ACCOUNT.GET_ALL);
    };

export const createAccountAction = async (
    data: IPostAccountBodyRequest,
): Promise<IAccountEntity> => {
    return api.post<IAccountEntity>(API_ROUTES.ACCOUNT.POST, data);
};

export const setAccountActiveAction = async (
    id: string,
    isActive: boolean,
): Promise<{ success: boolean }> => {
    return api.post<{ success: boolean }>(
        isActive
            ? API_ROUTES.ACCOUNT.ACTIVATE(id)
            : API_ROUTES.ACCOUNT.DEACTIVATE(id),
    );
};

export const resetAccountPasswordAction = async (
    id: string,
    data: IPutAccountPasswordBodyRequest,
): Promise<{ success: boolean }> => {
    return api.put<{ success: boolean }>(
        API_ROUTES.ACCOUNT.PASSWORD(id),
        data,
    );
};
