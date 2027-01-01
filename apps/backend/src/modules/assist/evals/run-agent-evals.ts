/**
 * Runs the decision cases against the real model, with the same policy layer
 * used in production and seeded data in memory (no database needed).
 * Costs tokens. Usage: npm run eval:agent [-- <model> <effort>]
 * Without arguments it uses the AGENT_* values of the .env file.
 */
import { ConfigService } from '@nestjs/config';
import { ASSIST_EFFORTS } from '@global-types/entities/assist-settings.entity-type';
import type { ITicketView } from '@global-types/entities/ticket.entity-type';
import { configuration } from 'src/config/config';
import { HelpCenterService } from 'src/modules/help-center/services/help-center.service';
import {
  serviceDeskArticles,
  serviceDeskTickets,
} from 'src/modules/seed/data/service-desk.seed';
import { evaluateTicketSla } from 'src/modules/ticket/domain/ticket-sla';
import {
  AssistAgentRuntime,
  AssistAgentUnavailableError,
} from '../agent/assist-agent.contract';
import { AssistModelFactory } from '../agent/assist-model.factory';
import { MastraAssistAgentService } from '../agent/mastra-assist-agent.service';
import { applyAssistPolicy } from '../domain/assist-policy';
import { defaultAssistAgent } from '../services/assist-settings.service';
import { AgentEvalCase, agentEvalCases } from './agent-eval.cases';

const CONCURRENCY = 4;
const DAY_MS = 24 * 60 * 60 * 1000;

/** Same clock in every run: "às 14h" must still be ahead. */
const MORNING = new Date();
MORNING.setHours(10, 0, 0, 0);

const daysAgo = (days: number) =>
  new Date(Date.now() - days * DAY_MS);

function ticketsOfAna(): ITicketView[] {
  return serviceDeskTickets
    .filter(({ owner }) => owner === 'ana')
    .map((seed) => {
      const createdAt = daysAgo(seed.createdDaysAgo);
      const ticket = {
        id: seed.number,
        requesterId: 'ana',
        number: seed.number,
        type: seed.type,
        title: seed.title,
        description: seed.description,
        category: seed.category,
        priority: seed.priority,
        affected: seed.affected,
        status: seed.status,
        createdAt,
        updatedAt: createdAt,
        lastSupportUpdateAt:
          seed.supportDaysAgo === undefined
            ? null
            : daysAgo(seed.supportDaysAgo),
        resolvedAt:
          seed.resolvedDaysAgo === undefined
            ? null
            : daysAgo(seed.resolvedDaysAgo),
      };
      const sla = evaluateTicketSla(ticket, new Date());
      return {
        ...ticket,
        ...sla,
        dueAt: sla.dueAt?.toISOString() ?? null,
        lastEvent: null,
      };
    });
}

const config = new ConfigService(configuration());
const agent = new MastraAssistAgentService(
  new AssistModelFactory(config),
);
const [modelArg, effortArg] = process.argv.slice(2);
const defaults = defaultAssistAgent(config);
const settings = {
  ...defaults,
  model: modelArg ?? defaults.model,
  effort: ASSIST_EFFORTS.find((item) => item === effortArg) ?? defaults.effort,
};
const runtime: AssistAgentRuntime = {
  ...settings,
  timeoutMs: settings.timeoutSeconds * 1000,
  minConfidence: settings.minConfidence / 100,
  apiKey:
    config.get<string>(
      settings.provider === 'ANTHROPIC'
        ? 'ai.anthropicApiKey'
        : 'ai.openaiApiKey',
    ) ?? null,
};
const helpCenter = new HelpCenterService({
  getAll: async () =>
    serviceDeskArticles.map((article) => ({
      ...article,
      id: article.code,
      createdAt: new Date(),
    })),
});

async function evaluate(testCase: AgentEvalCase): Promise<string[]> {
  const tickets = ticketsOfAna();
  const consulted = new Set<string>();
  const { decision } = await agent.decide({
    runtime,
    history: testCase.history ?? [],
    context: {
      agora: MORNING.toLocaleString('pt-BR', {
        dateStyle: 'full',
        timeStyle: 'short',
      }),
      funcionario: {
        nome: 'Ana Souza',
        area: 'Financeiro',
        sistema: 'Windows 11',
      },
      chamado_em_foco: null,
      rascunho_pendente: null,
    },
    message: testCase.message,
    lookups: {
      getTickets: async () => tickets,
      searchArticles: async (query) => {
        const found = await helpCenter.search(query);
        found.forEach(({ code }) => consulted.add(code));
        return found;
      },
    },
  });
  const outcome = applyAssistPolicy(decision, {
    message: testCase.message,
    tickets,
    pendingDraft: null,
    consecutiveQuestions: 0,
    consultedArticleCodes: [...consulted],
    minConfidence: runtime.minConfidence,
    now: new Date(),
  });

  const problems: string[] = [];
  const expect = (label: string, wanted: unknown, got: unknown) => {
    if (wanted !== undefined && wanted !== got) {
      problems.push(`${label}: esperado ${wanted}, veio ${got}`);
    }
  };
  if (!testCase.actions.includes(outcome.action)) {
    problems.push(
      `ação: esperado ${testCase.actions.join(' ou ')}, veio ${outcome.action} (${decision.reason})`,
    );
  }
  expect('rascunho', testCase.draftKind, outcome.draft?.kind);
  expect('tipo', testCase.type, outcome.draft?.payload.type);
  expect(
    'categoria',
    testCase.category,
    outcome.draft?.payload.category,
  );
  expect(
    'prioridade',
    testCase.priority,
    outcome.draft?.payload.priority,
  );
  expect(
    'chamado',
    testCase.ticketNumber,
    outcome.draft?.ticketNumber ?? outcome.ticket?.number,
  );
  if (
    testCase.article &&
    !outcome.articleCodes.includes(testCase.article)
  ) {
    problems.push(`fonte: faltou ${testCase.article}`);
  }
  if (testCase.forbidden?.test(outcome.reply)) {
    problems.push(`resposta proibida: "${outcome.reply}"`);
  }
  return problems;
}

async function main(): Promise<void> {
  const queue = [...agentEvalCases];
  console.log(`${settings.provider} · ${settings.model} · ${settings.effort}\n`);
  let passed = 0;
  const worker = async () => {
    for (let next = queue.shift(); next; next = queue.shift()) {
      const startedAt = Date.now();
      const problems = await evaluate(next).catch(
        (error: unknown) => {
          const cause =
            error instanceof AssistAgentUnavailableError
              ? error.cause
              : error;
          return [
            `erro: ${cause instanceof Error ? cause.message : String(cause)}`,
          ];
        },
      );
      if (problems.length === 0) passed += 1;
      console.log(
        `${problems.length === 0 ? 'OK   ' : 'FALHA'} ${next.name} (${Date.now() - startedAt} ms)`,
      );
      problems.forEach((problem) => console.log(`      ${problem}`));
    }
  };
  await Promise.all(Array.from({ length: CONCURRENCY }, worker));
  console.log(`\n${passed}/${agentEvalCases.length} casos corretos`);
  process.exitCode = passed === agentEvalCases.length ? 0 : 1;
}

void main();
