/** Mocks of services used by several specs. */
export function createMockJwtService() {
  return {
    sign: jest.fn().mockReturnValue('mock-jwt-token'),
    verify: jest.fn().mockReturnValue({ userId: 'user-1', role: 'USER' }),
  };
}

export function createMockConfigService() {
  const config: Record<string, string> = { JWT_SECRET: 'test-secret' };
  return {
    get: jest.fn((key: string) => config[key]),
  };
}

export function createMockTranslatorService() {
  return {
    authMessage: jest.fn((key: string) => `translated:${key}`),
  };
}
