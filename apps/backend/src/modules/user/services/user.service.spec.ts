import { Test, TestingModule } from '@nestjs/testing';
import { ForbiddenException } from '@nestjs/common';
import { UserService } from './user.service';
import { REPOSITORY_TOKENS_MAIN } from 'src/infra/postgres-databases/main/repository-tokens';
import {
  createMockUserRepository,
  mockMainRepository,
} from 'src/test-utils/database-mock';

describe('UserService', () => {
  let service: UserService;
  let userRepository: ReturnType<typeof createMockUserRepository>;

  const mockUser = {
    id: 'user-1',
    email: 'test@example.com',
    name: 'Test User',
    role: 'USER' as const,
  };

  beforeEach(async () => {
    userRepository = createMockUserRepository();
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        UserService,
        mockMainRepository(
          REPOSITORY_TOKENS_MAIN.USER_REPOSITORY,
          userRepository,
        ),
      ],
    }).compile();
    service = module.get<UserService>(UserService);
  });

  it('should delegate createUser to the repository', async () => {
    const data = { email: 'a@b.com', name: 'A', password: '123' };
    userRepository.createUser.mockResolvedValue({ ...mockUser, ...data });

    const result = await service.createUser(data);

    expect(userRepository.createUser).toHaveBeenCalledWith(data);
    expect(result?.email).toBe('a@b.com');
  });

  describe('getUserByIdAs', () => {
    it('should let a person read their own account', async () => {
      userRepository.getUserById.mockResolvedValue(mockUser);

      await expect(
        service.getUserByIdAs({ id: 'user-1', role: 'USER' }, 'user-1'),
      ).resolves.toEqual(mockUser);
    });

    it('should not let a person read another account', async () => {
      await expect(
        service.getUserByIdAs({ id: 'ana', role: 'USER' }, 'user-1'),
      ).rejects.toThrow(ForbiddenException);
      expect(userRepository.getUserById).not.toHaveBeenCalled();
    });

    it('should let an administrator read any account', async () => {
      userRepository.getUserById.mockResolvedValue(mockUser);

      await expect(
        service.getUserByIdAs({ id: 'adm', role: 'ADMIN' }, 'user-1'),
      ).resolves.toEqual(mockUser);
    });

    it('should return null when the account does not exist', async () => {
      userRepository.getUserById.mockResolvedValue(null);

      await expect(
        service.getUserByIdAs({ id: 'adm', role: 'ADMIN' }, 'missing'),
      ).resolves.toBeNull();
    });
  });
});
