import { UnauthorizedException } from '@nestjs/common';
import { JwtStrategy } from './jwt.strategy';

function setup(row: unknown) {
  return new JwtStrategy(
    { get: () => 'secret' } as never,
    {
      getRepository: () => ({ findOne: jest.fn().mockResolvedValue(row) }),
    } as never,
  );
}

describe('JwtStrategy', () => {
  const token = { userId: 'u1', role: 'ADMIN' };

  it('trusts the role in the database, not the one in the token', async () => {
    const strategy = setup({ id: 'u1', role: 'USER', deletedAt: null });
    await expect(strategy.validate(token)).resolves.toMatchObject({
      id: 'u1',
      role: 'USER',
    });
  });

  it('refuses tokens issued before the password changed', async () => {
    const row = {
      id: 'u1',
      role: 'USER',
      deletedAt: null,
      passwordChangedAt: new Date(100_900),
    };
    await expect(
      setup(row).validate({ ...token, iat: 99 }),
    ).rejects.toThrow(UnauthorizedException);
    // Same second: the token issued by the change itself.
    await expect(
      setup(row).validate({ ...token, iat: 100 }),
    ).resolves.toMatchObject({ id: 'u1' });
  });

  it('refuses deactivated and removed accounts', async () => {
    for (const row of [
      { id: 'u1', role: 'USER', deletedAt: new Date() },
      null,
    ]) {
      await expect(setup(row).validate(token)).rejects.toThrow(
        UnauthorizedException,
      );
    }
  });
});
