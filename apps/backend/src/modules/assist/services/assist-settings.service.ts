import {
  BadGatewayException,
  BadRequestException,
  ConflictException,
  Inject,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  ASSIST_AGENT_LIMITS,
  ASSIST_EFFORTS,
  ASSIST_PROVIDERS,
  AssistEffort,
  AssistProvider,
  IAssistAgentEntity,
  IAssistProviderKeyEntity,
  IAssistProviderStatus,
} from '@global-types/entities/assist-settings.entity-type';
import type { IPutAssistAgentBodyRequest } from '@global-types/body-requests/assist-settings.body-request';
import type {
  IGetAssistProviderModelsResponse,
  IGetAssistSettingsResponse,
  IPostAssistAgentTestResponse,
} from '@global-types/responses/assist-settings.response';
import { REPOSITORY_TOKENS_TENANT } from 'src/infra/postgres-databases/tenant/repository-tokens';
import { IAssistSettingsContractRepository } from 'src/infra/postgres-databases/tenant/repositories/assist-settings/assist-settings.contract.repository';
import { SecretCipher } from 'src/modules/common/helpers/secret-cipher';
import { HelpCenterService } from 'src/modules/help-center/services/help-center.service';
import {
  AssistAgentRuntime,
  AssistAgentUnavailableError,
  IAssistAgentContract,
} from '../agent/assist-agent.contract';
import {
  AssistModelCatalog,
  ProviderHttpError,
} from '../agent/assist-model.catalog';

const KEY_HINT_LENGTH = 4;
const MAX_ERROR_LENGTH = 300;

/** Agent used until one is saved in the panel. Also the first seeded one. */
export function defaultAssistAgent(
  config: ConfigService,
): IPutAssistAgentBodyRequest {
  const get = <T>(key: string) => config.get<T>(`serviceDesk.${key}`);
  const provider = get<string>('agentProvider')?.toUpperCase();
  const effort = get<string>('agentEffort')?.toUpperCase();
  const { min, max } = ASSIST_AGENT_LIMITS.timeoutSeconds;
  const timeout = Math.round(
    (get<number>('agentTimeoutMs') ?? 45000) / 1000,
  );
  return {
    name: 'Nexo Assist',
    provider: ASSIST_PROVIDERS.includes(provider as AssistProvider)
      ? (provider as AssistProvider)
      : 'OPENAI',
    model: get<string>('agentModel') ?? 'gpt-6.2-sol',
    effort: ASSIST_EFFORTS.includes(effort as AssistEffort)
      ? (effort as AssistEffort)
      : 'LOW',
    timeoutSeconds: Math.min(max, Math.max(min, timeout)),
    minConfidence: 50,
    sessionMessageLimit: get<number>('sessionMessageLimit') ?? 30,
    extraInstructions: '',
  };
}

/** Agents, model providers and their keys. */
@Injectable()
export class AssistSettingsService {
  private readonly logger = new Logger(AssistSettingsService.name);
  private readonly cipher: SecretCipher;

  constructor(
    @Inject(REPOSITORY_TOKENS_TENANT.ASSIST_SETTINGS_REPOSITORY)
    private readonly repository: IAssistSettingsContractRepository,
    private readonly agent: IAssistAgentContract,
    private readonly models: AssistModelCatalog,
    private readonly helpCenter: HelpCenterService,
    private readonly config: ConfigService,
  ) {
    this.cipher = new SecretCipher(
      config.getOrThrow<string>('serviceDesk.settingsSecret'),
      'assist-provider-keys',
    );
  }

  /** What answers the employees right now, key included. Backend only. */
  async getRuntime(): Promise<AssistAgentRuntime> {
    const agent = await this.repository.getActiveAgent();
    return this.toRuntime(agent ?? defaultAssistAgent(this.config));
  }

  async getSessionLimit(): Promise<number> {
    const agent = await this.repository.getActiveAgent();
    return (agent ?? defaultAssistAgent(this.config))
      .sessionMessageLimit;
  }

  async getSettings(): Promise<IGetAssistSettingsResponse> {
    const [agents, keys] = await Promise.all([
      this.repository.getAgents(),
      this.repository.getKeys(),
    ]);
    return {
      agents,
      providers: ASSIST_PROVIDERS.map((provider) =>
        this.providerStatus(provider, keys),
      ),
    };
  }

  async createAgent(
    data: IPutAssistAgentBodyRequest,
  ): Promise<IAssistAgentEntity> {
    return this.repository.createAgent(pickAgent(data));
  }

  async updateAgent(
    id: string,
    data: IPutAssistAgentBodyRequest,
  ): Promise<IAssistAgentEntity> {
    await this.requireAgent(id);
    await this.repository.updateAgent(id, pickAgent(data));
    return this.requireAgent(id);
  }

  async activateAgent(id: string): Promise<IAssistAgentEntity> {
    const agent = await this.requireAgent(id);
    if (!(await this.findKey(agent.provider))) {
      throw new BadRequestException(
        'Cadastre a chave do provedor antes de ativar este agente.',
      );
    }
    await this.repository.activateAgent(id);
    return this.requireAgent(id);
  }

  async deleteAgent(id: string): Promise<{ success: boolean }> {
    await this.requireAgent(id);
    if (!(await this.repository.deleteInactiveAgent(id))) {
      throw new ConflictException(
        'Este agente está em uso. Ative outro antes de excluir.',
      );
    }
    return { success: true };
  }

