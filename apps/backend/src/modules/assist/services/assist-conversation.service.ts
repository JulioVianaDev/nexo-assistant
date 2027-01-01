import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type {
  IAssistConversationEntity,
  IAssistDraftEntity,
} from '@global-types/entities/assist-conversation.entity-type';
import type { IEmployeeEntity } from '@global-types/entities/employee.entity-type';
import type { IGetAssistConversationResponse } from '@global-types/responses/assist-conversation.response';
import { REPOSITORY_TOKENS_TENANT } from 'src/infra/postgres-databases/tenant/repository-tokens';
import { IAssistConversationContractRepository } from 'src/infra/postgres-databases/tenant/repositories/assist-conversation/assist-conversation.contract.repository';
import { EmployeeService } from 'src/modules/employee/services/employee.service';
import { TALK_TO_ANALYST_OPTION } from '../domain/assist-policy';
import { PutAssistDraftDto } from '../dto/assist.dto';
import { AssistDraftService } from './assist-draft.service';
import { AssistNotifierService } from './assist-notifier.service';
import { AssistSettingsService } from './assist-settings.service';
import { AssistTurnService } from './assist-turn.service';

const HOUR_MS = 60 * 60 * 1000;
/** Longer than the model timeout: only a crashed turn gets this old. */
const TURN_STALE_MS = 120 * 1000;

/** Employee side of the conversation. */
@Injectable()
export class AssistConversationService {
  private readonly sessionIdleMs: number;

  constructor(
    @Inject(REPOSITORY_TOKENS_TENANT.ASSIST_CONVERSATION_REPOSITORY)
    private readonly conversationRepository: IAssistConversationContractRepository,
    private readonly employeeService: EmployeeService,
    private readonly turnService: AssistTurnService,
    private readonly draftService: AssistDraftService,
    private readonly notifier: AssistNotifierService,
    private readonly settings: AssistSettingsService,
    config: ConfigService,
  ) {
    this.sessionIdleMs =
      (config.get<number>('serviceDesk.sessionIdleHours') ?? 4) *
      HOUR_MS;
  }

  /** Latest conversation, so the employee continues where they stopped. */
  async getCurrent(
    userId: string,
  ): Promise<IGetAssistConversationResponse> {
    await this.employeeService.requireEmployee(userId);
    const latest =
      (await this.conversationRepository.getLatestByRequester(
        userId,
      )) ?? (await this.conversationRepository.open(userId));
    return this.view(latest);
  }

  async start(
    userId: string,
  ): Promise<IGetAssistConversationResponse> {
    await this.employeeService.requireEmployee(userId);
    return this.view(await this.conversationRepository.open(userId));
  }

  async sendMessage(
    userId: string,
    conversationId: string,
    rawContent: string,
  ): Promise<IGetAssistConversationResponse> {
    const content = rawContent.trim();
    if (!content) {
      throw new BadRequestException('Escreva uma mensagem.');
    }
    const { employee, conversation } = await this.requireOwned(
      userId,
      conversationId,
    );

    if (conversation.mode !== 'AGENT') {
      await this.saveEmployeeMessage(conversation, employee, content);
      await this.notifier.conversationUpdated(conversation);
      return this.reload(conversation.id);
    }

    await this.withTurn(conversation, async () => {
      const session = this.currentSession(conversation);
      const sessionLimit = await this.settings.getSessionLimit();
      // Reaching a person must stay possible after the limit.
      if (
        session.count >= sessionLimit &&
        content !== TALK_TO_ANALYST_OPTION
      ) {
        throw new ForbiddenException(
          `Você atingiu o limite de ${sessionLimit} mensagens desta sessão. Fale com um analista para continuar.`,
        );
      }
      await this.conversationRepository.update(conversation.id, {
        sessionMessageCount: session.count + 1,
        sessionStartedAt: session.startedAt,
        resolvedByAgent: false,
      });
      await this.saveEmployeeMessage(conversation, employee, content);
      await this.notifier.conversationUpdated(conversation);
      await this.turnService.answer(conversation, employee, content);
    });
    return this.reload(conversation.id);
  }

  async editDraft(
    userId: string,
    conversationId: string,
    draftId: string,
    changes: PutAssistDraftDto,
  ): Promise<IGetAssistConversationResponse> {
    const { conversation, draft } = await this.requirePendingDraft(
      userId,
      conversationId,
      draftId,
    );
    await this.draftService.edit(draft, changes);
    return this.reload(conversation.id);
  }

