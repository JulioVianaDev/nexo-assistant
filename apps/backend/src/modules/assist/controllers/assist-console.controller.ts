import {
  Body,
  Controller,
  Get,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { JWTUserType } from '@global-types/entities/user.entity-type';
import {
  IGetAllAssistConsoleConversationsResponse,
  IGetAssistConsoleConversationResponse,
  IGetAssistConsoleTicketsResponse,
} from '@global-types/responses/assist-conversation.response';
import { RolesGuard } from 'src/modules/auth/guard/roles.guard';
import { JWTUser } from 'src/modules/auth/guard/user.decorator';
import {
  GetAssistConsoleConversationsDto,
  PostAssistMessageDto,
} from '../dto/assist.dto';
import { AssistConsoleService } from '../services/assist-console.service';

@Controller({ path: 'assist-console/conversations', version: '1' })
@ApiTags('Assist console')
@ApiBearerAuth('access-token')
@UseGuards(AuthGuard('jwt'), RolesGuard)
export class AssistConsoleController {
  constructor(
    private readonly consoleService: AssistConsoleService,
  ) {}

  @Get()
  async getAll(
    @JWTUser() user: JWTUserType,
    @Query() params: GetAssistConsoleConversationsDto,
  ): Promise<IGetAllAssistConsoleConversationsResponse> {
    return this.consoleService.getAll(user.id, params);
  }

  @Get(':id')
  async getById(
    @JWTUser() user: JWTUserType,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<IGetAssistConsoleConversationResponse> {
    return this.consoleService.getById(user.id, id);
  }

  /** Tickets of the employee who owns the conversation. */
  @Get(':id/tickets')
  async getTickets(
    @JWTUser() user: JWTUserType,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<IGetAssistConsoleTicketsResponse> {
    return this.consoleService.getTickets(user.id, id);
  }

  @Post(':id/read')
  @HttpCode(200)
  async markAsRead(
    @JWTUser() user: JWTUserType,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<{ success: boolean }> {
    return this.consoleService.markAsRead(user.id, id);
  }

  @Post(':id/take-over')
  @HttpCode(200)
  async takeOver(
    @JWTUser() user: JWTUserType,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<IGetAssistConsoleConversationResponse> {
    return this.consoleService.takeOver(user.id, id);
  }

  @Post(':id/release')
  @HttpCode(200)
  async release(
    @JWTUser() user: JWTUserType,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<IGetAssistConsoleConversationResponse> {
    return this.consoleService.release(user.id, id);
  }

  @Post(':id/close')
  @HttpCode(200)
  async close(
    @JWTUser() user: JWTUserType,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<IGetAssistConsoleConversationResponse> {
    return this.consoleService.close(user.id, id);
  }

  @Post(':id/messages')
  @HttpCode(200)
  async sendMessage(
    @JWTUser() user: JWTUserType,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() payload: PostAssistMessageDto,
  ): Promise<IGetAssistConsoleConversationResponse> {
    return this.consoleService.sendMessage(
      user.id,
      id,
      payload.content,
    );
  }
}
