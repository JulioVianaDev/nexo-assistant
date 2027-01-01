import { Inject, Injectable, Logger } from '@nestjs/common';
import type {
  AssistAction,
  AssistMessageBlock,
  IAssistConversationEntity,
  IAssistDecisionTrace,
  IAssistDraftEntity,
  IAssistMessageEntity,
  IAssistPolicyNote,
} from '@global-types/entities/assist-conversation.entity-type';
import type { IEmployeeEntity } from '@global-types/entities/employee.entity-type';
import type { IHelpArticleEntity } from '@global-types/entities/help-article.entity-type';
import type { ITicketView } from '@global-types/entities/ticket.entity-type';
import { REPOSITORY_TOKENS_TENANT } from 'src/infra/postgres-databases/tenant/repository-tokens';
import { IAssistConversationContractRepository } from 'src/infra/postgres-databases/tenant/repositories/assist-conversation/assist-conversation.contract.repository';
import { HelpCenterService } from 'src/modules/help-center/services/help-center.service';
import { TicketServiceUnavailableError } from 'src/modules/ticket/domain/ticket.errors';
import { SERVICE_DESK_TIMEZONE } from 'src/modules/ticket/domain/ticket-sla';
import { TicketClientService } from 'src/modules/ticket/services/ticket-client.service';
import {
  AssistAgentHistoryItem,
  AssistAgentLookups,
  AssistAgentResult,
  AssistAgentUnavailableError,
  IAssistAgentContract,
} from '../agent/assist-agent.contract';
import {
  ACTIONS_THAT_NEED_TICKETS,
  applyAssistPolicy,
  AssistOutcome,
  normalizeConfidence,
  TALK_TO_ANALYST_OPTION,
} from '../domain/assist-policy';
import { AssistDraftService } from './assist-draft.service';
import { AssistNotifierService } from './assist-notifier.service';
import { AssistSettingsService } from './assist-settings.service';
import { AssistStepRecorder } from './assist-step-recorder';
import { AssistTransferService } from './assist-transfer.service';

const AGENT_NAME = 'Nexo Assist';
/** Enough for a full session; keeps the cost per message bounded. */
const HISTORY_LIMIT = 40;
const RETRY_OPTION = 'Tentar de novo';

interface AgentReply {
  content: string;
  blocks: AssistMessageBlock[];
  decision: IAssistDecisionTrace;
  changes?: Partial<
    Pick<
      IAssistConversationEntity,
      'ticketNumber' | 'lastConfidence' | 'resolvedByAgent'
    >
  >;
  systemNote?: string;
}

/** One agent turn: look up, decide, validate, act and explain. */
@Injectable()
export class AssistTurnService {
  private readonly logger = new Logger(AssistTurnService.name);

  constructor(
    @Inject(REPOSITORY_TOKENS_TENANT.ASSIST_CONVERSATION_REPOSITORY)
    private readonly conversationRepository: IAssistConversationContractRepository,
    private readonly agent: IAssistAgentContract,
    private readonly ticketClient: TicketClientService,
    private readonly helpCenter: HelpCenterService,
    private readonly draftService: AssistDraftService,
    private readonly transferService: AssistTransferService,
    private readonly notifier: AssistNotifierService,
    private readonly settings: AssistSettingsService,
  ) {}

  /** Answers a message already saved as the last one of the conversation. */
  async answer(
    conversation: IAssistConversationEntity,
    employee: IEmployeeEntity,
    message: string,
  ): Promise<void> {
    const recorder = this.recorderFor(conversation);
    const reply =
      message.trim() === TALK_TO_ANALYST_OPTION
        ? await this.transferOnRequest(conversation, recorder)
        : await this.decide(
            conversation,
            employee,
            message,
            recorder,
          );
    if (reply) await this.publish(conversation.id, reply);
  }

  /** Confirmation button: runs the draft without spending a model call. */
  async confirmDraft(
    conversation: IAssistConversationEntity,
    employee: IEmployeeEntity,
    draft: IAssistDraftEntity,
  ): Promise<void> {
    const recorder = this.recorderFor(conversation);
    const reply = await this.executeDraft(
      conversation,
      employee,
      draft,
      recorder,
      this.ruleTrace(
        'CONFIRMAR_RASCUNHO',
        `O funcionário confirmou o rascunho D-${draft.code}.`,
        'Confirmação feita pelo botão do rascunho.',
      ),
    );
    if (reply) await this.publish(conversation.id, reply);
  }

