export const TICKET_TYPES = ["INC", "REQ"] as const;
export type TicketType = (typeof TICKET_TYPES)[number];

export const TICKET_CATEGORIES = [
    "ACESSO",
    "REDE_VPN",
    "HARDWARE",
    "SOFTWARE",
    "EMAIL",
    "OUTROS",
] as const;
export type TicketCategory = (typeof TICKET_CATEGORIES)[number];

export const TICKET_PRIORITIES = [
    "CRITICA",
    "ALTA",
    "MEDIA",
    "BAIXA",
] as const;
export type TicketPriority = (typeof TICKET_PRIORITIES)[number];

export const TICKET_STATUSES = [
    "ABERTO",
    "AGUARDANDO_ANALISTA",
    "EM_ANDAMENTO",
    "APROVADO",
    "RESOLVIDO",
] as const;
export type TicketStatus = (typeof TICKET_STATUSES)[number];

export const TICKET_AFFECTED = [
    "SOMENTE_EU",
    "EQUIPE",
    "EMPRESA",
    "NAO_SEI",
] as const;
export type TicketAffected = (typeof TICKET_AFFECTED)[number];

/** How much the problem gets in the way of the work (Anexo A). */
export const TICKET_IMPACTS = [
    "PARADO",
    "ATRAPALHA",
    "SEM_IMPACTO",
] as const;
export type TicketImpact = (typeof TICKET_IMPACTS)[number];

export const TICKET_CATEGORY_LABELS: Record<TicketCategory, string> = {
    ACESSO: "Acesso",
    REDE_VPN: "Rede e VPN",
    HARDWARE: "Hardware",
    SOFTWARE: "Software",
    EMAIL: "E-mail",
    OUTROS: "Outros",
};

export const TICKET_PRIORITY_LABELS: Record<TicketPriority, string> = {
    CRITICA: "Crítica",
    ALTA: "Alta",
    MEDIA: "Média",
    BAIXA: "Baixa",
};

export const TICKET_SLA_LABELS: Record<TicketPriority, string> = {
    CRITICA: "1 hora",
    ALTA: "4 horas úteis",
    MEDIA: "3 dias úteis",
    BAIXA: "5 dias úteis",
};

export const TICKET_STATUS_LABELS: Record<TicketStatus, string> = {
    ABERTO: "Aberto",
    AGUARDANDO_ANALISTA: "Aguardando analista",
    EM_ANDAMENTO: "Em andamento",
    APROVADO: "Aprovado",
    RESOLVIDO: "Resolvido",
};

export const TICKET_AFFECTED_LABELS: Record<TicketAffected, string> = {
    SOMENTE_EU: "Somente você",
    EQUIPE: "Sua equipe",
    EMPRESA: "Toda a empresa",
    NAO_SEI: "Não informado",
};

export type TicketEventKind =
    | "CREATED"
    | "UPDATED"
    | "REOPENED"
    | "TRANSFERRED"
    | "TAKEN_OVER"
    | "RESOLVED";

export interface ITicketEventEntity {
    id: string;
    ticketId: string;
    kind: TicketEventKind;
    description: string;
    authorName: string;
    createdAt: Date | string;
}

export interface ITicketEntity {
    id: string;
    number: string;
    requesterId: string;
    type: TicketType;
    title: string;
    description: string;
    category: TicketCategory;
    priority: TicketPriority;
    affected: TicketAffected;
    status: TicketStatus;
    createdAt: Date | string;
    updatedAt: Date | string;
    /** Last time the support team answered: the SLA clock restarts here. */
    lastSupportUpdateAt: Date | string | null;
    resolvedAt: Date | string | null;
}

/** Ticket as the ticket service exposes it: SLA already evaluated. */
export interface ITicketView extends ITicketEntity {
    dueAt: string | null;
    overdue: boolean;
    canReopen: boolean;
    lastEvent: ITicketEventEntity | null;
}
