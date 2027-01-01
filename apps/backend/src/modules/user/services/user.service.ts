import { ForbiddenException, Inject, Injectable } from '@nestjs/common';
import type { JWTUserType } from '@global-types/entities/user.entity-type';
import { GetUserByIdResponse } from '@global-types/responses/user.response';
import { CreateUserBodyRequest } from '@global-types/body-requests/user.body-request';
import { IUserContractRepository } from 'src/infra/postgres-databases/main/repositories/user/user.contract.repository';
import { REPOSITORY_TOKENS_MAIN } from 'src/infra/postgres-databases/main/repository-tokens';

@Injectable()
export class UserService {
  constructor(
    @Inject(REPOSITORY_TOKENS_MAIN.USER_REPOSITORY)
    private readonly userRepository: IUserContractRepository,
  ) {}

  /** Used by the seed. The administrator creates people in `AccountService`. */
  async createUser(
    data: CreateUserBodyRequest,
  ): Promise<GetUserByIdResponse> {
    return this.userRepository.createUser(data);
  }

  /** People read their own account; only administrators read others. */
  async getUserByIdAs(
    actor: JWTUserType,
    id: string,
  ): Promise<GetUserByIdResponse> {
    if (actor.role !== 'ADMIN' && actor.id !== id) {
      throw new ForbiddenException('Acesso não autorizado');
    }
    return this.userRepository.getUserById(id);
  }
}
