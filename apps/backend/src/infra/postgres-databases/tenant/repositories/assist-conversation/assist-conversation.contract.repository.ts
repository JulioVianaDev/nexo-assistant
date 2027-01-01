import type {
  AssistDraftKind,
  AssistDraftStatus,
  IAssistConversationEntity,
  IAssistDraftEntity,
  IAssistDraftPayload,
  IAssistMessageEntity,
} from '@global-types/entities/assist-conversation.entity-type';
import type { IGetAllAssistConsoleConversationsParams } from '@global-types/params/assist-console.params';
import type { IGetAllAssistConsoleConversationsResponse } from '@global-types/responses/assist-conversation.response';

export type AssistConversationChanges = Partial<
  Omit<IAssistConversationEntity, 'id' | 'requesterId' | 'createdAt'>
>;

/** State a conversation must be in for a change to be applied. */
export type AssistConversationGuard = Partial<
  Pick<IAssistConversationEntity, 'mode' | 'status' | 'analystId'>
>;

export type NewAssistMessage = Pick<
  IAssistMessageEntity,
  'conversationId' | 'role' | 'authorName' | 'content'
> &
  Partial<
    Pick<IAssistMessageEntity, 'authorTeam' | 'blocks' | 'decision'>
  >;

export interface NewAssistDraft {
  conversationId: string;
  kind: AssistDraftKind;
  ticketNumber: string | null;
  payload: IAssistDraftPayload;
}

export abstract class IAssistConversationContractRepository {
  abstract getLatestByRequester(
    requesterId: string,
  ): Promise<IAssistConversationEntity | null>;

  abstract getById(
    id: string,
  ): Promise<IAssistConversationEntity | null>;

  /** Open conversations this analyst is attending. */
  abstract getAttendedBy(
    analystId: string,
  ): Promise<IAssistConversationEntity[]>;

  /** Returns the already open conversation when there is one. */
  abstract open(
    requesterId: string,
  ): Promise<IAssistConversationEntity>;

  abstract getAllForConsole(
    params: IGetAllAssistConsoleConversationsParams,
    analystId: string,
  ): Promise<IGetAllAssistConsoleConversationsResponse>;

  abstract update(
    id: string,
    changes: AssistConversationChanges,
  ): Promise<void>;

  /** Atomic change: false when the conversation left the expected state. */
  abstract updateIf(
    id: string,
    guard: AssistConversationGuard,
    changes: AssistConversationChanges,
  ): Promise<boolean>;

  /** Takes the turn lock; a lock older than `staleMs` is considered lost. */
  abstract acquireTurn(id: string, staleMs: number): Promise<boolean>;

  abstract releaseTurn(id: string): Promise<void>;

  abstract getMessages(
    conversationId: string,
  ): Promise<IAssistMessageEntity[]>;

  abstract addMessage(
    data: NewAssistMessage,
  ): Promise<IAssistMessageEntity>;

  abstract getDrafts(
    conversationId: string,
  ): Promise<IAssistDraftEntity[]>;

  abstract getDraftById(
    conversationId: string,
    draftId: string,
  ): Promise<IAssistDraftEntity | null>;

  /** Creates a pending draft and supersedes the previous pending one. */
  abstract createDraft(
    data: NewAssistDraft,
  ): Promise<IAssistDraftEntity>;

  abstract updateDraftPayload(
    draftId: string,
    payload: IAssistDraftPayload,
  ): Promise<boolean>;

  /** Atomic transition, so a double click never executes twice. */
  abstract moveDraft(
    draftId: string,
    from: AssistDraftStatus,
    to: AssistDraftStatus,
    ticketNumber?: string,
  ): Promise<boolean>;
}
