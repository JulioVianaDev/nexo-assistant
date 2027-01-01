import {
  IsIn,
  IsInt,
  IsString,
  Matches,
  Max,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';
import { Exact } from '@global-types/helpers/exact';
import {
  ASSIST_AGENT_LIMITS,
  ASSIST_EFFORTS,
  ASSIST_PROVIDERS,
  AssistEffort,
  AssistProvider,
} from '@global-types/entities/assist-settings.entity-type';
import {
  IPostAssistAgentTestBodyRequest,
  IPutAssistAgentBodyRequest,
  IPutAssistProviderKeyBodyRequest,
} from '@global-types/body-requests/assist-settings.body-request';
import { ASSIST_MESSAGE_MAX_LENGTH } from '@global-types/body-requests/assist-conversation.body-request';

const NOT_BLANK = /\S/;

export class PutAssistAgentDto implements Exact<
  PutAssistAgentDto,
  IPutAssistAgentBodyRequest
> {
  @IsString()
  @Matches(NOT_BLANK)
  @MaxLength(80)
  name: string;

  @IsIn(ASSIST_PROVIDERS)
  provider: AssistProvider;

  @IsString()
  @Matches(/^\s*[\w.:/-]+\s*$/)
  @MaxLength(120)
  model: string;

  @IsIn(ASSIST_EFFORTS)
  effort: AssistEffort;

  @IsInt()
  @Min(ASSIST_AGENT_LIMITS.timeoutSeconds.min)
  @Max(ASSIST_AGENT_LIMITS.timeoutSeconds.max)
  timeoutSeconds: number;

  @IsInt()
  @Min(ASSIST_AGENT_LIMITS.minConfidence.min)
  @Max(ASSIST_AGENT_LIMITS.minConfidence.max)
  minConfidence: number;

  @IsInt()
  @Min(ASSIST_AGENT_LIMITS.sessionMessageLimit.min)
  @Max(ASSIST_AGENT_LIMITS.sessionMessageLimit.max)
  sessionMessageLimit: number;

  @IsString()
  @MaxLength(ASSIST_AGENT_LIMITS.extraInstructions.max)
  extraInstructions: string;
}

export class PutAssistProviderKeyDto implements Exact<
  PutAssistProviderKeyDto,
  IPutAssistProviderKeyBodyRequest
> {
  /** Goes into an HTTP header: visible ASCII only. */
  @IsString()
  @Matches(/^\s*[\x21-\x7e]+\s*$/)
  @MinLength(20)
  @MaxLength(400)
  apiKey: string;
}

export class PostAssistAgentTestDto implements Exact<
  PostAssistAgentTestDto,
  IPostAssistAgentTestBodyRequest
> {
  @IsString()
  @Matches(NOT_BLANK)
  @MaxLength(ASSIST_MESSAGE_MAX_LENGTH)
  content: string;
}
