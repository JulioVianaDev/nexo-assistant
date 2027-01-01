import { fromZonedTime, toZonedTime } from 'date-fns-tz';
import type {
  ITicketEntity,
  TicketAffected,
  TicketImpact,
  TicketPriority,
} from '@global-types/entities/ticket.entity-type';

/** Service desk hours: Monday to Friday, 8h–18h (Brasília time). */
export const SERVICE_DESK_TIMEZONE = 'America/Sao_Paulo';
const OPENING_HOUR = 8;
const CLOSING_HOUR = 18;
const HOURS_PER_DAY = CLOSING_HOUR - OPENING_HOUR;
const HOUR_MS = 60 * 60 * 1000;
const DAY_MS = 24 * HOUR_MS;

export const REOPEN_WINDOW_DAYS = 7;

/**
 * Anexo A: priority combines impact and urgency. The model only extracts the
 * facts; the level always comes from here.
 */
export function resolvePriority(facts: {
  impact: TicketImpact;
  affected: TicketAffected;
  sameDayCommitment: boolean;
}): TicketPriority {
  const reachesGroup =
    facts.affected === 'EQUIPE' || facts.affected === 'EMPRESA';
  if (facts.impact === 'PARADO' && reachesGroup) return 'CRITICA';
  if (facts.impact === 'PARADO' || facts.sameDayCommitment) {
    return 'ALTA';
  }
  return facts.impact === 'ATRAPALHA' ? 'MEDIA' : 'BAIXA';
}

/** Adds working hours, skipping nights and weekends (holidays are ignored). */
export function addBusinessHours(start: Date, hours: number): Date {
  const cursor = toZonedTime(start, SERVICE_DESK_TIMEZONE);
  let remainingMs = hours * HOUR_MS;

  for (;;) {
    const weekday = cursor.getDay();
    const opening = new Date(cursor);
    opening.setHours(OPENING_HOUR, 0, 0, 0);
    const closing = new Date(cursor);
    closing.setHours(CLOSING_HOUR, 0, 0, 0);

    const isWeekend = weekday === 0 || weekday === 6;
    if (!isWeekend && cursor < closing) {
      if (cursor < opening) cursor.setTime(opening.getTime());
      const availableMs = closing.getTime() - cursor.getTime();
      if (remainingMs <= availableMs) {
        cursor.setTime(cursor.getTime() + remainingMs);
        return fromZonedTime(cursor, SERVICE_DESK_TIMEZONE);
      }
      remainingMs -= availableMs;
    }
    cursor.setDate(cursor.getDate() + 1);
    cursor.setHours(OPENING_HOUR, 0, 0, 0);
  }
}

export function resolveDueAt(
  priority: TicketPriority,
  since: Date,
): Date {
  switch (priority) {
    case 'CRITICA':
      // On call 24h: the clock never stops.
      return new Date(since.getTime() + HOUR_MS);
    case 'ALTA':
      return addBusinessHours(since, 4);
    case 'MEDIA':
      return addBusinessHours(since, 3 * HOURS_PER_DAY);
    case 'BAIXA':
      return addBusinessHours(since, 5 * HOURS_PER_DAY);
  }
}

/** The deadline covers the first answer and then every support update. */
export function evaluateTicketSla(
  ticket: Pick<
    ITicketEntity,
    | 'priority'
    | 'status'
    | 'createdAt'
    | 'lastSupportUpdateAt'
    | 'resolvedAt'
  >,
  now: Date,
): { dueAt: Date | null; overdue: boolean; canReopen: boolean } {
  if (ticket.status === 'RESOLVIDO') {
    const canReopen =
      ticket.resolvedAt !== null &&
      now.getTime() - new Date(ticket.resolvedAt).getTime() <=
        REOPEN_WINDOW_DAYS * DAY_MS;
    return { dueAt: null, overdue: false, canReopen };
  }
  const dueAt = resolveDueAt(
    ticket.priority,
    new Date(ticket.lastSupportUpdateAt ?? ticket.createdAt),
  );
  return { dueAt, overdue: now > dueAt, canReopen: false };
}
