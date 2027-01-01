import { Inject, Injectable, Logger } from '@nestjs/common';
import type {
  AssistTransferReason,
  IAssistConversationEntity,
} from '@global-types/entities/assist-conversation.entity-type';
import { REPOSITORY_TOKENS_TENANT } from 'src/infra/postgres-databases/tenant/repository-tokens';
import { IAssistConversationContractRepository } from 'src/infra/postgres-databases/tenant/repositories/assist-conversation/assist-conversation.contract.repository';
import { addBusinessHours } from 'src/modules/ticket/domain/ticket-sla';
import { TicketClientService } from 'src/modules/ticket/services/ticket-client.service';

export const CONTACT_BUSINESS_HOURS = 2;
const CRITICAL_CONTACT_MS = 60 * 60 * 1000;
export const TRANSFER_TEAM = 'Suporte N2';

@Injectable()
export class AssistTransferService {
  private readonly logger = new Logger(AssistTransferService.name);

  constructor(
    @Inject(REPOSITORY_TOKENS_TENANT.ASSIST_CONVERSATION_REPOSITORY)
    private readonly conversationRepository: IAssistConversationContractRepository,
    private readonly ticketClient: TicketClientService,
  ) {}

  /**
   * Hands the conversation to the analysts and pauses the agent. Returns the
   * notice for the employee, or null if it already left the agent.
   */
  async transfer(
    conversation: IAssistConversationEntity,
    reason: AssistTransferReason,
    summary: string,
    ticketNumber: string | null,
    confidence: number | null,
  ): Promise<string | null> {
    const now = new Date();
    const critical = reason === 'CASO_CRITICO';
    const contactDueAt = critical
      ? new Date(now.getTime() + CRITICAL_CONTACT_MS)
      : addBusinessHours(now, CONTACT_BUSINESS_HOURS);

    const moved = await this.conversationRepository.updateIf(
      conversation.id,
      { mode: 'AGENT', status: 'OPEN' },
      {
        mode: 'WAITING_ANALYST',
        transferReason: reason,
        transferSummary: summary,
        transferredAt: now,
        contactDueAt,
        ticketNumber,
        lastConfidence: confidence,
        resolvedByAgent: false,
        analystUnread: 1,
      },
    );
    if (!moved) return null;

    if (ticketNumber) {
      await this.transferTicket(
        conversation,
        ticketNumber,
        summary,
        now,
      );
    }
    return critical
      ? `Encaminhei para o ${TRANSFER_TEAM} como caso crítico. Um analista vai falar com você em até 1 hora.`
      : `Encaminhei para o ${TRANSFER_TEAM}. Um analista vai falar com você em até ${CONTACT_BUSINESS_HOURS} h úteis.`;
  }

  /**
   * The person must reach an analyst even with the ticket system down, so a
   * failure here is logged and never blocks the conversation transfer.
   */
  private async transferTicket(
    conversation: IAssistConversationEntity,
    ticketNumber: string,
    summary: string,
    at: Date,
  ): Promise<void> {
    try {
      const ticket = await this.ticketClient.getByNumber(
        conversation.requesterId,
        ticketNumber,
      );
      if (ticket.status === 'RESOLVIDO') return;
      await this.ticketClient.transfer(
        conversation.requesterId,
        ticketNumber,
        summary,
        `transfer:${conversation.id}:${at.getTime()}`,
      );
    } catch (error) {
      this.logger.error(
        `Ticket ${ticketNumber} not marked as transferred: ${error instanceof Error ? error.message : String(error)}`,
      );
    }
  }
}
