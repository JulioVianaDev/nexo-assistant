import { RoleType } from "../entities/user.entity-type";

export interface CreateUserBodyRequest {
    name: string;
    email: string;
    password: string;
    role?: RoleType;
    language?: "pt-BR" | "en-US";
}
