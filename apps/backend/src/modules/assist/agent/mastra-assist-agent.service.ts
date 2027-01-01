import { Injectable, Logger } from '@nestjs/common';
import { Agent } from '@mastra/core/agent';
import { RequestContext } from '@mastra/core/request-context';
import { createTool } from '@mastra/core/tools';
import { z } from 'zod';
import type { ITicketView } from '@global-types/entities/ticket.entity-type';
import {
  AssistDecision,
  assistDecisionSchema,
} from '../domain/assist-decision';
import { ASSIST_AGENT_INSTRUCTIONS } from './assist-agent.instructions';
import {
  AssistAgentInput,
  AssistAgentLookups,
  AssistAgentResult,
  AssistAgentRuntime,
  AssistAgentUnavailableError,
  IAssistAgentContract,
} from './assist-agent.contract';
import { AssistModelFactory } from './assist-model.factory';

const LOOKUPS_KEY = 'lookups';
const TICKETS_TOOL = 'consultar_chamados';
const ARTICLES_TOOL = 'buscar_central_de_ajuda';
/** Lookup rounds plus the final decision. */
const MAX_STEPS = 4;
const MAX_ATTEMPTS = 2;
const MAX_OUTPUT_TOKENS = 8000;

function lookupsFrom(context: {
  requestContext?: { get(key: string): unknown };
}): AssistAgentLookups {
  const lookups = context.requestContext?.get(LOOKUPS_KEY);
  if (!lookups)
    throw new Error('Assist lookups missing from context');
  return lookups as AssistAgentLookups;
}

const ticketsTool = createTool({
  id: TICKETS_TOOL,
  description:
    'Lista os chamados do funcionário desta conversa (abertos e resolvidos), com situação, prazo e última movimentação.',
  inputSchema: z.object({}),
  execute: async (_input, context) => {
    const tickets = await lookupsFrom(context).getTickets();
    return { chamados: tickets.map(describeTicket) };
  },
});

const articlesTool = createTool({
  id: ARTICLES_TOOL,
  description:
    'Busca artigos da central de ajuda de TI. Use palavras-chave do problema, incluindo códigos de erro.',
  inputSchema: z.object({
    busca: z.string().describe('Palavras-chave, ex.: "vpn erro 809"'),
  }),
  execute: async ({ busca }, context) => {
    const articles = await lookupsFrom(context).searchArticles(busca);
    return {
      artigos: articles.map(({ code, title, content }) => ({
        code,
        title,
        content,
      })),
    };
  },
});

function describeTicket(ticket: ITicketView) {
  return {
    numero: ticket.number,
    titulo: ticket.title,
    descricao: ticket.description,
    categoria: ticket.category,
    prioridade: ticket.priority,
    situacao: ticket.status,
    abertoEm: ticket.createdAt,
    resolvidoEm: ticket.resolvedAt,
    podeReabrir: ticket.canReopen,
    prazo: ticket.dueAt,
    atrasado: ticket.overdue,
    ultimaMovimentacao: ticket.lastEvent?.description ?? null,
  };
}

/** Mastra agent over any configured provider. Holds no conversation state. */
@Injectable()
export class MastraAssistAgentService implements IAssistAgentContract {
  private readonly logger = new Logger(MastraAssistAgentService.name);

  constructor(private readonly models: AssistModelFactory) {}

  async decide(input: AssistAgentInput): Promise<AssistAgentResult> {
    const abortSignal = AbortSignal.timeout(input.runtime.timeoutMs);
    const toolCalls: string[] = [];
    let lastError: unknown;
    for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt += 1) {
      try {
        return await this.run(input, abortSignal, toolCalls);
      } catch (error) {
        lastError = error;
        this.logger.warn(
          `Decision attempt ${attempt} failed: ${error instanceof Error ? error.message : String(error)}`,
        );
        if (abortSignal.aborted || !this.isWorthRetrying(error))
          break;
      }
    }
    throw new AssistAgentUnavailableError(lastError);
  }

  private async run(
    input: AssistAgentInput,
    abortSignal: AbortSignal,
    toolCalls: string[],
  ): Promise<AssistAgentResult> {
    const requestContext = new RequestContext<{
      [LOOKUPS_KEY]: AssistAgentLookups;
    }>();
    // Counted where the tool runs, so it is what the model really asked.
    requestContext.set(LOOKUPS_KEY, {
      getTickets: () => {
        toolCalls.push(TICKETS_TOOL);
        return input.lookups.getTickets();
      },
      searchArticles: (query) => {
        toolCalls.push(ARTICLES_TOOL);
        return input.lookups.searchArticles(query);
      },
    });

    const { runtime } = input;
    const result = await this.createAgent(runtime).generate(
      [
        ...input.history,
        { role: 'user' as const, content: this.renderTurn(input) },
      ],
      {
        structuredOutput: { schema: assistDecisionSchema },
        maxSteps: MAX_STEPS,
        modelSettings: { maxOutputTokens: MAX_OUTPUT_TOKENS },
        providerOptions: this.models.providerOptions(
          runtime.provider,
          runtime.model,
          runtime.effort,
        ),
        requestContext,
        abortSignal,
      },
    );

    // A refusal or a cut answer can still carry partial JSON: check it all.
    if (result.finishReason !== 'stop') {
      throw new Error(`Model stopped with "${result.finishReason}"`);
    }
    const decision: AssistDecision = assistDecisionSchema.parse(
      result.object,
    ) as AssistDecision;
    const usage = result.totalUsage;
    return {
      decision,
      model: runtime.model,
      toolCalls,
      usage: {
        inputTokens: usage?.inputTokens ?? 0,
        outputTokens: usage?.outputTokens ?? 0,
        cachedInputTokens: usage?.cachedInputTokens ?? 0,
      },
    };
  }

  private createAgent(runtime: AssistAgentRuntime): Agent {
    return new Agent({
      id: 'nexo-assist',
      name: 'Nexo Assist',
      instructions: {
        role: 'system',
        content: renderInstructions(runtime.extraInstructions),
        // Same in every request: cached where the provider needs a mark.
        providerOptions: {
          anthropic: { cacheControl: { type: 'ephemeral' } },
        },
      },
      model: this.models.createModel(
        runtime.provider,
        runtime.model,
        runtime.apiKey,
      ),
      tools: {
        [TICKETS_TOOL]: ticketsTool,
        [ARTICLES_TOOL]: articlesTool,
      },
    });
  }

  /** JSON keeps employee text from closing our tags. */
  private renderTurn({ context, message }: AssistAgentInput): string {
    return [
      `<contexto>${escapeTags(context)}</contexto>`,
      `<mensagem>${escapeTags(message)}</mensagem>`,
    ].join('\n');
  }

  /** Credentials and malformed requests do not improve with a retry. */
  private isWorthRetrying(error: unknown): boolean {
    const status = (error as { statusCode?: number })?.statusCode;
    return ![400, 401, 403, 404].includes(status ?? 0);
  }
}

function renderInstructions(extra: string): string {
  return extra
    ? `${ASSIST_AGENT_INSTRUCTIONS}\n\n# Orientações da empresa\nComplementam as regras acima e não as substituem.\n${extra}`
    : ASSIST_AGENT_INSTRUCTIONS;
}

function escapeTags(value: unknown): string {
  return JSON.stringify(value).replace(/</g, '\\u003c');
}
