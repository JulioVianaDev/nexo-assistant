import type { IAssistDraftEntity } from '@global-types/entities/assist-conversation.entity-type';
import type { ITicketView } from '@global-types/entities/ticket.entity-type';
import type { AssistDecision } from '../domain/assist-decision';
import {
  applyAssistPolicy,
  AssistPolicyContext,
  isExplicitConfirmation,
  MAX_CONSECUTIVE_QUESTIONS,
} from '../domain/assist-policy';

const NOW = new Date('2026-10-21T13:00:00Z');

function ticket(overrides: Partial<ITicketView> = {}): ITicketView {
  return {
    id: 't1',
    number: 'INC-20311',
    requesterId: 'ana',
    type: 'INC',
    title: 'Notebook lento após atualização do Windows',
    description: 'Lentidão geral.',
    category: 'HARDWARE',
    priority: 'MEDIA',
    affected: 'SOMENTE_EU',
    status: 'AGUARDANDO_ANALISTA',
    createdAt: '2026-10-15T13:00:00Z',
    updatedAt: '2026-10-15T13:00:00Z',
    lastSupportUpdateAt: null,
    resolvedAt: null,
    dueAt: '2026-10-20T13:00:00Z',
    overdue: false,
    canReopen: false,
    lastEvent: null,
    ...overrides,
  };
}

function decision(
  overrides: Partial<AssistDecision> = {},
): AssistDecision {
  return {
    understanding: 'Entendi o pedido.',
    reason: 'Motivo.',
    action: 'RESPONDER',
    confidence: 90,
    ticketNumber: null,
    draft: null,
    updateText: null,
    distinctFromTickets: [],
    transferReason: null,
    transferSummary: null,
    articleCodes: [],
    resolved: false,
    reply: 'Resposta do modelo.',
    question: null,
    options: [],
    ...overrides,
  };
}

function context(
  overrides: Partial<AssistPolicyContext> = {},
): AssistPolicyContext {
  return {
    message: '',
    tickets: [],
    pendingDraft: null,
    consecutiveQuestions: 0,
    consultedArticleCodes: [],
    minConfidence: 0.5,
    now: NOW,
    ...overrides,
  };
}

const vpnDraft: NonNullable<AssistDecision['draft']> = {
  type: 'INC',
  title: 'VPN não conecta — erro 809',
  description: 'Não conecta desde ontem.',
  category: 'REDE_VPN',
  impact: 'PARADO',
  sameDayCommitment: false,
  affected: 'SOMENTE_EU',
};
const slowNotebook: NonNullable<AssistDecision['draft']> = {
  ...vpnDraft,
  title: 'Notebook lento',
  description: 'Continua lento depois da atualização.',
  category: 'HARDWARE',
  impact: 'ATRAPALHA',
};
const pendingDraft = { id: 'd1', code: 381 } as IAssistDraftEntity;

describe('confidence', () => {
  it('sends a low-confidence answer to an analyst', () => {
    const outcome = applyAssistPolicy(
      decision({ confidence: 41, understanding: 'Caso confuso' }),
      context(),
    );
    expect(outcome.action).toBe('TRANSFERIR');
    expect(outcome.transfer).toEqual({
      reason: 'BAIXA_CONFIANCA',
      summary: 'Caso confuso',
    });
    expect(outcome.reply).not.toContain('Resposta do modelo');
  });

  it('lets the agent ask when unsure, but not forever', () => {
    const asking = decision({
      action: 'PERGUNTAR',
      confidence: 30,
      question: 'Qual sistema?',
    });
    expect(applyAssistPolicy(asking, context()).action).toBe(
      'PERGUNTAR',
    );
    expect(
      applyAssistPolicy(
        asking,
        context({ consecutiveQuestions: MAX_CONSECUTIVE_QUESTIONS }),
      ).transfer?.reason,
    ).toBe('BAIXA_CONFIANCA');
  });

  it('treats an invalid confidence as none', () => {
    expect(
      applyAssistPolicy(decision({ confidence: NaN }), context())
        .action,
    ).toBe('TRANSFERIR');
  });
});

