import {
  BadRequestException,
  ConflictException,
  Inject,
  Injectable,
  Logger,
  NotFoundException,
  ServiceUnavailableException,
} from '@nestjs/common';
import type { IAssistConversationEntity } from '@global-types/entities/assist-conversation.entity-type';
import type { IEmployeeEntity } from '@global-types/entities/employee.entity-type';
import type {
  IGetAllAssistConsoleConversationsResponse,
  IGetAssistConsoleConversationResponse,
  IGetAssistConsoleTicketsResponse,
} from '@global-types/responses/assist-conversation.response';
import { REPOSITORY_TOKENS_TENANT } from 'src/infra/postgres-databases/tenant/repository-tokens';
import { IAssistConversationContractRepository } from 'src/infra/postgres-databases/tenant/repositories/assist-conversation/assist-conversation.contract.repository';
import { EmployeeService } from 'src/modules/employee/services/employee.service';
import { addBusinessHours } from 'src/modules/ticket/domain/ticket-sla';
import { TicketServiceUnavailableError } from 'src/modules/ticket/domain/ticket.errors';
import { TicketClientService } from 'src/modules/ticket/services/ticket-client.service';
import { GetAssistConsoleConversationsDto } from '../dto/assist.dto';
import { AssistConversationService } from './assist-conversation.service';
import { AssistNotifierService } from './assist-notifier.service';
import { CONTACT_BUSINESS_HOURS } from './assist-transfer.service';

/** Analyst side: every operation requires an analyst of this tenant. */
@Injectable()
export class AssistConsoleService {
  private readonly logger = new Logger(AssistConsoleService.name);

  constructor(
    @Inject(REPOSITORY_TOKENS_TENANT.ASSIST_CONVERSATION_REPOSITORY)
    private readonly conversationRepository: IAssistConversationContractRepository,
    private readonly employeeService: EmployeeService,
    private readonly conversationService: AssistConversationService,
    private readonly ticketClient: TicketClientService,
    private readonly notifier: AssistNotifierService,
  ) {}

  async getAll(
    userId: string,
    params: GetAssistConsoleConversationsDto,
  ): Promise<IGetAllAssistConsoleConversationsResponse> {
    await this.employeeService.requireAnalyst(userId);
    return this.conversationRepository.getAllForConsole(
      params,
      userId,
    );
  }

  async getById(
    userId: string,
    conversationId: string,
  ): Promise<IGetAssistConsoleConversationResponse> {
    await this.employeeService.requireAnalyst(userId);
    return this.detail(await this.require(conversationId));
  }

  async markAsRead(
    userId: string,
    conversationId: string,
  ): Promise<{ success: boolean }> {
    await this.employeeService.requireAnalyst(userId);
    const conversation = await this.require(conversationId);
    if (conversation.analystUnread > 0) {
      await this.conversationRepository.update(conversationId, {
        analystUnread: 0,
      });
    }
    return { success: true };
  }

  async getTickets(
    userId: string,
    conversationId: string,
  ): Promise<IGetAssistConsoleTicketsResponse> {
    await this.employeeService.requireAnalyst(userId);
    const conversation = await this.require(conversationId);
    try {
      return await this.ticketClient.getAll(conversation.requesterId);
    } catch (error) {
      if (error instanceof TicketServiceUnavailableError) {
        throw new ServiceUnavailableException(
          'O sistema de chamados não está respondendo. Tente de novo em instantes.',
        );
      }
      throw error;
    }
  }

  async takeOver(
    userId: string,
    conversationId: string,
  ): Promise<IGetAssistConsoleConversationResponse> {
    const analyst = await this.employeeService.requireAnalyst(userId);
    const conversation = await this.require(conversationId);
    const taken =
      conversation.mode !== 'ANALYST' &&
      (await this.conversationRepository.updateIf(
        conversationId,
        { mode: conversation.mode, status: 'OPEN', analystId: null },
        {
          mode: 'ANALYST',
          analystId: analyst.userId,
          analystName: analyst.name,
          analystUnread: 0,
          resolvedByAgent: false,
        },
      ));
    if (!taken) {
      throw new ConflictException(
        'Esta conversa já mudou de situação. Atualize a lista.',
      );
    }
    await this.note(
      conversation,
      `${analyst.name} assumiu · agent pausado`,
    );
    if (conversation.ticketNumber) {
      await this.assignTicket(conversation, analyst);
    }
    return this.publish(conversation);
  }

  async release(
    userId: string,
    conversationId: string,
  ): Promise<IGetAssistConsoleConversationResponse> {
    const analyst = await this.employeeService.requireAnalyst(userId);
    const conversation = await this.require(conversationId);
    await this.change(conversation, analyst, {
      mode: 'AGENT',
      analystId: null,
      analystName: null,
      transferReason: null,
      transferSummary: null,
      transferredAt: null,
      contactDueAt: null,
      // Back with the agent, the employee gets a fresh session.
      sessionMessageCount: 0,
      sessionStartedAt: new Date(),
    });
    await this.note(
      conversation,
      `${analyst.name} devolveu a conversa ao agent`,
    );
    return this.publish(conversation);
  }

