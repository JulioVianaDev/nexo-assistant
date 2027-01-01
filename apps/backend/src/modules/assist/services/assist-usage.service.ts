import { Inject, Injectable } from '@nestjs/common';
import type { IGetAssistUsageParams } from '@global-types/params/assist-usage.params';
import type { IGetAssistUsageResponse } from '@global-types/responses/assist-usage.response';
import { REPOSITORY_TOKENS_TENANT } from 'src/infra/postgres-databases/tenant/repository-tokens';
import { IAssistUsageContractRepository } from 'src/infra/postgres-databases/tenant/repositories/assist-usage/assist-usage.contract.repository';

@Injectable()
export class AssistUsageService {
  constructor(
    @Inject(REPOSITORY_TOKENS_TENANT.ASSIST_USAGE_REPOSITORY)
    private readonly usageRepository: IAssistUsageContractRepository,
  ) {}

  async getUsage(
    params: IGetAssistUsageParams,
  ): Promise<IGetAssistUsageResponse> {
    return this.usageRepository.getUsage(params);
  }
}