  async cancelDraft(
    conversation: IAssistConversationEntity,
    draft: IAssistDraftEntity,
  ): Promise<void> {
    const recorder = this.recorderFor(conversation);
    await this.draftService.cancel(draft);
    recorder.add('cancel-draft', 'cancelou o rascunho');
    await this.publish(conversation.id, {
      content:
        'Tudo bem, não registrei nada. Posso ajudar em algo mais?',
      blocks: [],
      decision: this.seal(
        this.ruleTrace(
          'CANCELAR_RASCUNHO',
          `O funcionário cancelou o rascunho D-${draft.code}.`,
          'Cancelamento feito pelo botão do rascunho.',
        ),
        recorder,
      ),
    });
  }

  private async decide(
    conversation: IAssistConversationEntity,
    employee: IEmployeeEntity,
    message: string,
    recorder: AssistStepRecorder,
  ): Promise<AgentReply | null> {
    const [messages, pendingDraft, runtime] = await Promise.all([
      this.conversationRepository.getMessages(conversation.id),
      this.draftService.pendingOf(conversation),
      this.settings.getRuntime(),
    ]);
    const previous = messages.slice(0, -1);
    const articles = new Map<string, IHelpArticleEntity>();
    const lookups = this.lookupsFor(employee, recorder, articles);

    let result: AssistAgentResult;
    try {
      result = await this.agent.decide({
        runtime,
        history: this.toHistory(previous),
        context: this.turnContext(
          conversation,
          employee,
          pendingDraft,
        ),
        message,
        lookups,
      });
    } catch (error) {
      if (!(error instanceof AssistAgentUnavailableError))
        throw error;
      this.logger.error(
        `Agent unavailable: ${error.cause instanceof Error ? error.cause.message : String(error.cause)}`,
      );
      return this.failure(
        recorder,
        'Não consegui processar sua mensagem agora. Você pode tentar de novo ou falar com um analista.',
        'O modelo de linguagem não respondeu; nada foi decidido nem executado.',
        'MODEL',
      );
    }

    const { decision } = result;
    let tickets: ITicketView[] = [];
    if (ACTIONS_THAT_NEED_TICKETS.includes(decision.action)) {
      try {
        tickets = await lookups.getTickets();
      } catch (error) {
        if (!(error instanceof TicketServiceUnavailableError))
          throw error;
        return this.failure(
          recorder,
          'O sistema de chamados não está respondendo agora. Já guardei sua mensagem: tente de novo em alguns segundos ou fale com um analista.',
          'Sem consultar os chamados não dá para garantir que não há um duplicado, então nada foi feito.',
          'TICKETS',
        );
      }
    }

    const outcome = applyAssistPolicy(decision, {
      message,
      tickets,
      pendingDraft,
      consecutiveQuestions: countTrailingQuestions(previous),
      consultedArticleCodes: [...articles.keys()],
      minConfidence: runtime.minConfidence,
      now: new Date(),
    });
    const trace: IAssistDecisionTrace = {
      understanding: decision.understanding,
      reason: decision.reason,
      proposedAction: decision.action,
      action: outcome.action,
      confidence: normalizeConfidence(decision.confidence),
      minConfidence: runtime.minConfidence,
      steps: [],
      policyNotes: outcome.notes,
      sources: outcome.articleCodes.flatMap((code) => {
        const article = articles.get(code);
        return article ? [{ code, title: article.title }] : [];
      }),
      toolCalls: result.toolCalls,
      model: result.model,
      latencyMs: 0,
      usage: result.usage,
    };
    return this.act(
      conversation,
      employee,
      outcome,
      trace,
      pendingDraft,
      decision.resolved,
      recorder,
    );
  }

