import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToMany,
  ManyToOne,
  JoinColumn,
  JoinTable,
} from 'typeorm';
import { Role } from './enums';
import type { TenantEntity } from './tenant.entity';

/** User - main DB (public schema). Global user accounts. Relation to tenants via pivot. */
@Entity('users')
export class UserEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  name: string;

  @Column({ unique: true })
  email: string;

  @Column({ type: 'varchar', nullable: true })
  password: string | null;

  @Column({ type: 'enum', enum: Role, default: Role.USER })
  role: Role;

  @Column({ type: 'varchar', length: 10, nullable: true })
  language: string | null;

  @Column({ type: 'uuid', nullable: true })
  currentTenantViewId: string | null;

  /** Seeded demo account: may log in with any password when DEMO_LOGIN_ENABLED. */
  @Column({
    type: 'boolean',
    name: 'is_demo_account',
    default: false,
  })
  isDemoAccount: boolean;

  /** Tokens issued before this moment stop working. */
  @Column({
    type: 'timestamptz',
    name: 'password_changed_at',
    nullable: true,
  })
  passwordChangedAt: Date | null;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;

  @Column({ type: 'timestamp', nullable: true })
  deletedAt: Date | null;

  @ManyToOne('TenantEntity', { onDelete: 'SET NULL', nullable: true })
  @JoinColumn({ name: 'currentTenantViewId' })
  currentTenantView: TenantEntity | null;

  @ManyToMany('TenantEntity', 'users')
  @JoinTable({
    name: 'pivot_relation_user_tenant',
    joinColumn: { name: 'userId', referencedColumnName: 'id' },
    inverseJoinColumn: {
      name: 'tenantId',
      referencedColumnName: 'id',
    },
  })
  tenants: TenantEntity[];
}
