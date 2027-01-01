import { Module } from '@nestjs/common';
import { TicketClientService } from './services/ticket-client.service';
import { TicketOutageSimulator } from './services/ticket-outage.simulator';
import { TicketService } from './services/ticket.service';

/**
 * Simulated ticket system. Only the client is exported: consumers never reach
 * the service or its tables directly.
 */
@Module({
  providers: [
    TicketOutageSimulator,
    TicketService,
    TicketClientService,
  ],
  exports: [TicketClientService],
})
export class TicketModule {}