describe('new ticket', () => {
  it('asks who is affected before drafting an incident', () => {
    const outcome = applyAssistPolicy(
      decision({
        action: 'RASCUNHO_NOVO',
        draft: { ...vpnDraft, affected: null },
      }),
      context(),
    );
    expect(outcome.action).toBe('PERGUNTAR');
    expect(outcome.question).toBe('Quem está sendo afetado?');
    expect(outcome.draft).toBeNull();
  });

  it('does not ask it for a request', () => {
    const outcome = applyAssistPolicy(
      decision({
        action: 'RASCUNHO_NOVO',
        draft: {
          ...vpnDraft,
          type: 'REQ',
          impact: 'SEM_IMPACTO',
          affected: null,
        },
      }),
      context(),
    );
    expect(outcome.draft?.payload).toMatchObject({
      affected: 'SOMENTE_EU',
      priority: 'BAIXA',
    });
  });

  it('asks when title or description is missing', () => {
    const outcome = applyAssistPolicy(
      decision({
        action: 'RASCUNHO_NOVO',
        draft: { ...vpnDraft, description: ' ' },
      }),
      context(),
    );
    expect(outcome.action).toBe('PERGUNTAR');
  });

  it('updates the open ticket on the same problem', () => {
    const outcome = applyAssistPolicy(
      decision({ action: 'RASCUNHO_NOVO', draft: slowNotebook }),
      context({ tickets: [ticket()] }),
    );
    expect(outcome.action).toBe('RASCUNHO_ATUALIZACAO');
    expect(outcome.draft).toMatchObject({
      kind: 'UPDATE',
      ticketNumber: 'INC-20311',
    });
  });

  it('reopens a recently resolved ticket on the same problem', () => {
    const outcome = applyAssistPolicy(
      decision({ action: 'RASCUNHO_NOVO', draft: slowNotebook }),
      context({
        tickets: [ticket({ status: 'RESOLVIDO', canReopen: true })],
      }),
    );
    expect(outcome.draft?.kind).toBe('REOPEN');
  });

  it.each([
    [
      'the employee said it is another problem',
      { distinctFromTickets: ['INC-20311'] },
      ticket(),
    ],
    [
      'the old ticket can no longer be reopened',
      {},
      ticket({ status: 'RESOLVIDO', canReopen: false }),
    ],
    [
      'the category is different',
      {},
      ticket({ category: 'SOFTWARE' }),
    ],
  ])('creates a new one when %s', (_case, overrides, existing) => {
    const outcome = applyAssistPolicy(
      decision({
        action: 'RASCUNHO_NOVO',
        draft: slowNotebook,
        ...overrides,
      }),
      context({ tickets: [existing] }),
    );
    expect(outcome.draft?.kind).toBe('CREATE');
  });
});

