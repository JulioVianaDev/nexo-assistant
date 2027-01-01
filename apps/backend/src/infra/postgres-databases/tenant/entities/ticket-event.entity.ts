import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  PrimaryGeneratedColumn,
} from 'typeorm';
import type {
  ITicketEventEntity,
  TicketEventKind,
} from '@global-types/entities/ticket.entity-type';

@Entity('ticket_events')
export class TicketEventEntity implements ITicketEventEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Index()
  @Column({ type: 'uuid' })
  ticketId: string;

  @Column({ type: 'varchar', length: 16 })
  kind: TicketEventKind;

  @Column({ type: 'text' })
  description: string;

  @Column({ type: 'varchar' })
  authorName: string;

  /** Same key twice = same operation retried; the second is ignored. */
  @Column({
    type: 'varchar',
    unique: true,
    nullable: true,
    select: false,
  })
  idempotencyKey: string | null;

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt: Date;
}
