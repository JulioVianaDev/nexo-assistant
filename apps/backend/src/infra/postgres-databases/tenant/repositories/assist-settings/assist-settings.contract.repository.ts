import type { IPutAssistAgentBodyRequest } from '@global-types/body-requests/assist-settings.body-request';
import type {
  AssistProvider,
  IAssistAgentEntity,
  IAssistProviderKeyEntity,
} from '@global-types/entities/assist-settings.entity-type';

export abstract class IAssistSettingsContractRepository {
  abstract getAgents(): Promise<IAssistAgentEntity[]>;
  abstract getAgentById(
    id: string,
  ): Promise<IAssistAgentEntity | null>;
  abstract getActiveAgent(): Promise<IAssistAgentEntity | null>;
  abstract createAgent(
    data: IPutAssistAgentBodyRequest,
  ): Promise<IAssistAgentEntity>;
  abstract updateAgent(
    id: string,
    data: IPutAssistAgentBodyRequest,
  ): Promise<void>;
  /** Makes this the only active agent. */
  abstract activateAgent(id: string): Promise<void>;
  /** Deletes unless active; false when nothing was deleted. */
  abstract deleteInactiveAgent(id: string): Promise<boolean>;

  abstract getKeys(): Promise<IAssistProviderKeyEntity[]>;
  abstract saveKey(
    data: Omit<IAssistProviderKeyEntity, 'updatedAt'>,
  ): Promise<void>;
  abstract deleteKey(provider: AssistProvider): Promise<void>;
}
