/** The legacy ticket system did not answer. Safe to retry. */
export class TicketServiceUnavailableError extends Error {
  constructor() {
    super('Ticket service unavailable');
    this.name = 'TicketServiceUnavailableError';
  }
}

/** Unknown number or a ticket of someone else: callers cannot tell which. */
export class TicketNotFoundError extends Error {
  constructor(readonly number: string) {
    super(`Ticket ${number} not found for this requester`);
    this.name = 'TicketNotFoundError';
  }
}
