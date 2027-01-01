import { Inject, Injectable } from '@nestjs/common';
import { EntityManager, In, Repository } from 'typeorm';
import { TicketEntity } from '../../entities/ticket.entity';
import { TicketEventEntity } from '../../entities/ticket-event.entity';
import { TENANT_CONNECTION } from '../../tenant.module';
import { BaseTypeOrmRepository } from '../base.typeorm.repository';
import {
  AppendTicketEventData,
  CreateTicketData,
  ITicketContractRepository,
  TicketWithLastEvent,
} from './ticket.contract.repository';

@Injectable()
export class TicketTypeOrmRepository
  extends BaseTypeOrmRepository
  implements ITicketContractRepository
{
  // Repositories resolve on use, so the auth guard answers before them.
  constructor(
    @Inject(TENANT_CONNECTION)
    entityManager: EntityManager | null,
  ) {
    super(entityManager);
  }

  private get repo(): Repository<TicketEntity> {
    return this.getManager().getRepository(TicketEntity);
  }

  private get eventRepo(): Repository<TicketEventEntity> {
    return this.getManager().getRepository(TicketEventEntity);
  }

  async getAllByRequester(
    requesterId: string,
  ): Promise<TicketWithLastEvent[]> {
    const tickets = await this.repo.find({
      where: { requesterId },
      order: { createdAt: 'DESC' },
    });
    return this.withLastEvent(tickets);
  }

  async getByNumber(
    requesterId: string,
    number: string,
  ): Promise<TicketWithLastEvent | null> {
    const ticket = await this.repo.findOne({
      where: { requesterId, number },
    });
    if (!ticket) return null;
    const [result] = await this.withLastEvent([ticket]);
    return result;
  }

  async create(
    data: CreateTicketData,
    authorName: string,
    idempotencyKey: string,
  ): Promise<string> {
    return this.getManager().transaction(async (manager) => {
      const repo = manager.getRepository(TicketEntity);
      const existing = await repo.findOne({
        where: { idempotencyKey },
      });
      if (existing) return existing.number;

      const sequence =
        data.type === 'INC' ? 'ticket_inc_seq' : 'ticket_req_seq';
      const [{ value }] = await manager.query<{ value: string }[]>(
        `SELECT nextval('${this.qualifyTable(sequence)}') AS "value"`,
      );
      const ticket = await repo.save(
        repo.create({
          ...data,
          number: `${data.type}-${value}`,
          status: 'ABERTO',
          idempotencyKey,
        }),
      );
      await manager.getRepository(TicketEventEntity).save({
        ticketId: ticket.id,
        kind: 'CREATED',
        description: 'Chamado aberto',
        authorName,
        idempotencyKey: `${idempotencyKey}:created`,
      });
      return ticket.number;
    });
  }

  async appendEvent(
    requesterId: string,
    number: string,
    data: AppendTicketEventData,
  ): Promise<boolean> {
    return this.getManager().transaction(async (manager) => {
      const ticket = await manager
        .getRepository(TicketEntity)
        .findOne({
          where: { requesterId, number },
          lock: { mode: 'pessimistic_write' },
        });
      if (!ticket) return false;

      const eventRepo = manager.getRepository(TicketEventEntity);
      const repeated = await eventRepo.exists({
        where: { idempotencyKey: data.idempotencyKey },
      });
      if (repeated) return true;

      await eventRepo.save({
        ticketId: ticket.id,
        kind: data.kind,
        description: data.description,
        authorName: data.authorName,
        idempotencyKey: data.idempotencyKey,
      });
      await manager.getRepository(TicketEntity).update(ticket.id, {
        ...(data.changes ?? {}),
        updatedAt: new Date(),
      });
      return true;
    });
  }

  private async withLastEvent(
    tickets: TicketEntity[],
  ): Promise<TicketWithLastEvent[]> {
    if (tickets.length === 0) return [];
    const events = await this.eventRepo.find({
      where: { ticketId: In(tickets.map((ticket) => ticket.id)) },
      order: { createdAt: 'DESC' },
    });
    return tickets.map((ticket) => ({
      ticket,
      lastEvent:
        events.find((event) => event.ticketId === ticket.id) ?? null,
    }));
  }
}
