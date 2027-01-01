import { Test, TestingModule } from '@nestjs/testing';
import { BadRequestException, ForbiddenException, NotFoundException, UnauthorizedException } from '@nestjs/common';
import { AuthService } from './auth.service';
import { REPOSITORY_TOKENS_MAIN } from 'src/infra/postgres-databases/main/repository-tokens';
import {
  createMockUserRepository,
  mockMainRepository,
} from 'src/test-utils/database-mock';
import {
  createMockJwtService,
  createMockConfigService,
  createMockTranslatorService,
} from 'src/test-utils/service-mock';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { BackendTranslatorService } from '../common/services/backend-translator.service';

describe('AuthService', () => {
  let service: AuthService;
  let userRepository: ReturnType<typeof createMockUserRepository>;
  let jwtService: ReturnType<typeof createMockJwtService>;
  let configService: ReturnType<typeof createMockConfigService>;
  let translator: ReturnType<typeof createMockTranslatorService>;

  const mockUser = {
    id: 'user-1',
    email: 'test@example.com',
    name: 'Test User',
    role: 'USER' as const,
    language: 'pt-BR',
    currentTenantViewId: 'tenant-1',
  };

  beforeEach(async () => {
    userRepository = createMockUserRepository();
    jwtService = createMockJwtService();
    configService = createMockConfigService();
    translator = createMockTranslatorService();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        { provide: JwtService, useValue: jwtService },
        { provide: ConfigService, useValue: configService },
        { provide: BackendTranslatorService, useValue: translator },
        mockMainRepository(REPOSITORY_TOKENS_MAIN.USER_REPOSITORY, userRepository),
      ],
    }).compile();

    service = module.get<AuthService>(AuthService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  // ── loginUser ──────────────────────────────────────────────────────

  describe('loginUser', () => {
    it('should return auth token when credentials are valid', async () => {
      userRepository.getUserByEmail.mockResolvedValue(mockUser);
      userRepository.comparePassword.mockResolvedValue(true);

      const result = await service.loginUser({
        email: 'test@example.com',
        password: 'correct-password',
      });

      expect(result).toHaveProperty('token', 'mock-jwt-token');
      expect(result).toHaveProperty('role', 'USER');
      expect(result).toHaveProperty('id', 'user-1');
      expect(result).toHaveProperty('email', 'test@example.com');
      expect(userRepository.getUserByEmail).toHaveBeenCalledWith('test@example.com');
      expect(userRepository.comparePassword).toHaveBeenCalledWith('user-1', 'correct-password');
    });

    it('should throw NotFoundException when user does not exist', async () => {
      userRepository.getUserByEmail.mockResolvedValue(null);

      await expect(
        service.loginUser({ email: 'unknown@example.com', password: 'any' }),
      ).rejects.toThrow(NotFoundException);
    });

    it('should refuse a deactivated account', async () => {
      userRepository.getUserByEmail.mockResolvedValue({
        ...mockUser,
        deletedAt: new Date(),
      });
      userRepository.comparePassword.mockResolvedValue(true);

      await expect(
        service.loginUser({ email: 'test@example.com', password: 'ok' }),
      ).rejects.toThrow(ForbiddenException);
    });

    it('should throw UnauthorizedException when password is invalid', async () => {
      userRepository.getUserByEmail.mockResolvedValue(mockUser);
      userRepository.comparePassword.mockResolvedValue(false);

      await expect(
        service.loginUser({ email: 'test@example.com', password: 'wrong' }),
      ).rejects.toThrow(UnauthorizedException);
    });

    it.each([
      ['demo account with demo login on', true, 'USER', true, true],
      ['demo account with demo login off', true, 'USER', false, false],
      ['regular account', false, 'USER', true, false],
      ['admin, even if flagged as demo', true, 'ADMIN', true, false],
    ])(
      'any password: %s',
      async (_case, isDemoAccount, role, demoLoginEnabled, accepted) => {
        userRepository.getUserByEmail.mockResolvedValue({ ...mockUser, role, isDemoAccount });
        userRepository.comparePassword.mockResolvedValue(false);
        configService.get.mockReturnValue(demoLoginEnabled as never);

        const login = service.loginUser({ email: mockUser.email, password: 'any' });

        if (accepted) {
          await expect(login).resolves.toHaveProperty('token');
        } else {
          await expect(login).rejects.toThrow(UnauthorizedException);
        }
      },
    );
  });

  describe('changePassword', () => {
    const data = { currentPassword: 'old', newPassword: 'new-password' };

    it('saves the new password and returns a new token', async () => {
      userRepository.getUserById.mockResolvedValue(mockUser);
      userRepository.comparePassword.mockResolvedValue(true);

      const result = await service.changePassword('user-1', data);

      expect(userRepository.setPassword).toHaveBeenCalledWith(
        'user-1',
        'new-password',
      );
      expect(result.token).toBe('mock-jwt-token');
    });

    it('answers 400, not 401, for a wrong current password', async () => {
      userRepository.getUserById.mockResolvedValue(mockUser);
      userRepository.comparePassword.mockResolvedValue(false);

      await expect(
        service.changePassword('user-1', data),
      ).rejects.toThrow(BadRequestException);
      expect(userRepository.setPassword).not.toHaveBeenCalled();
    });
  });
});
