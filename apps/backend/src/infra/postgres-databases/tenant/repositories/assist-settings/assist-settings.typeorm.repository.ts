import { Inject, Injectable } from '@nestjs/common';
import { EntityManager } from 'typeorm';
import type { IPutAssistAgentBodyRequest } from '@global-types/body-requests/assist-settings.body-request';
import type {
  AssistProvider,
  IAssistAgentEntity,
  IAssistProviderKeyEntity,
} from '@global-types/entities/assist-settings.entity-type';
import { AssistAgentEntity } from '../../entities/assist-agent.entity';
import { AssistProviderKeyEntity } from '../../entities/assist-provider-key.entity';
import { TENANT_CONNECTION } from '../../tenant.module';
import { BaseTypeOrmRepository } from '../base.typeorm.repository';
import { IAssistSettingsContractRepository } from './assist-settings.contract.repository';

@Injectable()
export class AssistSettingsTypeOrmRepository
  extends BaseTypeOrmRepository
  implements IAssistSettingsContractRepository
{
  constructor(
    @Inject(TENANT_CONNECTION)
    entityManager: EntityManager | null,
  ) {
    super(entityManager);
  }

  private get agents() {
    return this.getManager().getRepository(AssistAgentEntity);
  }

  private get keys() {
    return this.getManager().getRepository(AssistProviderKeyEntity);
  }

  async getAgents(): Promise<IAssistAgentEntity[]> {
    return this.agents.find({ order: { createdAt: 'ASC' } });
  }

  async getAgentById(id: string): Promise<IAssistAgentEntity | null> {
    return this.agents.findOne({ where: { id } });
  }

  async getActiveAgent(): Promise<IAssistAgentEntity | null> {
    return this.agents.findOne({ where: { isActive: true } });
  }

  async createAgent(
    data: IPutAssistAgentBodyRequest,
  ): Promise<IAssistAgentEntity> {
    return this.agents.save(this.agents.create(data));
  }

  async updateAgent(
    id: string,
    data: IPutAssistAgentBodyRequest,
  ): Promise<void> {
    await this.agents.update(id, data);
  }

  async activateAgent(id: string): Promise<void> {
    await this.getManager().transaction(async (manager) => {
      const agents = manager.getRepository(AssistAgentEntity);
      await agents.update({ isActive: true }, { isActive: false });
      await agents.update(id, { isActive: true });
    });
  }

  async deleteInactiveAgent(id: string): Promise<boolean> {
    const result = await this.agents.delete({ id, isActive: false });
    return (result.affected ?? 0) > 0;
  }

  async getKeys(): Promise<IAssistProviderKeyEntity[]> {
    return this.keys.find();
  }

  async saveKey(
    data: Omit<IAssistProviderKeyEntity, 'updatedAt'>,
  ): Promise<void> {
    await this.keys.save(data);
  }

  async deleteKey(provider: AssistProvider): Promise<void> {
    await this.keys.delete({ provider });
  }
}
