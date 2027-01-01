import {
  Body,
  Controller,
  Headers,
  Post,
  Put,
  UseGuards,
} from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { ApiBearerAuth } from '@nestjs/swagger';
import { JWTUserType } from '@global-types/entities/user.entity-type';
import { PutPasswordDto } from './dto/auth.dto';
import { JWTUser } from './guard/user.decorator';
import { AuthService } from './auth.service';
import { SocketService } from '../socket/socket.service';
import { IAuthLoginResponse } from '@global-types/responses/auth.response';

@Controller({ path: 'auth', version: '1' })
export class AuthController {
  constructor(
    private readonly authService: AuthService,
    private readonly socketService: SocketService,
  ) {}

  private bindAuthenticatedSocket(
    socketId: string | undefined,
    auth: { id: string; role: string },
  ) {
    this.socketService.bindAuthenticatedSessionBySocketIdentifier(socketId, {
      userId: auth.id,
      role: auth.role,
    });
  }

  @Post('login')
  async loginUser(
    @Body() body: { email: string; password: string },
    @Headers('x-socket-id') socketId?: string,
  ): Promise<IAuthLoginResponse> {
    const auth = await this.authService.loginUser(body);
    this.bindAuthenticatedSocket(socketId, auth);
    return auth;
  }

  /** Own password. The answer carries a new token: the old ones end. */
  @Put('password')
  @ApiBearerAuth('access-token')
  @UseGuards(AuthGuard('jwt'))
  async changePassword(
    @JWTUser() user: JWTUserType,
    @Body() body: PutPasswordDto,
  ): Promise<IAuthLoginResponse> {
    return this.authService.changePassword(user.id, body);
  }
}
