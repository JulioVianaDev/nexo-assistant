import { IUserEntity } from '@global-types/entities/user.entity-type';
import type { UserTypeReturn } from '@global-types/entities/user.entity-type';
import { GetUserByIdResponse } from '@global-types/responses/user.response';
import { CreateUserBodyRequest } from '@global-types/body-requests/user.body-request';

export abstract class IUserContractRepository {
  abstract createUser(
    data: CreateUserBodyRequest,
  ): Promise<GetUserByIdResponse>;

  /**
   * Creates an account linked to the tenant. `afterCreate` runs before the
   * commit: if it fails, the account is not created.
   */
  abstract createTenantUser(
    data: CreateUserBodyRequest,
    tenantId: string,
    afterCreate: (userId: string) => Promise<void>,
  ): Promise<UserTypeReturn>;

  abstract getAll(): Promise<UserTypeReturn[]>;

  /** False when the account does not exist. */
  abstract setActive(id: string, isActive: boolean): Promise<boolean>;

  /**
   * Ends every session of the account. A demo account becomes a normal one:
   * from now on only the new password works. False when it does not exist.
   */
  abstract setPassword(id: string, password: string): Promise<boolean>;

  abstract getUserById(id: string): Promise<GetUserByIdResponse>;

  abstract getUserByEmail(email: string): Promise<IUserEntity | null>;

  abstract comparePassword(
    id: string,
    password: string,
  ): Promise<boolean>;
}
