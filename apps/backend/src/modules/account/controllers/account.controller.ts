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
import type { IAccountEntity } from '@global-types/entities/account.entity-type';
import { JWTUserType } from '@global-types/entities/user.entity-type';
import type { IGetAllAccountsResponse } from '@global-types/responses/account.response';
import { Role } from 'src/infra/postgres-databases/main/entities/enums';
import { Roles } from 'src/modules/auth/guard/roles.decorator';
import { RolesGuard } from 'src/modules/auth/guard/roles.guard';
import { JWTUser } from 'src/modules/auth/guard/user.decorator';
import { PostAccountDto, PutAccountPasswordDto } from '../dto/account.dto';
import { AccountService } from '../services/account.service';

/** People who can log in. Administrators only. */
@Controller({ path: 'accounts', version: '1' })
@ApiTags('Accounts')
@ApiBearerAuth('access-token')
@UseGuards(AuthGuard('jwt'), RolesGuard)
@Roles(Role.ADMIN)
export class AccountController {
  constructor(private readonly accountService: AccountService) {}

  @Get()
  async getAll(): Promise<IGetAllAccountsResponse> {
    return this.accountService.getAll();
  }

  @Post()
  async create(
    @JWTUser() user: JWTUserType,
    @Body() payload: PostAccountDto,
  ): Promise<IAccountEntity> {
    return this.accountService.create(user.id, payload);
  }

  @Put(':id/password')
  async resetPassword(
    @JWTUser() user: JWTUserType,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() payload: PutAccountPasswordDto,
  ): Promise<{ success: boolean }> {
    return this.accountService.resetPassword(
      user.id,
      id,
      payload.password,
    );
  }

  @Post(':id/deactivate')
  @HttpCode(200)
  async deactivate(
    @JWTUser() user: JWTUserType,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<{ success: boolean }> {
    return this.accountService.deactivate(user.id, id);
  }

  @Post(':id/activate')
  @HttpCode(200)
  async activate(
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<{ success: boolean }> {
    return this.accountService.activate(id);
  }
}
