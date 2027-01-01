import {
  ConflictException,
  Inject,
  Injectable,
} from '@nestjs/common';
import type {
  IAssistConversationEntity,
  IAssistDraftEntity,
  IAssistDraftPayload,
  IAssistDraftView,
} from '@global-types/entities/assist-conversation.entity-type';
import type { IEmployeeEntity } from '@global-types/entities/employee.entity-type';
import {
  ITicketView,
  TICKET_PRIORITY_LABELS,
  TICKET_SLA_LABELS,
} from '@global-types/entities/ticket.entity-type';
import { REPOSITORY_TOKENS_TENANT } from 'src/infra/postgres-databases/tenant/repository-tokens';
import { IAssistConversationContractRepository } from 'src/infra/postgres-databases/tenant/repositories/assist-conversation/assist-conversation.contract.repository';
import {
  resolveDueAt,
  resolvePriority,
} from 'src/modules/ticket/domain/ticket-sla';
import { TicketClientService } from 'src/modules/ticket/services/ticket-client.service';
import { PutAssistDraftDto } from '../dto/assist.dto';

@Injectable()
export class AssistDraftService {
  constructor(
    @Inject(REPOSITORY_TOKENS_TENANT.ASSIST_CONVERSATION_REPOSITORY)
    private readonly conversationRepository: IAssistConversationContractRepository,
    private readonly ticketClient: TicketClientService,
  ) {}

  toView(draft: IAssistDraftEntity): IAssistDraftView {
    const dueAt =
      draft.kind === 'CREATE' && draft.status === 'PENDING'
        ? resolveDueAt(
            draft.payload.priority,
            new Date(),
          ).toISOString()
        : null;
    return { ...draft, dueAt };
  }

  /** Employee edits: facts change, so the priority is recalculated. */
  async edit(
    draft: IAssistDraftEntity,
    changes: PutAssistDraftDto,
  ): Promise<void> {
    const payload: IAssistDraftPayload = { ...draft.payload };
    if (draft.kind === 'CREATE') {
      payload.title = changes.title?.trim() || payload.title;
      payload.description =
        changes.description?.trim() || payload.description;
      payload.category = changes.category ?? payload.category;
      payload.affected = changes.affected ?? payload.affected;
      payload.priority = resolvePriority(payload);
    } else {
      payload.updateText =
        changes.updateText?.trim() || payload.updateText;
    }
    const saved =
      await this.conversationRepository.updateDraftPayload(
        draft.id,
        payload,
      );
    if (!saved) throw this.alreadyHandled();
  }

  async cancel(draft: IAssistDraftEntity): Promise<void> {
    const cancelled = await this.conversationRepository.moveDraft(
      draft.id,
      'PENDING',
      'CANCELLED',
    );
    if (!cancelled) throw this.alreadyHandled();
  }

  /**
   * Writes the confirmed draft in the ticket service. The draft id is the
   * idempotency key: if the answer is lost and the employee confirms again,
   * the same ticket comes back.
   */
  async execute(
    draft: IAssistDraftEntity,
    employee: IEmployeeEntity,
  ): Promise<ITicketView> {
    const claimed = await this.conversationRepository.moveDraft(
      draft.id,
      'PENDING',
      'EXECUTING',
    );
    if (!claimed) throw this.alreadyHandled();
    try {
      const ticket = await this.write(draft, employee);
      await this.conversationRepository.moveDraft(
        draft.id,
        'EXECUTING',
        'CONFIRMED',
        ticket.number,
      );
      return ticket;
    } catch (error) {
      await this.conversationRepository.moveDraft(
        draft.id,
        'EXECUTING',
        'PENDING',
      );
      throw error;
    }
  }

  successMessage(
    draft: IAssistDraftEntity,
    ticket: ITicketView,
  ): string {
    switch (draft.kind) {
      case 'CREATE':
        return `Pronto: abri o ${ticket.number} com prioridade ${TICKET_PRIORITY_LABELS[ticket.priority].toLowerCase()}. A resposta chega em até ${TICKET_SLA_LABELS[ticket.priority]}.`;
      case 'UPDATE':
        return `Pronto: incluí a informação no ${ticket.number}.`;
      case 'REOPEN':
        return `Pronto: reabri o ${ticket.number} com a nova informação.`;
    }
  }

  async pendingOf(
    conversation: IAssistConversationEntity,
  ): Promise<IAssistDraftEntity | null> {
    const drafts = await this.conversationRepository.getDrafts(
      conversation.id,
    );
    return drafts.find(({ status }) => status === 'PENDING') ?? null;
  }

  private write(
    draft: IAssistDraftEntity,
    employee: IEmployeeEntity,
  ): Promise<ITicketView> {
    const requester = {
      userId: employee.userId,
      name: employee.name,
    };
    const { payload } = draft;
    if (draft.kind === 'CREATE') {
      return this.ticketClient.open(
        requester,
        {
          type: payload.type,
          title: payload.title,
          description: payload.description,
          category: payload.category,
          priority: payload.priority,
          affected: payload.affected,
        },
        draft.id,
      );
    }
    const number = draft.ticketNumber ?? '';
    const text = payload.updateText ?? '';
    return draft.kind === 'UPDATE'
      ? this.ticketClient.addInformation(
          requester,
          number,
          text,
          draft.id,
        )
      : this.ticketClient.reopen(requester, number, text, draft.id);
  }

  private alreadyHandled(): ConflictException {
    return new ConflictException(
      'Este rascunho já foi confirmado, cancelado ou substituído.',
    );
  }
}
