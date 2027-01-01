import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  ParseEnumPipe,
  ParseUUIDPipe,
  Post,
  Put,
  UseGuards,
} from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import type {
  AssistProvider,
  IAssistAgentEntity,
  IAssistProviderStatus,
} from '@global-types/entities/assist-settings.entity-type';
import type {
  IGetAssistProviderModelsResponse,
  IGetAssistSettingsResponse,
  IPostAssistAgentTestResponse,
} from '@global-types/responses/assist-settings.response';
import { Role } from 'src/infra/postgres-databases/main/entities/enums';
import { Roles } from 'src/modules/auth/guard/roles.decorator';
import { RolesGuard } from 'src/modules/auth/guard/roles.guard';
import {
  PostAssistAgentTestDto,
  PutAssistAgentDto,
  PutAssistProviderKeyDto,
} from '../dto/assist-settings.dto';
import { AssistSettingsService } from '../services/assist-settings.service';

const providerPipe = new ParseEnumPipe({
  OPENAI: 'OPENAI',
  ANTHROPIC: 'ANTHROPIC',
} satisfies Record<AssistProvider, AssistProvider>);

/** Agents and model providers. Administrators only: keys cost money. */
@Controller({ path: 'assist-settings', version: '1' })
@ApiTags('Assist settings')
@ApiBearerAuth('access-token')
@UseGuards(AuthGuard('jwt'), RolesGuard)
@Roles(Role.ADMIN)
export class AssistSettingsController {
  constructor(
    private readonly settingsService: AssistSettingsService,
  ) {}

  @Get()
  async getSettings(): Promise<IGetAssistSettingsResponse> {
    return this.settingsService.getSettings();
  }

  @Post('agents')
  async createAgent(
    @Body() payload: PutAssistAgentDto,
  ): Promise<IAssistAgentEntity> {
    return this.settingsService.createAgent(payload);
  }

  @Put('agents/:id')
  async updateAgent(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() payload: PutAssistAgentDto,
  ): Promise<IAssistAgentEntity> {
    return this.settingsService.updateAgent(id, payload);
  }

  @Delete('agents/:id')
  async deleteAgent(
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<{ success: boolean }> {
    return this.settingsService.deleteAgent(id);
  }

  @Post('agents/:id/activate')
  @HttpCode(200)
  async activateAgent(
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<IAssistAgentEntity> {
    return this.settingsService.activateAgent(id);
  }

  /** Calls the provider for real, so it costs tokens. */
  @Post('agents/:id/test')
  @HttpCode(200)
  async testAgent(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() payload: PostAssistAgentTestDto,
  ): Promise<IPostAssistAgentTestResponse> {
    return this.settingsService.testAgent(id, payload.content);
  }

  @Get('providers/:provider/models')
  async listModels(
    @Param('provider', providerPipe) provider: AssistProvider,
  ): Promise<IGetAssistProviderModelsResponse> {
    return this.settingsService.listModels(provider);
  }

  @Put('providers/:provider/key')
  async saveKey(
    @Param('provider', providerPipe) provider: AssistProvider,
    @Body() payload: PutAssistProviderKeyDto,
  ): Promise<IAssistProviderStatus> {
    return this.settingsService.saveKey(provider, payload.apiKey);
  }

  @Delete('providers/:provider/key')
  async deleteKey(
    @Param('provider', providerPipe) provider: AssistProvider,
  ): Promise<IAssistProviderStatus> {
    return this.settingsService.deleteKey(provider);
  }
}
