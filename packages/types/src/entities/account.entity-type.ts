import type { EmployeeKind } from "./employee.entity-type";
import type { RoleType } from "./user.entity-type";

/** Login account plus its employee data, as the administrator sees it. */
export interface IAccountEntity {
    id: string;
    name: string;
    email: string;
    role: RoleType;
    isActive: boolean;
    /** Null for administrators: they are not Nexo employees. */
    kind: EmployeeKind | null;
    department: string | null;
    supportTeam: string | null;
    deviceOs: string | null;
    createdAt: Date | string;
}