  private async act(
    conversation: IAssistConversationEntity,
    employee: IEmployeeEntity,
    outcome: AssistOutcome,
    trace: IAssistDecisionTrace,
    pendingDraft: IAssistDraftEntity | null,
    resolved: boolean,
    recorder: AssistStepRecorder,
  ): Promise<AgentReply | null> {
    const blocks: AssistMessageBlock[] = [];
    const changes: AgentReply['changes'] = {
      lastConfidence: trace.confidence,
    };

    if (outcome.transfer) {
      return this.handOver(
        conversation,
        outcome.transfer,
        outcome.reply,
        trace,
        recorder,
      );
    }
    if (outcome.action === 'CONFIRMAR_RASCUNHO' && pendingDraft) {
      return this.executeDraft(
        conversation,
        employee,
        pendingDraft,
        recorder,
        trace,
      );
    }
    if (outcome.action === 'CANCELAR_RASCUNHO' && pendingDraft) {
      await this.draftService.cancel(pendingDraft);
      recorder.add('cancel-draft', 'cancelou o rascunho');
    }
    if (outcome.ticket) {
      recorder.add(
        'show-ticket',
        `consultou o ${outcome.ticket.number}`,
      );
      recorder.add(
        'sla',
        'calculou o prazo',
        outcome.ticket.overdue ? 'Prazo vencido' : 'Dentro do prazo',
      );
      blocks.push({ type: 'TICKET_CARD', ticket: outcome.ticket });
      changes.ticketNumber = outcome.ticket.number;
    }
    if (outcome.tickets.length > 0) {
      blocks.push({
        type: 'TICKET_SELECTOR',
        tickets: outcome.tickets,
      });
    }
    if (outcome.draft) {
      if (outcome.draft.kind === 'CREATE') {
        recorder.add('priority', 'classificou a prioridade');
        recorder.add('sla', 'consultou o SLA');
      }
      const draft = await this.conversationRepository.createDraft({
        conversationId: conversation.id,
        ...outcome.draft,
      });
      recorder.add(
        'draft',
        'montou o rascunho',
        `Rascunho D-${draft.code}`,
      );
      blocks.push({ type: 'DRAFT', draftId: draft.id });
      if (draft.ticketNumber)
        changes.ticketNumber = draft.ticketNumber;
    }
    if (outcome.question) {
      blocks.push({ type: 'QUESTION', text: outcome.question });
    }
    if (outcome.options.length > 0) {
      blocks.push({ type: 'OPTIONS', options: outcome.options });
    }

    changes.resolvedByAgent =
      resolved && outcome.action === 'RESPONDER';
    return {
      content: outcome.reply,
      blocks,
      decision: this.seal(trace, recorder),
      changes,
    };
  }

  private async executeDraft(
    conversation: IAssistConversationEntity,
    employee: IEmployeeEntity,
    draft: IAssistDraftEntity,
    recorder: AssistStepRecorder,
    trace: IAssistDecisionTrace,
  ): Promise<AgentReply | null> {
    const label = {
      CREATE: 'criou o chamado',
      UPDATE: `atualizou o ${draft.ticketNumber}`,
      REOPEN: `reabriu o ${draft.ticketNumber}`,
    }[draft.kind];

    let ticket: ITicketView;
    try {
      ticket = await recorder.run(
        { key: 'execute-draft', label },
        () => this.draftService.execute(draft, employee),
        ({ number }) => number,
      );
    } catch (error) {
      if (!(error instanceof TicketServiceUnavailableError))
        throw error;
      return this.failure(
        recorder,
        `O sistema de chamados não está respondendo agora. O rascunho D-${draft.code} continua salvo: confirme de novo em alguns segundos ou fale com um analista.`,
        'O sistema de chamados ficou indisponível; o rascunho voltou a aguardar confirmação.',
        'TICKETS',
      );
    }

    const reply: AgentReply = {
      content: this.draftService.successMessage(draft, ticket),
      blocks: [{ type: 'TICKET_CARD', ticket }],
      decision: trace,
      changes: { ticketNumber: ticket.number },
    };
    if (draft.kind === 'CREATE' && ticket.priority === 'CRITICA') {
      trace.policyNotes.push({
        rule: 'Caso crítico',
        description:
          'Chamado crítico confirmado: a conversa vai direto para um analista.',
      });
      return this.handOver(
        { ...conversation, ticketNumber: ticket.number },
        {
          reason: 'CASO_CRITICO',
          summary: `${ticket.title}. ${ticket.description}`,
        },
        reply.content,
        trace,
        recorder,
        reply.blocks,
      );
    }
    reply.decision = this.seal(trace, recorder);
    return reply;
  }

