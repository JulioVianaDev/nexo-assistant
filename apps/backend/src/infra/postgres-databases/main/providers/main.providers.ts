import { Provider, Scope } from '@nestjs/common';
import { REPOSITORY_TOKENS_MAIN } from '../repository-tokens';

// TypeORM repository implementations
import { UserTypeOrmRepository } from '../repositories/user/user.typeorm.repository';

/** Repositories of the main database (public schema). */
export const typeOrmRepositoryMainProviders: Provider[] = [
  {
    provide: REPOSITORY_TOKENS_MAIN.USER_REPOSITORY,
    useClass: UserTypeOrmRepository,
    scope: Scope.REQUEST,
  },
];
