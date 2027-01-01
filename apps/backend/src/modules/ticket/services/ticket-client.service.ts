import { Injectable, Logger } from '@nestjs/common';
import type { ITicketView } from '@global-types/entities/ticket.entity-type';
import { TicketServiceUnavailableError } from '../domain/ticket.errors';
import {
  OpenTicketInput,
  TicketRequester,
  TicketService,
} from './ticket.service';

const RETRY_DELAYS_MS = [400, 800, 1600];

/**
 * How the rest of the application talks to the ticket system: retries short
 * outages with backoff. Writes carry an idempotency key, so repeating one
 * never duplicates a ticket or an update.
 */
@Injectable()
export class TicketClientService {
  private readonly logger = new Logger(TicketClientService.name);

  constructor(private readonly ticketService: TicketService) {}

  getAll(requesterId: string): Promise<ITicketView[]> {
    return this.retry(() => this.ticketService.getAll(requesterId));
  }

  getByNumber(
    requesterId: string,
    number: string,
  ): Promise<ITicketView> {
    return this.retry(() =>
      this.ticketService.getByNumber(requesterId, number),
    );
  }

  open(
    requester: TicketRequester,
    input: OpenTicketInput,
    key: string,
  ): Promise<ITicketView> {
    return this.retry(() =>
      this.ticketService.open(requester, input, key),
    );
  }

  addInformation(
    requester: TicketRequester,
    number: string,
    text: string,
    key: string,
  ): Promise<ITicketView> {
    return this.retry(() =>
      this.ticketService.addInformation(requester, number, text, key),
    );
  }

  reopen(
    requester: TicketRequester,
    number: string,
    text: string,
    key: string,
  ): Promise<ITicketView> {
    return this.retry(() =>
      this.ticketService.reopen(requester, number, text, key),
    );
  }

  transfer(
    requesterId: string,
    number: string,
    summary: string,
    key: string,
  ): Promise<ITicketView> {
    return this.retry(() =>
      this.ticketService.transfer(requesterId, number, summary, key),
    );
  }

  assign(
    requesterId: string,
    number: string,
    analystName: string,
    key: string,
  ): Promise<ITicketView> {
    return this.retry(() =>
      this.ticketService.assign(
        requesterId,
        number,
        analystName,
        key,
      ),
    );
  }

  private async retry<T>(operation: () => Promise<T>): Promise<T> {
    for (let attempt = 0; ; attempt += 1) {
      try {
        return await operation();
      } catch (error) {
        const delay = RETRY_DELAYS_MS[attempt];
        if (
          !(error instanceof TicketServiceUnavailableError) ||
          delay === undefined
        ) {
          throw error;
        }
        this.logger.warn(
          `Ticket service unavailable, retry ${attempt + 1} in ${delay}ms`,
        );
        await new Promise((resolve) => setTimeout(resolve, delay));
      }
    }
  }
}
