import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
  NotFoundException,
  Inject,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import type { IPutPasswordBodyRequest } from '@global-types/body-requests/auth.body-request';
import { IAuthLoginResponse } from '@global-types/responses/auth.response';
import { REPOSITORY_TOKENS_MAIN } from 'src/infra/postgres-databases/main/repository-tokens';
import { IUserContractRepository } from 'src/infra/postgres-databases/main/repositories/user/user.contract.repository';
import { BackendTranslatorService } from '../common/services/backend-translator.service';
import { normalizeBackendAuthLocale } from '@global-types/backend-translations';

@Injectable()
export class AuthService {
  constructor(
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
    private readonly translator: BackendTranslatorService,
    @Inject(REPOSITORY_TOKENS_MAIN.USER_REPOSITORY)
    private readonly userRepository: IUserContractRepository,
  ) {}

  async loginUser(data: {
    email: string;
    password: string;
  }): Promise<IAuthLoginResponse> {
    // Nothing validates this body, and an undefined email would match anyone.
    const email = String(data.email ?? '').trim().toLowerCase();
    const password = String(data.password ?? '');

    const user = await this.userRepository.getUserByEmail(email);

    if (!user) {
      throw new NotFoundException(
        this.translator.authMessage('AUTH_LOGIN_USER_NOT_FOUND'),
      );
    }

    const isPasswordValid =
      this.acceptsAnyPassword(user) ||
      (await this.userRepository.comparePassword(user.id, password));

    if (!isPasswordValid) {
      throw new UnauthorizedException(
        this.translator.authMessage('AUTH_LOGIN_INVALID_PASSWORD'),
      );
    }
    if (user.deletedAt) {
      throw new ForbiddenException(
        this.translator.authMessage('AUTH_LOGIN_ACCOUNT_DISABLED'),
      );
    }
    return this.issueAuthToken(
      user.id,
      user.role,
      user.email,
      user.language,
      user.currentTenantViewId,
    );
  }

  async changePassword(
    userId: string,
    data: IPutPasswordBodyRequest,
  ): Promise<IAuthLoginResponse> {
    const user = await this.userRepository.getUserById(userId);
    if (!user) throw new NotFoundException('Usuário não encontrado.');
    const isCurrentValid =
      this.acceptsAnyPassword(user) ||
      (await this.userRepository.comparePassword(
        userId,
        data.currentPassword,
      ));
    if (!isCurrentValid) {
      // Not a 401: the session is fine and the client must not end it.
      throw new BadRequestException(
        this.translator.authMessage('AUTH_PASSWORD_CURRENT_INVALID'),
      );
    }
    await this.userRepository.setPassword(userId, data.newPassword);
    return this.issueAuthToken(
      user.id,
      user.role,
      user.email,
      user.language,
      user.currentTenantViewId,
    );
  }

  /** Seeded employees log in with any password, only while demo login is on. */
  private acceptsAnyPassword(user: {
    isDemoAccount?: boolean;
    role: string;
  }): boolean {
    return (
      user.isDemoAccount === true &&
      user.role !== 'ADMIN' &&
      this.configService.get<boolean>('serviceDesk.demoLoginEnabled') ===
        true
    );
  }

  private issueAuthToken(
    userId: string,
    role: IAuthLoginResponse['role'],
    email: string,
    language?: string | null,
    currentTenantViewId?: string | null,
  ): IAuthLoginResponse {
    const lang = normalizeBackendAuthLocale(language ?? undefined);
    const tenantId = currentTenantViewId || null;
    const token = this.jwtService.sign(
      {
        userId,
        role,
        language: lang,
        ...(tenantId ? { tenantId } : {}),
      },
      {
        secret: this.configService.get<string>('JWT_SECRET'),
        expiresIn: '7d',
      },
    );
    return {
      token,
      role,
      id: userId,
      email,
      tenantId,
    };
  }
}
