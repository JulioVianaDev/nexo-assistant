import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { TicketServiceUnavailableError } from '../domain/ticket.errors';

/**
 * Reproduces the legacy behaviour described in the PRD: from time to time the
 * ticket system stops answering for a few seconds.
 */
@Injectable()
export class TicketOutageSimulator {
  private readonly logger = new Logger(TicketOutageSimulator.name);
  private outageUntil = 0;

  constructor(private readonly config: ConfigService) {}

  async pass(): Promise<void> {
    const latency =
      this.config.get<number>('serviceDesk.ticketLatencyMs') ?? 0;
    if (latency > 0) {
      await new Promise((resolve) => setTimeout(resolve, latency));
    }
    const now = Date.now();
    if (now >= this.outageUntil && this.shouldFail()) {
      const duration =
        this.config.get<number>('serviceDesk.ticketOutageMs') ?? 0;
      this.outageUntil = now + duration;
      this.logger.warn(`Simulated legacy outage for ${duration}ms`);
    }
    if (now < this.outageUntil) {
      throw new TicketServiceUnavailableError();
    }
  }

  private shouldFail(): boolean {
    const percent =
      this.config.get<number>('serviceDesk.ticketOutagePercent') ?? 0;
    return Math.random() * 100 < percent;
  }
}
