import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectDataSource } from '@nestjs/typeorm';
import * as bcrypt from 'bcrypt';
import { DataSource, Repository } from 'typeorm';
import type {
  IUserEntity,
  UserTypeReturn,
} from '@global-types/entities/user.entity-type';
import { GetUserByIdResponse } from '@global-types/responses/user.response';
import { CreateUserBodyRequest } from '@global-types/body-requests/user.body-request';
import { Role } from '../../entities/enums';
import { UserEntity } from '../../entities/user.entity';
import { IUserContractRepository } from './user.contract.repository';

@Injectable()
export class UserTypeOrmRepository
  implements IUserContractRepository
{
  private readonly repo: Repository<UserEntity>;

  constructor(
    @InjectDataSource() private readonly dataSource: DataSource,
    private readonly configService: ConfigService,
  ) {
    this.repo = dataSource.getRepository(UserEntity);
  }

  async createUser(
    data: CreateUserBodyRequest,
  ): Promise<GetUserByIdResponse> {
    return this.omitPassword(
      await this.repo.save(await this.newUser(data)),
    );
  }

  async createTenantUser(
    data: CreateUserBodyRequest,
    tenantId: string,
    afterCreate: (userId: string) => Promise<void>,
  ): Promise<UserTypeReturn> {
    const user = await this.newUser(data);
    user.currentTenantViewId = tenantId;
    return this.dataSource.transaction(async (manager) => {
      const saved = await manager.save(user);
      await manager
        .createQueryBuilder()
        .relation(UserEntity, 'tenants')
        .of(saved.id)
        .add(tenantId);
      await afterCreate(saved.id);
      return this.omitPassword(saved);
    });
  }

  async getAll(): Promise<UserTypeReturn[]> {
    const users = await this.repo.find({ order: { name: 'ASC' } });
    return users.map((user) => this.omitPassword(user));
  }

  async setActive(id: string, isActive: boolean): Promise<boolean> {
    const result = await this.repo.update(id, {
      deletedAt: isActive ? null : new Date(),
    });
    return result.affected === 1;
  }

  async setPassword(id: string, password: string): Promise<boolean> {
    const result = await this.repo.update(id, {
      password: await this.hash(password),
      passwordChangedAt: new Date(),
      isDemoAccount: false,
    });
    return result.affected === 1;
  }

  async getUserByEmail(email: string): Promise<IUserEntity | null> {
    return this.repo.findOne({ where: { email } });
  }

  async comparePassword(
    id: string,
    password: string,
  ): Promise<boolean> {
    const user = await this.repo.findOne({ where: { id } });
    return bcrypt.compare(password, user.password);
  }

  async getUserById(id: string): Promise<GetUserByIdResponse> {
    const user = await this.repo.findOne({ where: { id } });
    return user ? this.omitPassword(user) : null;
  }

  private async newUser(
    data: CreateUserBodyRequest,
  ): Promise<UserEntity> {
    return this.repo.create({
      ...data,
      role: (data.role ?? Role.USER) as Role,
      password: await this.hash(data.password),
    });
  }

  private hash(password: string): Promise<string> {
    // Text when it comes from the environment, and bcrypt reads text as a salt.
    const saltRounds =
      Number(this.configService.get('BCRYPT_SALT_ROUNDS')) || 10;
    return bcrypt.hash(password, saltRounds);
  }

  private omitPassword(user: UserEntity): UserTypeReturn {
    const { password: _password, ...rest } = user;
    return rest;
  }
}
