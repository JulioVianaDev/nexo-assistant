import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import type { IGetAssistUsageResponse } from '@global-types/responses/assist-usage.response';
import { Role } from 'src/infra/postgres-databases/main/entities/enums';
import { Roles } from 'src/modules/auth/guard/roles.decorator';
import { RolesGuard } from 'src/modules/auth/guard/roles.guard';
import { GetAssistUsageDto } from '../dto/assist-usage.dto';
import { AssistUsageService } from '../services/assist-usage.service';

/** Numbers only: no message or name of an employee leaves here. */
@Controller({ path: 'assist-usage', version: '1' })
@ApiTags('Assist usage')
@ApiBearerAuth('access-token')
@UseGuards(AuthGuard('jwt'), RolesGuard)
@Roles(Role.ADMIN)
export class AssistUsageController {
  constructor(private readonly usageService: AssistUsageService) {}

  @Get()
  async getUsage(
    @Query() params: GetAssistUsageDto,
  ): Promise<IGetAssistUsageResponse> {
    return this.usageService.getUsage(params);
  }
}
