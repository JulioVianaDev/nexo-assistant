import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import type {
  AssistConversationMode,
  AssistConversationStatus,
  AssistMessageRole,
  AssistTransferReason,
  IAssistConversationEntity,
} from '@global-types/entities/assist-conversation.entity-type';

/** Employee ↔ service desk conversation - tenant DB. */
@Entity('assist_conversations')
export class AssistConversationEntity implements IAssistConversationEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Index()
  @Column({ type: 'uuid' })
  requesterId: string;

  @Column({ type: 'varchar', length: 24, default: 'AGENT' })
  mode: AssistConversationMode;

  @Column({ type: 'varchar', length: 16, default: 'OPEN' })
  status: AssistConversationStatus;

  @Column({ type: 'uuid', nullable: true })
  analystId: string | null;

  @Column({ type: 'varchar', nullable: true })
  analystName: string | null;

  @Column({ type: 'varchar', nullable: true })
  ticketNumber: string | null;

  @Column({ type: 'varchar', length: 32, nullable: true })
  transferReason: AssistTransferReason | null;

  @Column({ type: 'text', nullable: true })
  transferSummary: string | null;

  @Column({ type: 'timestamptz', nullable: true })
  transferredAt: Date | null;

  @Column({ type: 'timestamptz', nullable: true })
  contactDueAt: Date | null;

  @Column({ type: 'real', nullable: true })
  lastConfidence: number | null;

  @Column({ type: 'boolean', default: false })
  resolvedByAgent: boolean;

  @Column({ type: 'int', default: 0 })
  sessionMessageCount: number;

  @Column({ type: 'timestamptz', default: () => 'now()' })
  sessionStartedAt: Date;

  @Column({ type: 'int', default: 0 })
  analystUnread: number;

  @Column({ type: 'timestamptz', nullable: true })
  lastMessageAt: Date | null;

  @Column({ type: 'varchar', nullable: true })
  lastMessagePreview: string | null;

  @Column({ type: 'varchar', length: 16, nullable: true })
  lastMessageRole: AssistMessageRole | null;

  /** Turn lock: set while the agent handles a message. */
  @Column({ type: 'timestamptz', nullable: true })
  processingSince: Date | null;

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt: Date;

  @UpdateDateColumn({ type: 'timestamptz' })
  updatedAt: Date;
}
