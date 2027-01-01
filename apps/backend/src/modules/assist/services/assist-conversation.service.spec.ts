import {
  ConflictException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import type { IAssistConversationEntity } from '@global-types/entities/assist-conversation.entity-type';
import { AssistConversationService } from './assist-conversation.service';

const HOUR_MS = 60 * 60 * 1000;

function setup(overrides: Partial<IAssistConversationEntity> = {}) {
  const conversation = {
    id: 'c1',
    requesterId: 'ana',
    mode: 'AGENT',
    status: 'OPEN',
    sessionMessageCount: 0,
    sessionStartedAt: new Date(),
    lastMessageAt: new Date(),
    ...overrides,
  } as IAssistConversationEntity;
  const repository = {
    getById: jest.fn().mockResolvedValue(conversation),
    acquireTurn: jest.fn().mockResolvedValue(true),
    releaseTurn: jest.fn(),
    update: jest.fn(),
    addMessage: jest.fn(),
    getMessages: jest.fn().mockResolvedValue([]),
    getDrafts: jest.fn().mockResolvedValue([]),
  };
  const turn = { answer: jest.fn() };
  const service = new AssistConversationService(
    repository as never,
    {
      requireEmployee: jest.fn().mockResolvedValue({ name: 'Ana' }),
    } as never,
    turn as never,
    {} as never,
    { conversationUpdated: jest.fn() } as never,
    { getSessionLimit: jest.fn().mockResolvedValue(30) } as never,
    { get: () => undefined } as never,
  );
  return { service, repository, turn };
}

describe('AssistConversationService.sendMessage', () => {
  it('hides conversations of other employees', async () => {
    const { service, turn } = setup();
    await expect(
      service.sendMessage('bruno', 'c1', 'Oi'),
    ).rejects.toThrow(NotFoundException);
    expect(turn.answer).not.toHaveBeenCalled();
  });

  it.each(['WAITING_ANALYST', 'ANALYST'] as const)(
    'keeps the agent silent while %s',
    async (mode) => {
      const { service, repository, turn } = setup({ mode });
      await service.sendMessage('ana', 'c1', 'Alguém aí?');
      expect(repository.addMessage).toHaveBeenCalledTimes(1);
      expect(turn.answer).not.toHaveBeenCalled();
    },
  );

  it('stops at 30 messages but still reaches an analyst', async () => {
    const { service, repository, turn } = setup({
      sessionMessageCount: 30,
    });
    await expect(
      service.sendMessage('ana', 'c1', 'Mais uma'),
    ).rejects.toThrow(ForbiddenException);
    expect(repository.releaseTurn).toHaveBeenCalled();
    await service.sendMessage('ana', 'c1', 'Falar com um analista');
    expect(turn.answer).toHaveBeenCalledTimes(1);
  });

  it('starts a new session after some idle hours', async () => {
    const { service, repository } = setup({
      sessionMessageCount: 30,
      lastMessageAt: new Date(Date.now() - 5 * HOUR_MS),
    });
    await service.sendMessage('ana', 'c1', 'Voltei');
    expect(repository.update).toHaveBeenCalledWith(
      'c1',
      expect.objectContaining({ sessionMessageCount: 1 }),
    );
  });

  it('handles one message at a time', async () => {
    const { service, repository, turn } = setup();
    repository.acquireTurn.mockResolvedValue(false);
    await expect(
      service.sendMessage('ana', 'c1', 'Oi'),
    ).rejects.toThrow(ConflictException);
    expect(turn.answer).not.toHaveBeenCalled();
  });

  it('refuses messages in a closed conversation', async () => {
    const { service } = setup({ status: 'CLOSED' });
    await expect(
      service.sendMessage('ana', 'c1', 'Oi'),
    ).rejects.toThrow(ConflictException);
  });
});
