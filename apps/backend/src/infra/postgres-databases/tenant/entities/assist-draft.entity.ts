import {
  Column,
  CreateDateColumn,
  Entity,
  Generated,
  Index,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import type {
  AssistDraftKind,
  AssistDraftStatus,
  IAssistDraftEntity,
  IAssistDraftPayload,
} from '@global-types/entities/assist-conversation.entity-type';

/** What the agent wants to write in the ticket service, pending confirmation. */
@Entity('assist_drafts')
export class AssistDraftEntity implements IAssistDraftEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Index()
  @Column({ type: 'uuid' })
  conversationId: string;

  /** Human code shown as D-381. */
  @Column({ type: 'int' })
  @Generated('increment')
  code: number;

  @Column({ type: 'varchar', length: 16 })
  kind: AssistDraftKind;

  @Column({ type: 'varchar', length: 16, default: 'PENDING' })
  status: AssistDraftStatus;

  @Column({ type: 'varchar', nullable: true })
  ticketNumber: string | null;

  @Column({ type: 'jsonb' })
  payload: IAssistDraftPayload;

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt: Date;

  @UpdateDateColumn({ type: 'timestamptz' })
  updatedAt: Date;
}
