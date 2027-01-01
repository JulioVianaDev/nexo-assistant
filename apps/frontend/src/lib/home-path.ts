import type { RoleType } from "@global-types/entities/user.entity-type";

/** First screen after login; `_assist` sends analysts to the console. */
export function getHomePath(role?: RoleType) {
    return role === "ADMIN" ? "/admin/agents" : "/atendimento";
}
