import type { IAccountEntity } from "../entities/account.entity-type";

export interface IGetAllAccountsResponse {
    accounts: IAccountEntity[];
}
