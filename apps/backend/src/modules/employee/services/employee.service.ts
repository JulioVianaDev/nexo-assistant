import {
  ForbiddenException,
  Inject,
  Injectable,
} from '@nestjs/common';
import type { IEmployeeEntity } from '@global-types/entities/employee.entity-type';
import { REPOSITORY_TOKENS_TENANT } from 'src/infra/postgres-databases/tenant/repository-tokens';
import {
  IEmployeeContractRepository,
  NewEmployee,
} from 'src/infra/postgres-databases/tenant/repositories/employee/employee.contract.repository';

@Injectable()
export class EmployeeService {
  constructor(
    @Inject(REPOSITORY_TOKENS_TENANT.EMPLOYEE_REPOSITORY)
    private readonly employeeRepository: IEmployeeContractRepository,
  ) {}

  async requireEmployee(userId: string): Promise<IEmployeeEntity> {
    const employee =
      await this.employeeRepository.getByUserId(userId);
    if (!employee) {
      throw new ForbiddenException(
        'Seu usuário não tem acesso ao service desk.',
      );
    }
    return employee;
  }

  async requireAnalyst(userId: string): Promise<IEmployeeEntity> {
    const employee = await this.requireEmployee(userId);
    if (employee.kind !== 'ANALYST') {
      throw new ForbiddenException(
        'Somente analistas acessam o console de atendimento.',
      );
    }
    return employee;
  }

  async getAll(): Promise<IEmployeeEntity[]> {
    return this.employeeRepository.getAll();
  }

  async create(data: NewEmployee): Promise<IEmployeeEntity> {
    return this.employeeRepository.create(data);
  }

  async getAnalystUserIds(): Promise<string[]> {
    return this.employeeRepository.getAnalystUserIds();
  }
}
