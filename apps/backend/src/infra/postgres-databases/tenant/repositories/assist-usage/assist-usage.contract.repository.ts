import type { IGetAssistUsageParams } from '@global-types/params/assist-usage.params';
import type { IGetAssistUsageResponse } from '@global-types/responses/assist-usage.response';

export abstract class IAssistUsageContractRepository {
  abstract getUsage(
    params: IGetAssistUsageParams,
  ): Promise<IGetAssistUsageResponse>;
}
