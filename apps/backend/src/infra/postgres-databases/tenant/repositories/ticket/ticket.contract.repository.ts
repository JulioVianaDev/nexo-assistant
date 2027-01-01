import type {
  ITicketEntity,
  ITicketEventEntity,
  TicketAffected,
  TicketCategory,
  TicketEventKind,
  TicketPriority,
  TicketStatus,
  TicketType,
} from '@global-types/entities/ticket.entity-type';

export interface TicketWithLastEvent {
  ticket: ITicketEntity;
  lastEvent: ITicketEventEntity | null;
}

export interface CreateTicketData {
  requesterId: string;
  type: TicketType;
  title: string;
  description: string;
  category: TicketCategory;
  priority: TicketPriority;
  affected: TicketAffected;
}

export interface AppendTicketEventData {
  kind: TicketEventKind;
  description: string;
  authorName: string;
  /** Repeating a key is a no-op, so callers can retry safely. */
  idempotencyKey: string;
  changes?: {
    status?: TicketStatus;
    resolvedAt?: Date | null;
    lastSupportUpdateAt?: Date | null;
  };
}

/** Every read is bound to a requester: there is no "get any ticket". */
export abstract class ITicketContractRepository {
  abstract getAllByRequester(
    requesterId: string,
  ): Promise<TicketWithLastEvent[]>;

  abstract getByNumber(
    requesterId: string,
    number: string,
  ): Promise<TicketWithLastEvent | null>;

  abstract create(
    data: CreateTicketData,
    authorName: string,
    idempotencyKey: string,
  ): Promise<string>;

  abstract appendEvent(
    requesterId: string,
    number: string,
    data: AppendTicketEventData,
  ): Promise<boolean>;
}
