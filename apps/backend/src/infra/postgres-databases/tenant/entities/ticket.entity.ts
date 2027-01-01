import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import type {
  ITicketEntity,
  TicketAffected,
  TicketCategory,
  TicketPriority,
  TicketStatus,
  TicketType,
} from '@global-types/entities/ticket.entity-type';

/** Ticket - tenant DB. Owned by the simulated legacy ticket service. */
@Entity('tickets')
export class TicketEntity implements ITicketEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', unique: true })
  number: string;

  @Index()
  @Column({ type: 'uuid' })
  requesterId: string;

  @Column({ type: 'varchar', length: 8 })
  type: TicketType;

  @Column({ type: 'varchar' })
  title: string;

  @Column({ type: 'text' })
  description: string;

  @Column({ type: 'varchar', length: 16 })
  category: TicketCategory;

  @Column({ type: 'varchar', length: 16 })
  priority: TicketPriority;

  @Column({ type: 'varchar', length: 16 })
  affected: TicketAffected;

  @Column({ type: 'varchar', length: 32 })
  status: TicketStatus;

  /** Makes creation safe to retry: one ticket per key. */
  @Column({
    type: 'varchar',
    unique: true,
    nullable: true,
    select: false,
  })
  idempotencyKey: string | null;

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt: Date;

  @UpdateDateColumn({ type: 'timestamptz' })
  updatedAt: Date;

  @Column({ type: 'timestamptz', nullable: true })
  lastSupportUpdateAt: Date | null;

  @Column({ type: 'timestamptz', nullable: true })
  resolvedAt: Date | null;
}
