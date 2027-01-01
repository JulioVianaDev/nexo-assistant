import {
  BadRequestException,
  ConflictException,
  NotFoundException,
} from '@nestjs/common';
import type { IPostAccountBodyRequest } from '@global-types/body-requests/account.body-request';
import { createMockUserRepository } from 'src/test-utils/database-mock';
import { AccountService } from './account.service';

const payload: IPostAccountBodyRequest = {
  name: ' Julia Reis ',
  email: 'Julia.Reis@Nexo.com.br',
  password: '12345678',
  department: 'RH',
  kind: 'EMPLOYEE',
  supportTeam: 'ignored',
  deviceOs: 'Windows 11',
};

function setup() {
  const users = createMockUserRepository();
  users.getUserByEmail.mockResolvedValue(null);
  users.getUserById.mockResolvedValue({ currentTenantViewId: 't1' });
  users.setActive.mockResolvedValue(true);
  users.createTenantUser.mockImplementation(
    async (data, _tenantId, afterCreate) => {
      await afterCreate('new');
      return { id: 'new', role: 'USER', deletedAt: null, ...data };
    },
  );
  const employees = {
    getAll: jest.fn().mockResolvedValue([]),
    create: jest.fn(async (data) => data),
  };
  const consoleService = { requeueAllFrom: jest.fn() };
  const socket = { dropUser: jest.fn() };
  const service = new AccountService(
    users as never,
    employees as never,
    consoleService as never,
    socket as never,
  );
  return { service, users, employees, consoleService, socket };
}

describe('AccountService', () => {
  it('creates the login and the employee in the same tenant', async () => {
    const { service, users, employees } = setup();
    const account = await service.create('admin', payload);
    expect(users.createTenantUser).toHaveBeenCalledWith(
      expect.objectContaining({
        name: 'Julia Reis',
        email: 'julia.reis@nexo.com.br',
      }),
      't1',
      expect.any(Function),
    );
    expect(users.createTenantUser.mock.calls[0][0]).not.toHaveProperty(
      'role',
    );
    expect(employees.create).toHaveBeenCalledWith(
      expect.objectContaining({
        userId: 'new',
        supportTeam: null,
        deviceOs: 'Windows 11',
      }),
    );
    expect(account).toMatchObject({ kind: 'EMPLOYEE', isActive: true });
    expect(account).not.toHaveProperty('password');
  });

  it('requires a support team for analysts', async () => {
    const { service, users } = setup();
    await expect(
      service.create('admin', {
        ...payload,
        kind: 'ANALYST',
        supportTeam: ' ',
      }),
    ).rejects.toThrow(BadRequestException);
    expect(users.createTenantUser).not.toHaveBeenCalled();
  });

  it('refuses an email in use, also when two requests race', async () => {
    const { service, users } = setup();
    users.getUserByEmail.mockResolvedValueOnce({ id: 'other' });
    await expect(service.create('admin', payload)).rejects.toThrow(
      ConflictException,
    );
    users.createTenantUser.mockRejectedValue({ code: '23505' });
    await expect(service.create('admin', payload)).rejects.toThrow(
      ConflictException,
    );
  });

  it('deactivates, cuts real time and requeues the conversations', async () => {
    const { service, users, consoleService, socket } = setup();
    await service.deactivate('admin', 'rafael');
    expect(users.setActive).toHaveBeenCalledWith('rafael', false);
    expect(socket.dropUser).toHaveBeenCalledWith('rafael');
    expect(consoleService.requeueAllFrom).toHaveBeenCalledWith('rafael');
  });

  it('never lets administrators lock themselves out', async () => {
    const { service, users } = setup();
    await expect(
      service.deactivate('admin', 'admin'),
    ).rejects.toThrow(BadRequestException);
    expect(users.setActive).not.toHaveBeenCalled();
  });

  it('resets the password of others only, ending their real time', async () => {
    const { service, users, socket } = setup();
    users.setPassword.mockResolvedValue(true);
    await service.resetPassword('admin', 'ana', 'new-password');
    expect(users.setPassword).toHaveBeenCalledWith('ana', 'new-password');
    expect(socket.dropUser).toHaveBeenCalledWith('ana');
    await expect(
      service.resetPassword('admin', 'admin', 'new-password'),
    ).rejects.toThrow(BadRequestException);
    expect(users.setPassword).toHaveBeenCalledTimes(1);
  });

  it('answers 404 for an unknown account', async () => {
    const { service, users } = setup();
    users.setActive.mockResolvedValue(false);
    await expect(service.activate('nobody')).rejects.toThrow(
      NotFoundException,
    );
  });
});
