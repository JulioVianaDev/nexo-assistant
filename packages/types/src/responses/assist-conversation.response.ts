import type { Paginate } from "../helpers/paginate";
import type {
    IAssistConversationEntity,
    IAssistConversationListItem,
    IAssistDraftView,
    IAssistMessageEntity,
} from "../entities/assist-conversation.entity-type";
import type { AssistConsoleFilter } from "../params/assist-console.params";
import type { ITicketView } from "../entities/ticket.entity-type";
import type { IEmployeeEntity } from "../entities/employee.entity-type";

export interface IGetAssistConversationResponse {
    conversation: IAssistConversationEntity;
    messages: IAssistMessageEntity[];
    drafts: IAssistDraftView[];
    sessionLimit: number;
}

export interface IGetAssistConsoleConversationResponse
    extends IGetAssistConversationResponse {
    requester: IEmployeeEntity;
}

export interface IGetAllAssistConsoleConversationsResponse
    extends Paginate<IAssistConversationListItem> {
    counts: Record<AssistConsoleFilter, number>;
}

export type IGetAssistConsoleTicketsResponse = ITicketView[];
export type IGetMyEmployeeResponse = IEmployeeEntity;
