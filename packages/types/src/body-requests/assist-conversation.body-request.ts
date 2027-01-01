import type {
    TicketAffected,
    TicketCategory,
} from "../entities/ticket.entity-type";

export const ASSIST_MESSAGE_MAX_LENGTH = 2000;

export interface IPostAssistMessageBodyRequest {
    content: string;
}

export interface IPutAssistDraftBodyRequest {
    title?: string;
    description?: string;
    category?: TicketCategory;
    affected?: TicketAffected;
    updateText?: string;
}
