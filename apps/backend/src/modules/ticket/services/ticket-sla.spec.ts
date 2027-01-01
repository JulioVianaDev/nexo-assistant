import {
  addBusinessHours,
  evaluateTicketSla,
  resolveDueAt,
  resolvePriority,
} from '../domain/ticket-sla';

/** Brasília time (UTC-3). 2026-10-23 is a Friday. */
const at = (value: string) => new Date(`${value}:00-03:00`);

describe('resolvePriority (Anexo A)', () => {
  it.each([
    ['PARADO', 'EQUIPE', false, 'CRITICA'],
    ['PARADO', 'EMPRESA', false, 'CRITICA'],
    ['PARADO', 'SOMENTE_EU', false, 'ALTA'],
    ['PARADO', 'NAO_SEI', false, 'ALTA'],
    ['ATRAPALHA', 'SOMENTE_EU', true, 'ALTA'],
    ['ATRAPALHA', 'EQUIPE', false, 'MEDIA'],
    ['SEM_IMPACTO', 'SOMENTE_EU', false, 'BAIXA'],
  ] as const)(
    '%s + %s (same day: %s) → %s',
    (impact, affected, sameDayCommitment, expected) => {
      expect(
        resolvePriority({ impact, affected, sameDayCommitment }),
      ).toBe(expected);
    },
  );
});

describe('deadlines', () => {
  it('counts critical hours around the clock', () => {
    expect(resolveDueAt('CRITICA', at('2026-10-24T23:30'))).toEqual(
      at('2026-10-25T00:30'),
    );
  });

  it('carries working hours over the weekend', () => {
    expect(addBusinessHours(at('2026-10-23T16:00'), 4)).toEqual(
      at('2026-10-26T10:00'),
    );
  });

  it('starts at opening time when opened at night', () => {
    expect(addBusinessHours(at('2026-10-20T22:00'), 4)).toEqual(
      at('2026-10-21T12:00'),
    );
  });

  it('gives three working days to medium priority', () => {
    expect(resolveDueAt('MEDIA', at('2026-10-22T10:00'))).toEqual(
      at('2026-10-27T10:00'),
    );
  });
});

describe('evaluateTicketSla', () => {
  const ticket = {
    priority: 'MEDIA',
    status: 'AGUARDANDO_ANALISTA',
    createdAt: at('2026-10-15T14:20'),
    lastSupportUpdateAt: null,
    resolvedAt: null,
  } as const;

  it('marks as overdue without a support answer', () => {
    const sla = evaluateTicketSla(ticket, at('2026-10-21T10:00'));
    expect(sla.overdue).toBe(true);
  });

  it('restarts the clock at each support update', () => {
    const sla = evaluateTicketSla(
      { ...ticket, lastSupportUpdateAt: at('2026-10-20T10:00') },
      at('2026-10-21T10:00'),
    );
    expect(sla.overdue).toBe(false);
  });

  it('allows reopening for seven days only', () => {
    const resolved = {
      ...ticket,
      status: 'RESOLVIDO' as const,
      resolvedAt: at('2026-10-10T10:00'),
    };
    expect(
      evaluateTicketSla(resolved, at('2026-10-17T10:00')).canReopen,
    ).toBe(true);
    expect(
      evaluateTicketSla(resolved, at('2026-10-17T10:01')).canReopen,
    ).toBe(false);
  });
});
