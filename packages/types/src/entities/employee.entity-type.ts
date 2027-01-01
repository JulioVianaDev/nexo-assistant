export const EMPLOYEE_KINDS = ["EMPLOYEE", "ANALYST"] as const;
export type EmployeeKind = (typeof EMPLOYEE_KINDS)[number];

/** Service desk view of a user inside the tenant. */
export interface IEmployeeEntity {
    id: string;
    userId: string;
    name: string;
    email: string;
    department: string;
    kind: EmployeeKind;
    /** Support team of an analyst ("Suporte N2"); null for employees. */
    supportTeam: string | null;
    /** Operating system of the corporate computer. */
    deviceOs: string | null;
    createdAt: Date | string;
}
