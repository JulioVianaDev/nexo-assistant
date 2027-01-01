import {
  TicketNotFoundError,
  TicketServiceUnavailableError,
} from '../domain/ticket.errors';
import { TicketClientService } from './ticket-client.service';
import type { TicketService } from './ticket.service';

describe('TicketClientService', () => {
  const getAll = jest.fn();
  const client = new TicketClientService({
    getAll,
  } as unknown as TicketService);

  beforeEach(() => {
    jest.useFakeTimers();
    getAll.mockReset();
  });
  afterEach(() => jest.useRealTimers());

  it('survives a short outage', async () => {
    getAll
      .mockRejectedValueOnce(new TicketServiceUnavailableError())
      .mockRejectedValueOnce(new TicketServiceUnavailableError())
      .mockResolvedValue([]);
    const result = client.getAll('user-1');
    await jest.advanceTimersByTimeAsync(1200);
    await expect(result).resolves.toEqual([]);
    expect(getAll).toHaveBeenCalledTimes(3);
  });

  it('gives up after the last retry', async () => {
    getAll.mockRejectedValue(new TicketServiceUnavailableError());
    const result = expect(client.getAll('user-1')).rejects.toThrow(
      TicketServiceUnavailableError,
    );
    await jest.advanceTimersByTimeAsync(2800);
    await result;
    expect(getAll).toHaveBeenCalledTimes(4);
  });

  it('does not retry business errors', async () => {
    getAll.mockRejectedValue(new TicketNotFoundError('INC-1'));
    await expect(client.getAll('user-1')).rejects.toThrow(
      TicketNotFoundError,
    );
    expect(getAll).toHaveBeenCalledTimes(1);
  });
});
