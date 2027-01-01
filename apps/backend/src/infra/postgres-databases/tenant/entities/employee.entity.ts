import {
  Column,
  CreateDateColumn,
  Entity,
  PrimaryGeneratedColumn,
} from 'typeorm';
import type {
  EmployeeKind,
  IEmployeeEntity,
} from '@global-types/entities/employee.entity-type';

/** Employee - tenant DB. Service desk data of a main `users` row. */
@Entity('employees')
export class EmployeeEntity implements IEmployeeEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  /** main.users.id — no FK, users live in another schema. */
  @Column({ type: 'uuid', unique: true })
  userId: string;

  @Column({ type: 'varchar' })
  name: string;

  @Column({ type: 'varchar' })
  email: string;

  @Column({ type: 'varchar' })
  department: string;

  @Column({ type: 'varchar', length: 16 })
  kind: EmployeeKind;

  @Column({ type: 'varchar', nullable: true })
  supportTeam: string | null;

  @Column({ type: 'varchar', nullable: true })
  deviceOs: string | null;

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt: Date;
}
