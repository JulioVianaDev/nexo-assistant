import {
  IsIn,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
} from 'class-validator';
import { Exact } from '@global-types/helpers/exact';
import {
  ASSIST_MESSAGE_MAX_LENGTH,
  IPostAssistMessageBodyRequest,
  IPutAssistDraftBodyRequest,
} from '@global-types/body-requests/assist-conversation.body-request';
import {
  ASSIST_CONSOLE_FILTERS,
  AssistConsoleFilter,
  IGetAllAssistConsoleConversationsParams,
} from '@global-types/params/assist-console.params';
import {
  TICKET_AFFECTED,
  TICKET_CATEGORIES,
  TicketAffected,
  TicketCategory,
} from '@global-types/entities/ticket.entity-type';

export class PostAssistMessageDto implements Exact<
  PostAssistMessageDto,
  IPostAssistMessageBodyRequest
> {
  @IsString()
  @IsNotEmpty()
  @MaxLength(ASSIST_MESSAGE_MAX_LENGTH)
  content: string;
}

export class PutAssistDraftDto implements Exact<
  PutAssistDraftDto,
  IPutAssistDraftBodyRequest
> {
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  @MaxLength(160)
  title?: string;

  @IsOptional()
  @IsString()
  @IsNotEmpty()
  @MaxLength(ASSIST_MESSAGE_MAX_LENGTH)
  description?: string;

  @IsOptional()
  @IsIn(TICKET_CATEGORIES)
  category?: TicketCategory;

  @IsOptional()
  @IsIn(TICKET_AFFECTED)
  affected?: TicketAffected;

  @IsOptional()
  @IsString()
  @IsNotEmpty()
  @MaxLength(ASSIST_MESSAGE_MAX_LENGTH)
  updateText?: string;
}

export class GetAssistConsoleConversationsDto implements Exact<
  GetAssistConsoleConversationsDto,
  IGetAllAssistConsoleConversationsParams
> {
  @IsOptional()
  @IsInt()
  @Min(1)
  page?: number;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(100)
  pageSize?: number;

  @IsOptional()
  @IsIn(ASSIST_CONSOLE_FILTERS)
  filter?: AssistConsoleFilter;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  search?: string;
}