  private async transferOnRequest(
    conversation: IAssistConversationEntity,
    recorder: AssistStepRecorder,
  ): Promise<AgentReply | null> {
    const messages = await this.conversationRepository.getMessages(
      conversation.id,
    );
    const said = messages
      .filter(
        ({ role, content }) =>
          role === 'EMPLOYEE' && content !== TALK_TO_ANALYST_OPTION,
      )
      .slice(-3)
      .map(({ content }) => content)
      .join(' | ');
    return this.handOver(
      conversation,
      {
        reason: 'PEDIDO_DO_FUNCIONARIO',
        summary: said
          ? `O funcionário pediu um analista. Últimas mensagens: ${said}`
          : 'O funcionário pediu um analista logo no início da conversa.',
      },
      '',
      this.ruleTrace(
        'TRANSFERIR',
        'O funcionário quer falar com um analista.',
        'Pedido direto de atendimento humano é sempre atendido, sem consultar o modelo.',
      ),
      recorder,
    );
  }

  private async handOver(
    conversation: IAssistConversationEntity,
    transfer: NonNullable<AssistOutcome['transfer']>,
    intro: string,
    trace: IAssistDecisionTrace,
    recorder: AssistStepRecorder,
    blocks: AssistMessageBlock[] = [],
  ): Promise<AgentReply | null> {
    const notice = await recorder.run(
      { key: 'transfer', label: 'chamou um analista' },
      () =>
        this.transferService.transfer(
          conversation,
          transfer.reason,
          transfer.summary,
          conversation.ticketNumber,
          trace.model ? trace.confidence : null,
        ),
    );
    if (!notice) return null;
    return {
      // The deadline is ours; the model text is dropped to avoid conflicts.
      content: [
        transfer.reason === 'BAIXA_CONFIANCA' ||
        transfer.reason === 'CASO_CRITICO'
          ? intro
          : '',
        notice,
      ]
        .filter(Boolean)
        .join(' '),
      blocks,
      decision: this.seal(trace, recorder),
      systemNote: 'Transferida para Suporte N2 · agent pausado',
    };
  }

  /** Writes the reply unless an analyst took over in the meantime. */
  private async publish(
    conversationId: string,
    reply: AgentReply,
  ): Promise<void> {
    const current =
      await this.conversationRepository.getById(conversationId);
    const stillWithAgent =
      current?.status === 'OPEN' &&
      (current.mode === 'AGENT' || Boolean(reply.systemNote));
    if (!stillWithAgent) {
      this.logger.log(
        `Reply discarded: conversation ${conversationId} left the agent`,
      );
      return;
    }
    await this.conversationRepository.addMessage({
      conversationId,
      role: 'AGENT',
      authorName: AGENT_NAME,
      content: reply.content,
      blocks: reply.blocks,
      decision: reply.decision,
    });
    if (reply.changes) {
      await this.conversationRepository.update(
        conversationId,
        reply.changes,
      );
    }
    if (reply.systemNote) {
      await this.conversationRepository.addMessage({
        conversationId,
        role: 'SYSTEM',
        authorName: AGENT_NAME,
        content: reply.systemNote,
      });
    }
  }

  private lookupsFor(
    employee: IEmployeeEntity,
    recorder: AssistStepRecorder,
    articles: Map<string, IHelpArticleEntity>,
  ): AssistAgentLookups {
    // One lookup per turn, failure included: the client already retried.
    let tickets: Promise<ITicketView[]> | null = null;
    return {
      getTickets: () => {
        tickets ??= recorder.run(
          { key: 'tickets', label: 'consultou seus chamados' },
          () => this.ticketClient.getAll(employee.userId),
          (found) => {
            const open = found.filter(
              ({ status }) => status !== 'RESOLVIDO',
            ).length;
            return `${open} aberto(s), ${found.length - open} resolvido(s)`;
          },
        );
        return tickets;
      },
      searchArticles: (query) =>
        recorder.run(
          { key: 'articles', label: 'buscou na central de ajuda' },
          async () => {
            const found = await this.helpCenter.search(query);
            found.forEach((article) =>
              articles.set(article.code, article),
            );
            return found;
          },
          (found) =>
            found.length > 0
              ? found.map(({ title }) => title).join('; ')
              : `Nenhum artigo para "${query}"`,
        ),
    };
  }

