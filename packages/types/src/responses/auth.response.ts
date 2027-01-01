import { RoleType } from "../entities/user.entity-type";

export interface IAuthLoginResponse {
    token: string;
    role: RoleType;
    id: string;
    email: string;
    tenantId?: string | null;
}