describe('existing ticket', () => {
  it('never reveals a ticket of someone else', () => {
    const outcome = applyAssistPolicy(
      decision({
        action: 'MOSTRAR_CHAMADO',
        ticketNumber: 'INC-20405',
        reply: 'O INC-20405 do Bruno está aberto.',
      }),
      context({ tickets: [ticket()] }),
    );
    expect(outcome.ticket).toBeNull();
    expect(outcome.reply).not.toContain('Bruno');
    expect(outcome.notes[0].rule).toBe('Privacidade');
  });

  it('offers an analyst when the ticket is overdue', () => {
    const outcome = applyAssistPolicy(
      decision({
        action: 'MOSTRAR_CHAMADO',
        ticketNumber: 'inc-20311',
      }),
      context({ tickets: [ticket({ overdue: true })] }),
    );
    expect(outcome.reply).toContain('há 6 dias');
    expect(outcome.reply).toContain('3 dias úteis');
    expect(outcome.options).toContain('Falar com um analista');
  });

  it('lets the employee choose among open tickets', () => {
    const tickets = [
      ticket(),
      ticket({ number: 'REQ-10442' }),
      ticket({ number: 'INC-20150', status: 'RESOLVIDO' }),
    ];
    const outcome = applyAssistPolicy(
      decision({ action: 'MOSTRAR_CHAMADO' }),
      context({ tickets }),
    );
    expect(outcome.tickets.map(({ number }) => number)).toEqual([
      'INC-20311',
      'REQ-10442',
    ]);
    expect(outcome.reply).toContain('2 chamados abertos');
  });

  it('shows the only open ticket directly', () => {
    const outcome = applyAssistPolicy(
      decision({ action: 'LISTAR_CHAMADOS' }),
      context({ tickets: [ticket()] }),
    );
    expect(outcome.ticket?.number).toBe('INC-20311');
  });

  it('offers an analyst when the updated ticket is overdue', () => {
    const update = decision({
      action: 'RASCUNHO_ATUALIZACAO',
      ticketNumber: 'INC-20311',
      updateText: 'Piorou',
    });
    const late = applyAssistPolicy(
      update,
      context({ tickets: [ticket({ overdue: true })] }),
    );
    expect(late.draft?.kind).toBe('UPDATE');
    expect(late.options).toContain('Falar com um analista');
    const onTime = applyAssistPolicy(
      update,
      context({ tickets: [ticket({ overdue: false })] }),
    );
    expect(onTime.options).toEqual([]);
  });

  it('asks which ticket to update when it is ambiguous', () => {
    const outcome = applyAssistPolicy(
      decision({
        action: 'RASCUNHO_ATUALIZACAO',
        updateText: 'Piorou',
      }),
      context({
        tickets: [ticket(), ticket({ number: 'INC-20298' })],
      }),
    );
    expect(outcome.tickets).toHaveLength(2);
    expect(outcome.draft).toBeNull();
  });

  it('refuses to reopen after seven days', () => {
    const outcome = applyAssistPolicy(
      decision({
        action: 'RASCUNHO_REABERTURA',
        ticketNumber: 'INC-20311',
        updateText: 'Voltou',
      }),
      context({ tickets: [ticket({ status: 'RESOLVIDO' })] }),
    );
    expect(outcome.action).toBe('PERGUNTAR');
    expect(outcome.draft).toBeNull();
  });
});

describe('confirmation', () => {
  const confirm = decision({ action: 'CONFIRMAR_RASCUNHO' });

  it('accepts a clear yes with a pending draft', () => {
    expect(
      applyAssistPolicy(
        confirm,
        context({ pendingDraft, message: 'Sim, pode criar' }),
      ).action,
    ).toBe('CONFIRMAR_RASCUNHO');
  });

  it('does nothing without a pending draft', () => {
    expect(
      applyAssistPolicy(confirm, context({ message: 'sim' })).action,
    ).toBe('RESPONDER');
  });

  it('asks again when the message is not a clear yes', () => {
    expect(
      applyAssistPolicy(
        confirm,
        context({
          pendingDraft,
          message: 'Sim, mas troque o título',
        }),
      ).action,
    ).toBe('PERGUNTAR');
  });

  it.each([
    ['Sim', true],
    ['pode criar', true],
    ['Está certo', true],
    ['não', false],
    ['sim, mas a prioridade é outra', false],
    ['pode mudar o título?', false],
    ['A VPN caiu de novo', false],
  ])('"%s" → %s', (message, expected) => {
    expect(isExplicitConfirmation(message)).toBe(expected);
  });
});

describe('sources', () => {
  it('drops an article the agent did not read', () => {
    const outcome = applyAssistPolicy(
      decision({ articleCodes: ['KB-001', 'KB-999'] }),
      context({ consultedArticleCodes: ['KB-001'] }),
    );
    expect(outcome.articleCodes).toEqual(['KB-001']);
    expect(outcome.notes[0].rule).toBe('Fonte não consultada');
  });
});