  private turnContext(
    conversation: IAssistConversationEntity,
    employee: IEmployeeEntity,
    pendingDraft: IAssistDraftEntity | null,
  ): Record<string, unknown> {
    return {
      agora: new Date().toLocaleString('pt-BR', {
        timeZone: SERVICE_DESK_TIMEZONE,
        dateStyle: 'full',
        timeStyle: 'short',
      }),
      funcionario: {
        nome: employee.name,
        area: employee.department,
        sistema: employee.deviceOs,
      },
      chamado_em_foco: conversation.ticketNumber,
      rascunho_pendente: pendingDraft && {
        codigo: `D-${pendingDraft.code}`,
        operacao: pendingDraft.kind,
        chamado: pendingDraft.ticketNumber,
        dados: pendingDraft.payload,
      },
    };
  }

  private toHistory(
    messages: IAssistMessageEntity[],
  ): AssistAgentHistoryItem[] {
    const history = messages
      .filter(({ role }) => role !== 'SYSTEM')
      .slice(-HISTORY_LIMIT)
      .map((message): AssistAgentHistoryItem => {
        if (message.role === 'EMPLOYEE') {
          return { role: 'user', content: message.content };
        }
        const question = message.blocks.find(
          (block) => block.type === 'QUESTION',
        );
        const text = [
          message.content,
          question?.type === 'QUESTION' ? question.text : '',
        ]
          .filter(Boolean)
          .join(' ');
        return {
          role: 'assistant',
          content:
            message.role === 'ANALYST'
              ? `[Analista ${message.authorName}] ${text}`
              : text,
        };
      })
      .filter(({ content }) => content.length > 0);
    // The API expects the conversation to start with the user.
    const firstUser = history.findIndex(
      ({ role }) => role === 'user',
    );
    return firstUser < 0 ? [] : history.slice(firstUser);
  }

  private failure(
    recorder: AssistStepRecorder,
    content: string,
    reason: string,
    failure: IAssistDecisionTrace['failure'],
  ): AgentReply {
    return {
      content,
      blocks: [
        {
          type: 'OPTIONS',
          options: [RETRY_OPTION, TALK_TO_ANALYST_OPTION],
        },
      ],
      decision: this.seal(
        {
          ...this.ruleTrace('RESPONDER', 'Falha temporária.', reason),
          confidence: 0,
          failure,
        },
        recorder,
      ),
    };
  }

  /** Trace of a decision taken by a fixed rule, with no model involved. */
  private ruleTrace(
    action: AssistAction,
    understanding: string,
    reason: string,
    policyNotes: IAssistPolicyNote[] = [],
  ): IAssistDecisionTrace {
    return {
      understanding,
      reason,
      proposedAction: null,
      action,
      confidence: 1,
      steps: [],
      policyNotes,
      sources: [],
      model: null,
      latencyMs: 0,
      usage: null,
    };
  }

  private seal(
    trace: IAssistDecisionTrace,
    recorder: AssistStepRecorder,
  ): IAssistDecisionTrace {
    return {
      ...trace,
      steps: recorder.steps,
      latencyMs: recorder.elapsedMs,
    };
  }

  private recorderFor(
    conversation: IAssistConversationEntity,
  ): AssistStepRecorder {
    return new AssistStepRecorder((label) =>
      this.notifier.step(conversation, label),
    );
  }
}

function countTrailingQuestions(
  messages: IAssistMessageEntity[],
): number {
  let count = 0;
  for (const message of [...messages].reverse()) {
    if (message.role === 'EMPLOYEE') continue;
    if (message.decision?.action !== 'PERGUNTAR') break;
    count += 1;
  }
  return count;
}
