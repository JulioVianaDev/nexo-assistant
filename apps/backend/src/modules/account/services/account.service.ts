import {
  BadRequestException,
  ConflictException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { IPostAccountBodyRequest } from '@global-types/body-requests/account.body-request';
import type { IAccountEntity } from '@global-types/entities/account.entity-type';
import type { IEmployeeEntity } from '@global-types/entities/employee.entity-type';
import type { UserTypeReturn } from '@global-types/entities/user.entity-type';
import type { IGetAllAccountsResponse } from '@global-types/responses/account.response';
import { REPOSITORY_TOKENS_MAIN } from 'src/infra/postgres-databases/main/repository-tokens';
import { IUserContractRepository } from 'src/infra/postgres-databases/main/repositories/user/user.contract.repository';
import { AssistConsoleService } from 'src/modules/assist/services/assist-console.service';
import { EmployeeService } from 'src/modules/employee/services/employee.service';
import { SocketService } from 'src/modules/socket/socket.service';

const UNIQUE_VIOLATION = '23505';

@Injectable()
export class AccountService {
  constructor(
    @Inject(REPOSITORY_TOKENS_MAIN.USER_REPOSITORY)
    private readonly userRepository: IUserContractRepository,
    private readonly employeeService: EmployeeService,
    private readonly consoleService: AssistConsoleService,
    private readonly socketService: SocketService,
  ) {}

  async getAll(): Promise<IGetAllAccountsResponse> {
    const [users, employees] = await Promise.all([
      this.userRepository.getAll(),
      this.employeeService.getAll(),
    ]);
    const byUser = new Map(employees.map((item) => [item.userId, item]));
    return {
      accounts: users.map((user) =>
        this.toAccount(user, byUser.get(user.id)),
      ),
    };
  }

  /** Login, tenant link and employee data are created together. */
  async create(
    adminId: string,
    payload: IPostAccountBodyRequest,
  ): Promise<IAccountEntity> {
    const isAnalyst = payload.kind === 'ANALYST';
    const supportTeam = payload.supportTeam?.trim() || null;
    if (isAnalyst && !supportTeam) {
      throw new BadRequestException('Informe a equipe do analista.');
    }
    const name = payload.name.trim();
    const email = payload.email.trim().toLowerCase();
    if (await this.userRepository.getUserByEmail(email)) {
      throw this.emailInUse();
    }

    // There is a single tenant: new people join the administrator's.
    const admin = await this.userRepository.getUserById(adminId);
    if (!admin?.currentTenantViewId) {
      throw new ConflictException(
        'O tenant ainda não existe. Rode a seed primeiro.',
      );
    }

    let employee: IEmployeeEntity | undefined;
    try {
      const user = await this.userRepository.createTenantUser(
        { name, email, password: payload.password, language: 'pt-BR' },
        admin.currentTenantViewId,
        async (userId) => {
          employee = await this.employeeService.create({
            userId,
            name,
            email,
            department: payload.department.trim(),
            kind: payload.kind,
            supportTeam: isAnalyst ? supportTeam : null,
            deviceOs: isAnalyst
              ? null
              : payload.deviceOs?.trim() || null,
          });
        },
      );
      return this.toAccount(user, employee);
    } catch (error) {
      if ((error as { code?: string }).code === UNIQUE_VIOLATION) {
        throw this.emailInUse();
      }
      throw error;
    }
  }

  /** Ends the person's sessions: they log in again with the new password. */
  async resetPassword(
    adminId: string,
    userId: string,
    password: string,
  ): Promise<{ success: boolean }> {
    if (adminId === userId) {
      // Changing your own requires the current one.
      throw new BadRequestException(
        'Para a sua conta, use "Alterar senha" no menu.',
      );
    }
    if (!(await this.userRepository.setPassword(userId, password))) {
      throw new NotFoundException('Usuário não encontrado.');
    }
    this.socketService.dropUser(userId);
    return { success: true };
  }

  /** Blocks the login at once and keeps tickets and conversations. */
  async deactivate(
    adminId: string,
    userId: string,
  ): Promise<{ success: boolean }> {
    if (adminId === userId) {
      throw new BadRequestException(
        'Você não pode desativar a própria conta.',
      );
    }
    await this.setActive(userId, false);
    this.socketService.dropUser(userId);
    await this.consoleService.requeueAllFrom(userId);
    return { success: true };
  }

  async activate(userId: string): Promise<{ success: boolean }> {
    await this.setActive(userId, true);
    return { success: true };
  }

  private async setActive(
    userId: string,
    isActive: boolean,
  ): Promise<void> {
    if (!(await this.userRepository.setActive(userId, isActive))) {
      throw new NotFoundException('Usuário não encontrado.');
    }
  }

  private emailInUse(): ConflictException {
    return new ConflictException('Já existe uma conta com este e-mail.');
  }

  private toAccount(
    user: UserTypeReturn,
    employee?: IEmployeeEntity,
  ): IAccountEntity {
    return {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      isActive: !user.deletedAt,
      kind: employee?.kind ?? null,
      department: employee?.department ?? null,
      supportTeam: employee?.supportTeam ?? null,
      deviceOs: employee?.deviceOs ?? null,
      createdAt: user.createdAt,
    };
  }
}
