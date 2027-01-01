import { Inject, Injectable } from '@nestjs/common';
import { EntityManager, Repository } from 'typeorm';
import type { IEmployeeEntity } from '@global-types/entities/employee.entity-type';
import { EmployeeEntity } from '../../entities/employee.entity';
import { TENANT_CONNECTION } from '../../tenant.module';
import { BaseTypeOrmRepository } from '../base.typeorm.repository';
import {
  IEmployeeContractRepository,
  NewEmployee,
} from './employee.contract.repository';

@Injectable()
export class EmployeeTypeOrmRepository
  extends BaseTypeOrmRepository
  implements IEmployeeContractRepository
{
  // Repositories resolve on use, so the auth guard answers before them.
  constructor(
    @Inject(TENANT_CONNECTION)
    entityManager: EntityManager | null,
  ) {
    super(entityManager);
  }

  private get repo(): Repository<EmployeeEntity> {
    return this.getManager().getRepository(EmployeeEntity);
  }

  async getByUserId(userId: string): Promise<IEmployeeEntity | null> {
    return this.repo.findOne({ where: { userId } });
  }

  async getAll(): Promise<IEmployeeEntity[]> {
    return this.repo.find();
  }

  async create(data: NewEmployee): Promise<IEmployeeEntity> {
    return this.repo.save(this.repo.create(data));
  }

  async getAnalystUserIds(): Promise<string[]> {
    const analysts = await this.repo.find({
      where: { kind: 'ANALYST' },
      select: { id: true, userId: true },
    });
    return analysts.map((analyst) => analyst.userId);
  }
}
