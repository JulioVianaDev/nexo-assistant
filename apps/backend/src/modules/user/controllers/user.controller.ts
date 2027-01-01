import { Controller, Get, Param, UseGuards } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { JWTUserType } from '@global-types/entities/user.entity-type';
import { GetUserByIdResponse } from '@global-types/responses/user.response';
import { JWTUser } from 'src/modules/auth/guard/user.decorator';
import { UserService } from '../services/user.service';

@Controller({ path: 'users', version: '1' })
@ApiTags('Users')
@ApiBearerAuth('access-token')
@UseGuards(AuthGuard('jwt'))
export class UserController {
  constructor(private readonly userService: UserService) {}

  @Get(':id')
  async getUserById(
    @JWTUser() user: JWTUserType,
    @Param('id') id: string,
  ): Promise<GetUserByIdResponse> {
    return this.userService.getUserByIdAs(user, id);
  }
}
