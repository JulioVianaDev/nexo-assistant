import { IsIn } from 'class-validator';
import { Exact } from '@global-types/helpers/exact';
import {
  ASSIST_USAGE_PERIODS,
  AssistUsagePeriod,
  IGetAssistUsageParams,
} from '@global-types/params/assist-usage.params';

export class GetAssistUsageDto implements Exact<
  GetAssistUsageDto,
  IGetAssistUsageParams
> {
  @IsIn(ASSIST_USAGE_PERIODS)
  days: AssistUsagePeriod;
}
