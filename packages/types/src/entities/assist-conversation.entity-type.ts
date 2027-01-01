import type {
    ITicketView,
    TicketAffected,
    TicketCategory,
    TicketImpact,
    TicketPriority,
    TicketType,
} from "./ticket.entity-type";
import type { IEmployeeEntity } from "./employee.entity-type";

/** Who answers the employee now. */
export const ASSIST_CONVERSATION_MODES = [
    "AGENT",
    "WAITING_ANALYST",
    "ANALYST",
] as const;
export type AssistConversationMode =
    (typeof ASSIST_CONVERSATION_MODES)[number];

export type AssistConversationStatus = "OPEN" | "CLOSED";

export type AssistMessageRole =
    | "EMPLOYEE"
    | "AGENT"
    | "ANALYST"
    | "SYSTEM";

export const ASSIST_TRANSFER_REASONS = [
    "PEDIDO_DO_FUNCIONARIO",
    "CASO_CRITICO",
    "CHAMADO_ATRASADO",
    "BAIXA_CONFIANCA",
] as const;
export type AssistTransferReason =
    (typeof ASSIST_TRANSFER_REASONS)[number];

export const ASSIST_ACTIONS = [
    "RESPONDER",
    "PERGUNTAR",
    "LISTAR_CHAMADOS",
    "MOSTRAR_CHAMADO",
    "RASCUNHO_NOVO",
    "RASCUNHO_ATUALIZACAO",
    "RASCUNHO_REABERTURA",
    "CONFIRMAR_RASCUNHO",
    "CANCELAR_RASCUNHO",
    "TRANSFERIR",
    "FORA_DO_ESCOPO",
] as const;
export type AssistAction = (typeof ASSIST_ACTIONS)[number];

export const ASSIST_ACTION_LABELS: Record<AssistAction, string> = {
    RESPONDER: "Respondeu, sem abrir chamado",
    PERGUNTAR: "Pediu mais informação",
    LISTAR_CHAMADOS: "Pediu para escolher um chamado",
    MOSTRAR_CHAMADO: "Mostrou o chamado",
    RASCUNHO_NOVO: "Montou um rascunho de chamado",
    RASCUNHO_ATUALIZACAO: "Montou um rascunho de atualização",
    RASCUNHO_REABERTURA: "Montou um rascunho de reabertura",
    CONFIRMAR_RASCUNHO: "Executou o rascunho confirmado",
    CANCELAR_RASCUNHO: "Cancelou o rascunho",
    TRANSFERIR: "Transferiu para um analista",
    FORA_DO_ESCOPO: "Redirecionou: fora do escopo de TI",
};

/** One thing the agent really did while handling the message. */
export interface IAssistStep {
    key: string;
    label: string;
    status: "DONE" | "FAILED";
    detail: string | null;
    durationMs: number;
}

/** A business rule that changed or blocked what the model proposed. */
export interface IAssistPolicyNote {
    rule: string;
    description: string;
}

/** Marks the decisions the seed invents, which never ran. */
export const SAMPLE_DECISION_DETAIL =
    "Conversa de exemplo criada pela seed";

export interface IAssistDecisionTrace {
    understanding: string;
    /** What the model proposed, before the policy layer. */
    proposedAction: AssistAction | null;
    action: AssistAction;
    confidence: number;
    /** Minimum in force for this decision; absent in fixed-rule ones. */
    minConfidence?: number;
    reason: string;
    steps: IAssistStep[];
    policyNotes: IAssistPolicyNote[];
    sources: { code: string; title: string }[];
    /** Tools the model asked for, in order, repeats included. */
    toolCalls?: string[];
    /** What did not respond, when the turn could not be completed. */
    failure?: "MODEL" | "TICKETS";
    model: string | null;
    latencyMs: number;
    usage: {
        inputTokens: number;
        outputTokens: number;
        cachedInputTokens: number;
    } | null;
}

export type AssistMessageBlock =
    | { type: "TICKET_SELECTOR"; tickets: ITicketView[] }
    | { type: "TICKET_CARD"; ticket: ITicketView }
    | { type: "DRAFT"; draftId: string }
    | { type: "QUESTION"; text: string }
    | { type: "OPTIONS"; options: string[] };

export interface IAssistMessageEntity {
    id: string;
    conversationId: string;
    role: AssistMessageRole;
    authorName: string;
    /** Team of the analyst who wrote it; null for other roles. */
    authorTeam: string | null;
    content: string;
    blocks: AssistMessageBlock[];
    decision: IAssistDecisionTrace | null;
    createdAt: Date | string;
}

export type AssistDraftKind = "CREATE" | "UPDATE" | "REOPEN";
export type AssistDraftStatus =
    | "PENDING"
    | "EXECUTING"
    | "CONFIRMED"
    | "CANCELLED"
    | "SUPERSEDED";

export interface IAssistDraftPayload {
    type: TicketType;
    title: string;
    description: string;
    category: TicketCategory;
    affected: TicketAffected;
    impact: TicketImpact;
    sameDayCommitment: boolean;
    priority: TicketPriority;
    /** Text added to an existing ticket (UPDATE and REOPEN). */
    updateText: string | null;
}

export interface IAssistDraftEntity {
    id: string;
    conversationId: string;
    code: number;
    kind: AssistDraftKind;
    status: AssistDraftStatus;
    ticketNumber: string | null;
    payload: IAssistDraftPayload;
    createdAt: Date | string;
    updatedAt: Date | string;
}

export interface IAssistDraftView extends IAssistDraftEntity {
    /** Answer deadline if the draft were confirmed now. */
    dueAt: string | null;
}

export interface IAssistConversationEntity {
    id: string;
    requesterId: string;
    mode: AssistConversationMode;
    status: AssistConversationStatus;
    analystId: string | null;
    analystName: string | null;
    ticketNumber: string | null;
    transferReason: AssistTransferReason | null;
    transferSummary: string | null;
    transferredAt: Date | string | null;
    contactDueAt: Date | string | null;
    lastConfidence: number | null;
    /** Agent considered the subject solved; cleared by a new message. */
    resolvedByAgent: boolean;
    sessionMessageCount: number;
    sessionStartedAt: Date | string;
    analystUnread: number;
    lastMessageAt: Date | string | null;
    lastMessagePreview: string | null;
    lastMessageRole: AssistMessageRole | null;
    processingSince: Date | string | null;
    createdAt: Date | string;
    updatedAt: Date | string;
}

export interface IAssistConversationListItem
    extends IAssistConversationEntity {
    requester: Pick<
        IEmployeeEntity,
        "userId" | "name" | "email" | "department"
    >;
}
