import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  PrimaryGeneratedColumn,
} from 'typeorm';
import type {
  AssistMessageBlock,
  AssistMessageRole,
  IAssistDecisionTrace,
  IAssistMessageEntity,
} from '@global-types/entities/assist-conversation.entity-type';

@Entity('assist_messages')
@Index(['conversationId', 'createdAt'])
export class AssistMessageEntity implements IAssistMessageEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'uuid' })
  conversationId: string;

  @Column({ type: 'varchar', length: 16 })
  role: AssistMessageRole;

  @Column({ type: 'varchar' })
  authorName: string;

  @Column({ type: 'varchar', nullable: true })
  authorTeam: string | null;

  @Column({ type: 'text' })
  content: string;

  @Column({ type: 'jsonb', default: [] })
  blocks: AssistMessageBlock[];

  /** Structured log of the decision behind an agent message. */
  @Column({ type: 'jsonb', nullable: true })
  decision: IAssistDecisionTrace | null;

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt: Date;
}
