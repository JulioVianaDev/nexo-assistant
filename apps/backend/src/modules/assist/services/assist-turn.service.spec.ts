import type {
  IAssistConversationEntity,
  IAssistDraftEntity,
} from '@global-types/entities/assist-conversation.entity-type';
import type { IEmployeeEntity } from '@global-types/entities/employee.entity-type';
import type { ITicketView } from '@global-types/entities/ticket.entity-type';
import { TicketServiceUnavailableError } from 'src/modules/ticket/domain/ticket.errors';
import { AssistAgentUnavailableError } from '../agent/assist-agent.contract';
import type { AssistDecision } from '../domain/assist-decision';
import { AssistTurnService } from './assist-turn.service';

const conversation = {
  id: 'c1',
  requesterId: 'ana',
  mode: 'AGENT',
  status: 'OPEN',
  ticketNumber: null,
} as IAssistConversationEntity;
const employee = {
  userId: 'ana',
  name: 'Ana Souza',
  department: 'Financeiro',
} as IEmployeeEntity;
const criticalTicket = {
  number: 'INC-1',
  title: 'Servidor fora do ar',
  description: 'Ninguém acessa.',
  priority: 'CRITICA',
  status: 'ABERTO',
} as ITicketView;

const decision: AssistDecision = {
  understanding: 'Dúvida',
  reason: 'Motivo',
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
  reply: 'Resposta',
  question: null,
  options: [],
};

function setup() {
  const repository = {
    getMessages: jest.fn().mockResolvedValue([]),
    getById: jest.fn().mockResolvedValue(conversation),
    addMessage: jest.fn(),
    update: jest.fn(),
    createDraft: jest.fn(),
  };
  const agent = { decide: jest.fn() };
  const tickets = { getAll: jest.fn().mockResolvedValue([]) };
  const drafts = {
    pendingOf: jest.fn().mockResolvedValue(null),
    execute: jest.fn(),
    successMessage: jest.fn().mockReturnValue('Pronto.'),
  };
  const transfers = {
    transfer: jest.fn().mockResolvedValue('Encaminhei.'),
  };
  const service = new AssistTurnService(
    repository as never,
    agent as never,
    tickets as never,
    { search: jest.fn().mockResolvedValue([]) } as never,
    drafts as never,
    transfers as never,
    { step: jest.fn() } as never,
    {
      getRuntime: jest.fn().mockResolvedValue({ minConfidence: 0.5 }),
    } as never,
  );
  const decides = (overrides: Partial<AssistDecision>) =>
    agent.decide.mockResolvedValue({
      decision: { ...decision, ...overrides },
      model: 'fake',
      usage: {
        inputTokens: 1,
        outputTokens: 1,
        cachedInputTokens: 0,
      },
    });
  return {
    service,
    repository,
    agent,
    tickets,
    drafts,
    transfers,
    decides,
  };
}

describe('AssistTurnService', () => {
  it('stores the reply with its decision trace', async () => {
    const { service, repository, decides } = setup();
    decides({});
    await service.answer(conversation, employee, 'Oi');
    expect(repository.addMessage).toHaveBeenCalledWith(
      expect.objectContaining({
        role: 'AGENT',
        content: 'Resposta',
        decision: expect.objectContaining({
          action: 'RESPONDER',
          confidence: 0.9,
          model: 'fake',
        }),
      }),
    );
  });

  it('discards the reply when an analyst took over meanwhile', async () => {
    const { service, repository, decides } = setup();
    decides({});
    repository.getById.mockResolvedValue({
      ...conversation,
      mode: 'ANALYST',
    });
    await service.answer(conversation, employee, 'Oi');
    expect(repository.addMessage).not.toHaveBeenCalled();
  });

  it('reaches an analyst on request without the model', async () => {
    const { service, agent, transfers } = setup();
    await service.answer(
      conversation,
      employee,
      'Falar com um analista',
    );
    expect(agent.decide).not.toHaveBeenCalled();
    expect(transfers.transfer).toHaveBeenCalledWith(
      conversation,
      'PEDIDO_DO_FUNCIONARIO',
      expect.any(String),
      null,
      null,
    );
  });

  it('offers a way out when the model is unavailable', async () => {
    const { service, repository, agent } = setup();
    agent.decide.mockRejectedValue(
      new AssistAgentUnavailableError(new Error('timeout')),
    );
    await service.answer(conversation, employee, 'Oi');
    expect(repository.addMessage.mock.calls[0][0].blocks).toEqual([
      {
        type: 'OPTIONS',
        options: ['Tentar de novo', 'Falar com um analista'],
      },
    ]);
  });

  it('drafts nothing while tickets cannot be checked', async () => {
    const { service, repository, tickets, agent } = setup();
    tickets.getAll.mockRejectedValue(
      new TicketServiceUnavailableError(),
    );
    agent.decide.mockImplementationOnce(async ({ lookups }) => {
      await lookups.getTickets().catch(() => null);
      return {
        decision: { ...decision, action: 'RASCUNHO_NOVO' },
        model: 'fake',
        usage: null,
      };
    });
    await service.answer(conversation, employee, 'VPN parou');
    // The model already waited for the retries; don't wait again.
    expect(tickets.getAll).toHaveBeenCalledTimes(1);
    expect(repository.createDraft).not.toHaveBeenCalled();
    const [{ decision: trace }] = repository.addMessage.mock.calls[0];
    expect(trace.steps[0]).toMatchObject({
      key: 'tickets',
      status: 'FAILED',
    });
  });

  it('calls an analyst right after a critical ticket is created', async () => {
    const { service, drafts, transfers } = setup();
    drafts.execute.mockResolvedValue(criticalTicket);
    await service.confirmDraft(conversation, employee, {
      id: 'd1',
      code: 381,
      kind: 'CREATE',
    } as IAssistDraftEntity);
    expect(transfers.transfer).toHaveBeenCalledWith(
      expect.objectContaining({ ticketNumber: 'INC-1' }),
      'CASO_CRITICO',
      expect.stringContaining('Servidor fora do ar'),
      'INC-1',
      null,
    );
  });
});
