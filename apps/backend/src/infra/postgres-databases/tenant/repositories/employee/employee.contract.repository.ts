import type { IEmployeeEntity } from '@global-types/entities/employee.entity-type';

export type NewEmployee = Omit<IEmployeeEntity, 'id' | 'createdAt'>;

export abstract class IEmployeeContractRepository {
  abstract getByUserId(
    userId: string,
  ): Promise<IEmployeeEntity | null>;

  abstract getAll(): Promise<IEmployeeEntity[]>;

  abstract create(data: NewEmployee): Promise<IEmployeeEntity>;

  abstract getAnalystUserIds(): Promise<string[]>;
}