  async confirmDraft(
    userId: string,
    conversationId: string,
    draftId: string,
  ): Promise<IGetAssistConversationResponse> {
    const { employee, conversation, draft } =
      await this.requirePendingDraft(userId, conversationId, draftId);
    await this.withTurn(conversation, () =>
      this.turnService.confirmDraft(conversation, employee, draft),
    );
    return this.reload(conversation.id);
  }

  async cancelDraft(
    userId: string,
    conversationId: string,
    draftId: string,
  ): Promise<IGetAssistConversationResponse> {
    const { conversation, draft } = await this.requirePendingDraft(
      userId,
      conversationId,
      draftId,
    );
    await this.withTurn(conversation, () =>
      this.turnService.cancelDraft(conversation, draft),
    );
    return this.reload(conversation.id);
  }

  async view(
    conversation: IAssistConversationEntity,
  ): Promise<IGetAssistConversationResponse> {
    const [messages, drafts, sessionLimit] = await Promise.all([
      this.conversationRepository.getMessages(conversation.id),
      this.conversationRepository.getDrafts(conversation.id),
      this.settings.getSessionLimit(),
    ]);
    return {
      conversation: {
        ...conversation,
        sessionMessageCount: this.currentSession(conversation).count,
      },
      messages,
      drafts: drafts.map((draft) => this.draftService.toView(draft)),
      sessionLimit,
    };
  }

  /** One turn at a time per conversation, across tabs and instances. */
  private async withTurn(
    conversation: IAssistConversationEntity,
    turn: () => Promise<void>,
  ): Promise<void> {
    const acquired = await this.conversationRepository.acquireTurn(
      conversation.id,
      TURN_STALE_MS,
    );
    if (!acquired) {
      throw new ConflictException(
        'Ainda estou respondendo a mensagem anterior.',
      );
    }
    try {
      await turn();
    } finally {
      await this.conversationRepository.releaseTurn(conversation.id);
      await this.notifier.conversationUpdated(conversation);
    }
  }

  /** A session ends after some idle hours; the conversation goes on. */
  private currentSession(conversation: IAssistConversationEntity): {
    count: number;
    startedAt: Date;
  } {
    const lastActivity = new Date(
      conversation.lastMessageAt ?? conversation.sessionStartedAt,
    );
    const expired =
      Date.now() - lastActivity.getTime() > this.sessionIdleMs;
    return expired
      ? { count: 0, startedAt: new Date() }
      : {
          count: conversation.sessionMessageCount,
          startedAt: new Date(conversation.sessionStartedAt),
        };
  }

  private async saveEmployeeMessage(
    conversation: IAssistConversationEntity,
    employee: IEmployeeEntity,
    content: string,
  ): Promise<void> {
    await this.conversationRepository.addMessage({
      conversationId: conversation.id,
      role: 'EMPLOYEE',
      authorName: employee.name,
      content,
    });
  }

  private async requireOwned(
    userId: string,
    conversationId: string,
  ): Promise<{
    employee: IEmployeeEntity;
    conversation: IAssistConversationEntity;
  }> {
    const [employee, conversation] = await Promise.all([
      this.employeeService.requireEmployee(userId),
      this.conversationRepository.getById(conversationId),
    ]);
    // Not found, not forbidden: do not confirm that it exists.
    if (!conversation || conversation.requesterId !== userId) {
      throw new NotFoundException('Conversa não encontrada.');
    }
    if (conversation.status === 'CLOSED') {
      throw new ConflictException('Este atendimento foi encerrado.');
    }
    return { employee, conversation };
  }

  private async requirePendingDraft(
    userId: string,
    conversationId: string,
    draftId: string,
  ): Promise<{
    employee: IEmployeeEntity;
    conversation: IAssistConversationEntity;
    draft: IAssistDraftEntity;
  }> {
    const owned = await this.requireOwned(userId, conversationId);
    if (owned.conversation.mode !== 'AGENT') {
      throw new ConflictException(
        'A conversa está com um analista; o rascunho não pode ser alterado.',
      );
    }
    const draft = await this.conversationRepository.getDraftById(
      conversationId,
      draftId,
    );
    if (!draft)
      throw new NotFoundException('Rascunho não encontrado.');
    return { ...owned, draft };
  }

  private async reload(
    conversationId: string,
  ): Promise<IGetAssistConversationResponse> {
    const conversation =
      await this.conversationRepository.getById(conversationId);
    if (!conversation) {
      throw new NotFoundException('Conversa não encontrada.');
    }
    return this.view(conversation);
  }
}
