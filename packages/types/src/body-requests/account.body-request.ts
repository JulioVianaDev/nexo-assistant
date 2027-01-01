import type { IEmployeeEntity } from "../entities/employee.entity-type";

export const ACCOUNT_LIMITS = {
    text: { max: 80 },
    email: { max: 160 },
    /** bcrypt ignores everything after 72 bytes. */
    password: { min: 8, max: 72 },
} as const;

export interface IPostAccountBodyRequest
    extends Pick<
        IEmployeeEntity,
        | "name"
        | "email"
        | "department"
        | "kind"
        | "supportTeam"
        | "deviceOs"
    > {
    password: string;
}

export interface IPutAccountPasswordBodyRequest {
    password: string;
}
