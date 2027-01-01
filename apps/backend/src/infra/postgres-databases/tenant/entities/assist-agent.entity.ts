import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import type {
  AssistEffort,
  AssistProvider,
  IAssistAgentEntity,
} from '@global-types/entities/assist-settings.entity-type';

/** Agent configuration - tenant DB. The database allows one active row. */
@Entity('assist_agents')
@Index('UQ_assist_agents_active', ['isActive'], {
  unique: true,
  where: '"isActive"',
})
export class AssistAgentEntity implements IAssistAgentEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 80 })
  name: string;

  @Column({ type: 'varchar', length: 16 })
  provider: AssistProvider;

  @Column({ type: 'varchar', length: 120 })
  model: string;

  @Column({ type: 'varchar', length: 16 })
  effort: AssistEffort;

  @Column({ type: 'int' })
  timeoutSeconds: number;

  @Column({ type: 'int' })
  minConfidence: number;

  @Column({ type: 'int' })
  sessionMessageLimit: number;

  @Column({ type: 'text', default: '' })
  extraInstructions: string;

  @Column({ type: 'boolean', default: false })
  isActive: boolean;

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt: Date;

  @UpdateDateColumn({ type: 'timestamptz' })
  updatedAt: Date;
}
