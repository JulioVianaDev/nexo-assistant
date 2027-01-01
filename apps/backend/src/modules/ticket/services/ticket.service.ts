import { Inject, Injectable } from '@nestjs/common';
import type {
  ITicketView,
  TicketAffected,
  TicketCategory,
  TicketPriority,
  TicketType,
} from '@global-types/entities/ticket.entity-type';
import { REPOSITORY_TOKENS_TENANT } from 'src/infra/postgres-databases/tenant/repository-tokens';
import {
  AppendTicketEventData,
  ITicketContractRepository,
  TicketWithLastEvent,
} from 'src/infra/postgres-databases/tenant/repositories/ticket/ticket.contract.repository';
import { evaluateTicketSla } from '../domain/ticket-sla';
import { TicketNotFoundError } from '../domain/ticket.errors';
import { TicketOutageSimulator } from './ticket-outage.simulator';

export interface TicketRequester {
  userId: string;
  name: string;
}

export interface OpenTicketInput {
  type: TicketType;
  title: string;
  description: string;
  category: TicketCategory;
  priority: TicketPriority;
  affected: TicketAffected;
}

/**
 * Simulated legacy ticket system. It knows nothing about the agent: callers
 * see only these operations, always scoped to one requester, and must cope
 * with TicketServiceUnavailableError.
 */
@Injectable()
export class TicketService {
  constructor(
    @Inject(REPOSITORY_TOKENS_TENANT.TICKET_REPOSITORY)
    private readonly ticketRepository: ITicketContractRepository,
    private readonly outage: TicketOutageSimulator,
  ) {}

  async getAll(requesterId: string): Promise<ITicketView[]> {
    await this.outage.pass();
    const rows =
      await this.ticketRepository.getAllByRequester(requesterId);
    return rows.map((row) => this.toView(row));
  }

  async getByNumber(
    requesterId: string,
    number: string,
  ): Promise<ITicketView> {
    await this.outage.pass();
    const row = await this.ticketRepository.getByNumber(
      requesterId,
      number,
    );
    if (!row) throw new TicketNotFoundError(number);
    return this.toView(row);
  }

  async open(
    requester: TicketRequester,
    input: OpenTicketInput,
    idempotencyKey: string,
  ): Promise<ITicketView> {
    await this.outage.pass();
    const number = await this.ticketRepository.create(
      { ...input, requesterId: requester.userId },
      requester.name,
      idempotencyKey,
    );
    return this.requireView(requester.userId, number);
  }

  async addInformation(
    requester: TicketRequester,
    number: string,
    text: string,
    idempotencyKey: string,
  ): Promise<ITicketView> {
    return this.append(requester.userId, number, {
      kind: 'UPDATED',
      description: text,
      authorName: requester.name,
      idempotencyKey,
    });
  }

  async reopen(
    requester: TicketRequester,
    number: string,
    text: string,
    idempotencyKey: string,
  ): Promise<ITicketView> {
    return this.append(requester.userId, number, {
      kind: 'REOPENED',
      description: text,
      authorName: requester.name,
      idempotencyKey,
      // Reopening restarts the SLA clock for the first answer.
      changes: {
        status: 'ABERTO',
        resolvedAt: null,
        lastSupportUpdateAt: new Date(),
      },
    });
  }

  async transfer(
    requesterId: string,
    number: string,
    summary: string,
    idempotencyKey: string,
  ): Promise<ITicketView> {
    return this.append(requesterId, number, {
      kind: 'TRANSFERRED',
      description: `Transferido para um analista. ${summary}`,
      authorName: 'Nexo Assist',
      idempotencyKey,
      changes: { status: 'AGUARDANDO_ANALISTA' },
    });
  }

  async assign(
    requesterId: string,
    number: string,
    analystName: string,
    idempotencyKey: string,
  ): Promise<ITicketView> {
    return this.append(requesterId, number, {
      kind: 'TAKEN_OVER',
      description: `Assumido por ${analystName}`,
      authorName: analystName,
      idempotencyKey,
      changes: {
        status: 'EM_ANDAMENTO',
        lastSupportUpdateAt: new Date(),
      },
    });
  }

  private async append(
    requesterId: string,
    number: string,
    data: AppendTicketEventData,
  ): Promise<ITicketView> {
    await this.outage.pass();
    const found = await this.ticketRepository.appendEvent(
      requesterId,
      number,
      data,
    );
    if (!found) throw new TicketNotFoundError(number);
    return this.requireView(requesterId, number);
  }

  private async requireView(
    requesterId: string,
    number: string,
  ): Promise<ITicketView> {
    const row = await this.ticketRepository.getByNumber(
      requesterId,
      number,
    );
    if (!row) throw new TicketNotFoundError(number);
    return this.toView(row);
  }

  private toView({
    ticket,
    lastEvent,
  }: TicketWithLastEvent): ITicketView {
    const sla = evaluateTicketSla(ticket, new Date());
    return {
      ...ticket,
      dueAt: sla.dueAt?.toISOString() ?? null,
      overdue: sla.overdue,
      canReopen: sla.canReopen,
      lastEvent,
    };
  }
}