  /** The analyst lost access: others must be able to take over. */
  async requeueAllFrom(analystId: string): Promise<void> {
    const conversations =
      await this.conversationRepository.getAttendedBy(analystId);
    for (const conversation of conversations) {
      const now = new Date();
      const moved = await this.conversationRepository.updateIf(
        conversation.id,
        { mode: 'ANALYST', status: 'OPEN', analystId },
        {
          mode: 'WAITING_ANALYST',
          analystId: null,
          analystName: null,
          transferredAt: now,
          contactDueAt: addBusinessHours(now, CONTACT_BUSINESS_HOURS),
          analystUnread: 1,
        },
      );
      if (!moved) continue;
      await this.note(
        conversation,
        'Atendimento de volta à fila · outro analista vai assumir',
      );
      await this.notifier.conversationUpdated(conversation);
    }
  }

  async close(
    userId: string,
    conversationId: string,
  ): Promise<IGetAssistConsoleConversationResponse> {
    const analyst = await this.employeeService.requireAnalyst(userId);
    const conversation = await this.require(conversationId);
    if (conversation.mode !== 'ANALYST') {
      throw new ConflictException(
        'Assuma o atendimento antes de encerrar.',
      );
    }
    await this.change(conversation, analyst, {
      status: 'CLOSED',
      analystUnread: 0,
    });
    await this.note(
      conversation,
      `${analyst.name} encerrou o atendimento`,
    );
    return this.publish(conversation);
  }

  async sendMessage(
    userId: string,
    conversationId: string,
    rawContent: string,
  ): Promise<IGetAssistConsoleConversationResponse> {
    const analyst = await this.employeeService.requireAnalyst(userId);
    const conversation = await this.require(conversationId);
    const content = rawContent.trim();
    if (!content) {
      throw new BadRequestException('Escreva uma mensagem.');
    }
    if (
      conversation.status !== 'OPEN' ||
      conversation.mode !== 'ANALYST' ||
      conversation.analystId !== analyst.userId
    ) {
      throw new ConflictException(
        'Assuma o atendimento para responder.',
      );
    }
    await this.conversationRepository.addMessage({
      conversationId,
      role: 'ANALYST',
      authorName: analyst.name,
      authorTeam: analyst.supportTeam,
      content,
    });
    return this.publish(conversation);
  }

  /** Only the analyst in charge changes a conversation already taken. */
  private async change(
    conversation: IAssistConversationEntity,
    analyst: IEmployeeEntity,
    changes: Parameters<
      IAssistConversationContractRepository['updateIf']
    >[2],
  ): Promise<void> {
    const changed =
      conversation.mode !== 'AGENT' &&
      (await this.conversationRepository.updateIf(
        conversation.id,
        {
          mode: conversation.mode,
          status: 'OPEN',
          analystId:
            conversation.mode === 'ANALYST' ? analyst.userId : null,
        },
        changes,
      ));
    if (!changed) {
      throw new ConflictException(
        'Esta conversa está com outro analista ou já mudou de situação.',
      );
    }
  }

  private async assignTicket(
    conversation: IAssistConversationEntity,
    analyst: IEmployeeEntity,
  ): Promise<void> {
    const number = conversation.ticketNumber ?? '';
    try {
      const ticket = await this.ticketClient.getByNumber(
        conversation.requesterId,
        number,
      );
      if (ticket.status === 'RESOLVIDO') return;
      await this.ticketClient.assign(
        conversation.requesterId,
        number,
        analyst.name,
        `assign:${conversation.id}:${Date.now()}`,
      );
    } catch (error) {
      // Talking to the employee matters more than the ticket record.
      this.logger.error(
        `Ticket ${number} not assigned: ${error instanceof Error ? error.message : String(error)}`,
      );
    }
  }

  private async note(
    conversation: IAssistConversationEntity,
    content: string,
  ): Promise<void> {
    await this.conversationRepository.addMessage({
      conversationId: conversation.id,
      role: 'SYSTEM',
      authorName: 'Sistema',
      content,
    });
  }

  private async publish(
    conversation: IAssistConversationEntity,
  ): Promise<IGetAssistConsoleConversationResponse> {
    await this.notifier.conversationUpdated(conversation);
    return this.detail(await this.require(conversation.id));
  }

  private async detail(
    conversation: IAssistConversationEntity,
  ): Promise<IGetAssistConsoleConversationResponse> {
    const [view, requester] = await Promise.all([
      this.conversationService.view(conversation),
      this.employeeService.requireEmployee(conversation.requesterId),
    ]);
    return { ...view, requester };
  }

  private async require(
    conversationId: string,
  ): Promise<IAssistConversationEntity> {
    const conversation =
      await this.conversationRepository.getById(conversationId);
    if (!conversation) {
      throw new NotFoundException('Conversa não encontrada.');
    }
    return conversation;
  }
}
