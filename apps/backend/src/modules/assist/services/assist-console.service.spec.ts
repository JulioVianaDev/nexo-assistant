import {
  ConflictException,
  ForbiddenException,
  ServiceUnavailableException,
} from '@nestjs/common';
import type { IAssistConversationEntity } from '@global-types/entities/assist-conversation.entity-type';
import { TicketServiceUnavailableError } from 'src/modules/ticket/domain/ticket.errors';
import { AssistConsoleService } from './assist-console.service';

const rafael = {
  userId: 'rafael',
  name: 'Rafael Lima',
  supportTeam: 'Suporte N2',
};

function setup(overrides: Partial<IAssistConversationEntity> = {}) {
  const conversation = {
    id: 'c1',
    requesterId: 'ana',
    mode: 'WAITING_ANALYST',
    status: 'OPEN',
    analystId: null,
    ticketNumber: null,
    ...overrides,
  } as IAssistConversationEntity;
  const repository = {
    getById: jest.fn().mockResolvedValue(conversation),
    getAttendedBy: jest.fn().mockResolvedValue([conversation]),
    updateIf: jest.fn().mockResolvedValue(true),
    addMessage: jest.fn(),
  };
  const employees = {
    requireAnalyst: jest.fn().mockResolvedValue(rafael),
    requireEmployee: jest.fn().mockResolvedValue({ name: 'Ana' }),
  };
  const tickets = {
    getAll: jest.fn(),
    getByNumber: jest.fn(),
    assign: jest.fn(),
  };
  const service = new AssistConsoleService(
    repository as never,
    employees as never,
    { view: jest.fn().mockResolvedValue({}) } as never,
    tickets as never,
    { conversationUpdated: jest.fn() } as never,
  );
  return { service, repository, employees, tickets };
}

describe('AssistConsoleService', () => {
  it('is closed to employees', async () => {
    const { service, repository, employees } = setup();
    employees.requireAnalyst.mockRejectedValue(
      new ForbiddenException(),
    );
    await expect(service.getById('ana', 'c1')).rejects.toThrow(
      ForbiddenException,
    );
    expect(repository.getById).not.toHaveBeenCalled();
  });

  it('gives the conversation to the first analyst only', async () => {
    const { service, repository } = setup();
    await service.takeOver('rafael', 'c1');
    expect(repository.updateIf).toHaveBeenCalledWith(
      'c1',
      { mode: 'WAITING_ANALYST', status: 'OPEN', analystId: null },
      expect.objectContaining({
        mode: 'ANALYST',
        analystId: 'rafael',
      }),
    );
    repository.updateIf.mockResolvedValue(false);
    await expect(service.takeOver('marina', 'c1')).rejects.toThrow(
      ConflictException,
    );
  });

  it('puts the conversations of a deactivated analyst back in line', async () => {
    const { service, repository } = setup({
      mode: 'ANALYST',
      analystId: 'rafael',
    });
    await service.requeueAllFrom('rafael');
    expect(repository.updateIf).toHaveBeenCalledWith(
      'c1',
      { mode: 'ANALYST', status: 'OPEN', analystId: 'rafael' },
      expect.objectContaining({
        mode: 'WAITING_ANALYST',
        analystId: null,
      }),
    );
    expect(repository.addMessage).toHaveBeenCalledTimes(1);
  });

  it('takes over even when the ticket service is down', async () => {
    const { service, tickets } = setup({ ticketNumber: 'INC-1' });
    tickets.getByNumber.mockRejectedValue(
      new TicketServiceUnavailableError(),
    );
    await expect(
      service.takeOver('rafael', 'c1'),
    ).resolves.toBeDefined();
  });

  it('answers only after taking over', async () => {
    const { service, repository } = setup();
    await expect(
      service.sendMessage('rafael', 'c1', 'Oi'),
    ).rejects.toThrow(ConflictException);
    expect(repository.addMessage).not.toHaveBeenCalled();
  });

  it('returns to the agent with a fresh session', async () => {
    const { service, repository } = setup({
      mode: 'ANALYST',
      analystId: 'rafael',
    });
    await service.release('rafael', 'c1');
    expect(repository.updateIf).toHaveBeenCalledWith(
      'c1',
      { mode: 'ANALYST', status: 'OPEN', analystId: 'rafael' },
      expect.objectContaining({
        mode: 'AGENT',
        sessionMessageCount: 0,
      }),
    );
  });

  it('explains when tickets cannot be loaded', async () => {
    const { service, tickets } = setup();
    tickets.getAll.mockRejectedValue(
      new TicketServiceUnavailableError(),
    );
    await expect(service.getTickets('rafael', 'c1')).rejects.toThrow(
      ServiceUnavailableException,
    );
  });
});
