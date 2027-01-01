import {
  Body,
  Controller,
  Get,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Post,
  Put,
  UseGuards,
} from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { JWTUserType } from '@global-types/entities/user.entity-type';
import { IGetAssistConversationResponse } from '@global-types/responses/assist-conversation.response';
import { RolesGuard } from 'src/modules/auth/guard/roles.guard';
import { JWTUser } from 'src/modules/auth/guard/user.decorator';
import {
  PostAssistMessageDto,
  PutAssistDraftDto,
} from '../dto/assist.dto';
import { AssistConversationService } from '../services/assist-conversation.service';

@Controller({ path: 'assist-conversations', version: '1' })
@ApiTags('Assist conversations')
@ApiBearerAuth('access-token')
@UseGuards(AuthGuard('jwt'), RolesGuard)
export class AssistConversationController {
  constructor(
    private readonly conversationService: AssistConversationService,
  ) {}

  @Get('current')
  async getCurrent(
    @JWTUser() user: JWTUserType,
  ): Promise<IGetAssistConversationResponse> {
    return this.conversationService.getCurrent(user.id);
  }

  /** Starts a new conversation after the previous one was closed. */
  @Post()
  async start(
    @JWTUser() user: JWTUserType,
  ): Promise<IGetAssistConversationResponse> {
    return this.conversationService.start(user.id);
  }

  @Post(':id/messages')
  @HttpCode(200)
  async sendMessage(
    @JWTUser() user: JWTUserType,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() payload: PostAssistMessageDto,
  ): Promise<IGetAssistConversationResponse> {
    return this.conversationService.sendMessage(
      user.id,
      id,
      payload.content,
    );
  }

  @Put(':id/drafts/:draftId')
  async editDraft(
    @JWTUser() user: JWTUserType,
    @Param('id', ParseUUIDPipe) id: string,
    @Param('draftId', ParseUUIDPipe) draftId: string,
    @Body() payload: PutAssistDraftDto,
  ): Promise<IGetAssistConversationResponse> {
    return this.conversationService.editDraft(
      user.id,
      id,
      draftId,
      payload,
    );
  }

  @Post(':id/drafts/:draftId/confirm')
  @HttpCode(200)
  async confirmDraft(
    @JWTUser() user: JWTUserType,
    @Param('id', ParseUUIDPipe) id: string,
    @Param('draftId', ParseUUIDPipe) draftId: string,
  ): Promise<IGetAssistConversationResponse> {
    return this.conversationService.confirmDraft(
      user.id,
      id,
      draftId,
    );
  }

  @Post(':id/drafts/:draftId/cancel')
  @HttpCode(200)
  async cancelDraft(
    @JWTUser() user: JWTUserType,
    @Param('id', ParseUUIDPipe) id: string,
    @Param('draftId', ParseUUIDPipe) draftId: string,
  ): Promise<IGetAssistConversationResponse> {
    return this.conversationService.cancelDraft(user.id, id, draftId);
  }
}
