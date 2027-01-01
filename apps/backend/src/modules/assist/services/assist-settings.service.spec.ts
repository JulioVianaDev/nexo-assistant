import {
  BadRequestException,
  ConflictException,
} from '@nestjs/common';
import type { IPutAssistAgentBodyRequest } from '@global-types/body-requests/assist-settings.body-request';
import type {
  IAssistAgentEntity,
  IAssistProviderKeyEntity,
} from '@global-types/entities/assist-settings.entity-type';
import { AssistAgentUnavailableError } from '../agent/assist-agent.contract';
import { AssistSettingsService } from './assist-settings.service';

const API_KEY = 'sk-test-1234567890-abcdWXYZ';
const agentData: IPutAssistAgentBodyRequest = {
  name: 'Agente',
  provider: 'ANTHROPIC',
  model: 'claude-opus-5-6',
  effort: 'MEDIUM',
  timeoutSeconds: 30,
  minConfidence: 70,
  sessionMessageLimit: 10,
  extraInstructions: '',
};

function setup({
  env = {},
  active = null,
}: {
  env?: Record<string, unknown>;
  active?: IAssistAgentEntity | null;
} = {}) {
  const keys: IAssistProviderKeyEntity[] = [];
  const repository = {
    getActiveAgent: jest.fn().mockResolvedValue(active),
    getAgentById: jest
      .fn()
      .mockResolvedValue({ ...agentData, id: 'a1' }),
    getAgents: jest.fn().mockResolvedValue([]),
    getKeys: jest.fn(async () => keys),
    saveKey: jest.fn(async (key) => void keys.push(key)),
    createAgent: jest.fn(async (data) => data),
    activateAgent: jest.fn(),
    deleteInactiveAgent: jest.fn().mockResolvedValue(true),
  };
  const agent = { decide: jest.fn() };
  const values: Record<string, unknown> = {
    'serviceDesk.settingsSecret': 'secret',
    ...env,
  };
  const create = (secret = 'secret') =>
    new AssistSettingsService(
      repository as never,
      agent as never,
      {} as never,
      { search: jest.fn() } as never,
      {
        get: (key: string) => values[key],
        getOrThrow: () => secret,
      } as never,
    );
  return { service: create(), create, repository, agent, keys };
}

describe('AssistSettingsService', () => {
  it('stores keys encrypted and returns only a hint', async () => {
    const { service, keys } = setup();
    const status = await service.saveKey('OPENAI', ` ${API_KEY} `);
    expect(status).toEqual({
      provider: 'OPENAI',
      keySource: 'PANEL',
      keyHint: 'WXYZ',
    });
    expect(keys[0].encryptedKey).not.toContain(API_KEY);
    expect(JSON.stringify(await service.getSettings())).not.toContain(
      API_KEY,
    );
  });

  it('prefers the panel key over the environment one', async () => {
    const { service } = setup({
      env: { 'ai.openaiApiKey': 'from-env' },
    });
    expect((await service.getRuntime()).apiKey).toBe('from-env');
    await service.saveKey('OPENAI', API_KEY);
    expect((await service.getRuntime()).apiKey).toBe(API_KEY);
  });

  it('asks for the key again when the secret changed', async () => {
    const { service, create } = setup();
    await service.saveKey('OPENAI', API_KEY);
    const [openai] = (await create('other').getSettings()).providers;
    expect(openai.keySource).toBeNull();
  });

  it('runs with the settings of the active agent', async () => {
    const { service } = setup({
      env: { 'ai.anthropicApiKey': 'k' },
      active: { ...agentData, id: 'a1' } as IAssistAgentEntity,
    });
    expect(await service.getRuntime()).toMatchObject({
      provider: 'ANTHROPIC',
      model: 'claude-opus-5-6',
      timeoutMs: 30000,
      minConfidence: 0.7,
      apiKey: 'k',
    });
    expect(await service.getSessionLimit()).toBe(10);
  });

  it('does not activate an agent whose provider has no key', async () => {
    const { service, repository } = setup();
    await expect(service.activateAgent('a1')).rejects.toThrow(
      BadRequestException,
    );
    expect(repository.activateAgent).not.toHaveBeenCalled();
  });

  it('never takes isActive from the request', async () => {
    const { service, repository } = setup();
    await service.createAgent({
      ...agentData,
      isActive: true,
    } as never);
    expect(repository.createAgent).toHaveBeenCalledWith(agentData);
  });

  it('keeps the agent in use from being deleted', async () => {
    const { service, repository } = setup();
    repository.deleteInactiveAgent.mockResolvedValue(false);
    await expect(service.deleteAgent('a1')).rejects.toThrow(
      ConflictException,
    );
  });

  it('reports a provider error in the test instead of failing', async () => {
    const { service, agent } = setup();
    agent.decide.mockRejectedValue(
      new AssistAgentUnavailableError(new Error('model not found')),
    );
    expect(await service.testAgent('a1', 'Oi')).toEqual({
      ok: false,
      error: 'model not found',
    });
  });
});