  async saveKey(
    provider: AssistProvider,
    rawKey: string,
  ): Promise<IAssistProviderStatus> {
    const apiKey = rawKey.trim();
    await this.repository.saveKey({
      provider,
      encryptedKey: this.cipher.encrypt(apiKey),
      keyHint: apiKey.slice(-KEY_HINT_LENGTH),
    });
    return this.providerStatus(
      provider,
      await this.repository.getKeys(),
    );
  }

  async deleteKey(
    provider: AssistProvider,
  ): Promise<IAssistProviderStatus> {
    await this.repository.deleteKey(provider);
    return this.providerStatus(provider, []);
  }

  async listModels(
    provider: AssistProvider,
  ): Promise<IGetAssistProviderModelsResponse> {
    const apiKey = await this.findKey(provider);
    if (!apiKey) {
      throw new BadRequestException(
        'Cadastre a chave deste provedor primeiro.',
      );
    }
    try {
      return {
        models: await this.models.listModels(provider, apiKey),
      };
    } catch (error) {
      const status =
        error instanceof ProviderHttpError ? error.status : null;
      this.logger.warn(
        `Could not list ${provider} models: ${error instanceof Error ? error.message : String(error)}`,
      );
      if (status === 401 || status === 403) {
        throw new BadRequestException(
          'O provedor recusou esta chave.',
        );
      }
      throw new BadGatewayException(
        'O provedor não respondeu. Tente de novo.',
      );
    }
  }

  /** One real decision, with no employee and nothing written. */
  async testAgent(
    id: string,
    message: string,
  ): Promise<IPostAssistAgentTestResponse> {
    const runtime = await this.toRuntime(await this.requireAgent(id));
    const startedAt = Date.now();
    try {
      const { decision, model, usage } = await this.agent.decide({
        runtime,
        history: [],
        context: {
          agora: new Date().toLocaleString('pt-BR'),
          funcionario: { nome: 'Teste do painel' },
          chamado_em_foco: null,
          rascunho_pendente: null,
        },
        message,
        lookups: {
          getTickets: async () => [],
          searchArticles: (query) => this.helpCenter.search(query),
        },
      });
      return {
        ok: true,
        action: decision.action,
        reply: decision.question?.trim() || decision.reply,
        confidence: decision.confidence,
        model,
        latencyMs: Date.now() - startedAt,
        totalTokens: usage.inputTokens + usage.outputTokens,
      };
    } catch (error) {
      if (!(error instanceof AssistAgentUnavailableError))
        throw error;
      const { cause } = error;
      return {
        ok: false,
        error: (cause instanceof Error
          ? cause.message
          : String(cause)
        ).slice(0, MAX_ERROR_LENGTH),
      };
    }
  }

  private async toRuntime(
    agent: IPutAssistAgentBodyRequest,
  ): Promise<AssistAgentRuntime> {
    return {
      provider: agent.provider,
      model: agent.model,
      effort: agent.effort,
      timeoutMs: agent.timeoutSeconds * 1000,
      minConfidence: agent.minConfidence / 100,
      extraInstructions: agent.extraInstructions,
      apiKey: await this.findKey(agent.provider),
    };
  }

  private async requireAgent(
    id: string,
  ): Promise<IAssistAgentEntity> {
    const agent = await this.repository.getAgentById(id);
    if (!agent) throw new NotFoundException('Agente não encontrado.');
    return agent;
  }

  private async findKey(
    provider: AssistProvider,
  ): Promise<string | null> {
    return this.resolveKey(provider, await this.repository.getKeys())
      .apiKey;
  }

  private providerStatus(
    provider: AssistProvider,
    keys: IAssistProviderKeyEntity[],
  ): IAssistProviderStatus {
    const { source, hint } = this.resolveKey(provider, keys);
    return { provider, keySource: source, keyHint: hint };
  }

  /** A key saved in the panel wins over the one in the environment. */
  private resolveKey(
    provider: AssistProvider,
    keys: IAssistProviderKeyEntity[],
  ): {
    apiKey: string | null;
    source: IAssistProviderStatus['keySource'];
    hint: string | null;
  } {
    const saved = keys.find((key) => key.provider === provider);
    if (saved) {
      try {
        return {
          apiKey: this.cipher.decrypt(saved.encryptedKey),
          source: 'PANEL',
          hint: saved.keyHint,
        };
      } catch {
        this.logger.error(
          `Saved ${provider} key cannot be read; was the encryption secret changed?`,
        );
      }
    }
    const fromEnv = this.config.get<string>(
      provider === 'ANTHROPIC'
        ? 'ai.anthropicApiKey'
        : 'ai.openaiApiKey',
    );
    return fromEnv
      ? { apiKey: fromEnv, source: 'ENV', hint: null }
      : { apiKey: null, source: null, hint: null };
  }
}

/** The body is not whitelisted: `isActive` must not come from it. */
function pickAgent(
  data: IPutAssistAgentBodyRequest,
): IPutAssistAgentBodyRequest {
  return {
    name: data.name.trim(),
    provider: data.provider,
    model: data.model.trim(),
    effort: data.effort,
    timeoutSeconds: data.timeoutSeconds,
    minConfidence: data.minConfidence,
    sessionMessageLimit: data.sessionMessageLimit,
    extraInstructions: data.extraInstructions.trim(),
  };
}
