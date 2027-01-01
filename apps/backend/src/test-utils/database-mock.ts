/**
 * Mocks of the repositories injected through REPOSITORY_TOKENS_MAIN, so the
 * tests need no database.
 */
export function mockMainRepository(
  token: symbol,
  mock: Record<string, jest.Mock>,
) {
  return { provide: token, useValue: mock };
}

export function createMockUserRepository() {
  return {
    createUser: jest.fn(),
    createTenantUser: jest.fn(),
    getAll: jest.fn(),
    setActive: jest.fn(),
    setPassword: jest.fn(),
    getUserById: jest.fn(),
    getUserByEmail: jest.fn(),
    comparePassword: jest.fn(),
  };
}
