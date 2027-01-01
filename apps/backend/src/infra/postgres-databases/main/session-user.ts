import { DataSource } from 'typeorm';
import type { RoleType } from '@global-types/entities/user.entity-type';
import { UserEntity } from './entities/user.entity';

/**
 * Account behind a login token, or null when it was removed or deactivated,
 * or when the password changed after the token was issued (`iat`, seconds).
 * Outside the repository because Passport and the socket have no request scope.
 */
export async function findSessionUser(
  dataSource: DataSource,
  token: { userId?: string; iat?: number },
): Promise<{ id: string; role: RoleType } | null> {
  if (!token.userId) return null;
  const user = await dataSource.getRepository(UserEntity).findOne({
    where: { id: token.userId },
    select: { id: true, role: true, deletedAt: true, passwordChangedAt: true },
  });
  if (!user || user.deletedAt) return null;
  const changedAt = user.passwordChangedAt?.getTime() ?? 0;
  if ((token.iat ?? 0) < Math.floor(changedAt / 1000)) return null;
  return { id: user.id, role: user.role };
}
