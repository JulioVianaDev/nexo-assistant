import * as fs from 'fs';
import * as path from 'path';
import * as dotenv from 'dotenv';

export const rootPath = path.resolve(__dirname, '../../../../');

const envFilePath = path.resolve(rootPath, '.env');

/** Raw `.env` parse — avoids `$` expansion that breaks keys and passwords. */
let parsedEnvFile: Record<string, string> | null = null;

function getParsedEnvFile(): Record<string, string> {
  if (parsedEnvFile) {
    return parsedEnvFile;
  }
  if (!fs.existsSync(envFilePath)) {
    parsedEnvFile = {};
    return parsedEnvFile;
  }
  parsedEnvFile = dotenv.parse(fs.readFileSync(envFilePath));
  return parsedEnvFile;
}

// Load into process.env; override so corrupted/empty values get replaced.
dotenv.config({ path: envFilePath, override: true });

function env(key: string, defaultValue?: string): string | undefined {
  const fromProcess = process.env[key];
  if (fromProcess !== undefined && fromProcess !== '') {
    return fromProcess;
  }

  const fromFile = getParsedEnvFile()[key];
  if (fromFile !== undefined && fromFile !== '') {
    return fromFile;
  }

  return defaultValue;
}

function envInt(key: string, defaultValue: number): number {
  const value = env(key);
  if (value === undefined) {
    return defaultValue;
  }
  const parsed = parseInt(value, 10);
  return Number.isNaN(parsed) ? defaultValue : parsed;
}

export function coercePgPassword(): string {
  const value = env('DB_PASSWORD') ?? env('POSTGRES_PASSWORD');
  if (value === undefined || value === null) {
    return '';
  }
  return String(value);
}

export function buildAppConfig() {
  const redisHost = env('REDIS_HOST', 'localhost')!;
  const redisPort = envInt('REDIS_PORT', 6379);
  const redisPassword = env('REDIS_PASSWORD');

  return {
    nestPort: envInt('NEST_PORT', 8080),
    rootPath,
    JWT_SECRET: env('JWT_SECRET'),
    BCRYPT_SALT_ROUNDS: envInt('BCRYPT_SALT_ROUNDS', 10),
    database: {
      host: env('DB_HOST', 'localhost'),
      port: envInt('DB_PORT', 5432),
      username:
        env('DB_USERNAME') ?? env('POSTGRES_USER', 'postgres'),
      password: coercePgPassword(),
      name: env('DB_NAME') ?? env('POSTGRES_DB', 'postgres'),
    },
    redis: {
      host: redisHost,
      port: redisPort,
      password: redisPassword,
    },
    REDIS_HOST: redisHost,
    REDIS_PORT: redisPort,
    REDIS_PASSWORD: redisPassword,
    ai: {
      openaiApiKey: env('OPENAI_API_KEY'),
      anthropicApiKey: env('ANTHROPIC_API_KEY'),
    },
    serviceDesk: {
      demoLoginEnabled: env('DEMO_LOGIN_ENABLED') === 'true',
      /** Used only when the seed creates the accounts. */
      seedAdminPassword: env('SEED_ADMIN_PASSWORD', 'admin')!,
      seedDemoPassword: env('SEED_DEMO_PASSWORD'),
      /** Encrypts provider keys saved in the panel. */
      settingsSecret:
        env('SETTINGS_ENCRYPTION_KEY') ?? env('JWT_SECRET'),
      agentProvider: env('AGENT_PROVIDER', 'OPENAI')!,
      agentModel: env('AGENT_MODEL', 'gpt-6.2-sol')!,
      agentEffort: env('AGENT_EFFORT', 'low')!,
      openaiBaseUrl: env('OPENAI_BASE_URL'),
      anthropicBaseUrl: env('ANTHROPIC_BASE_URL'),
      agentTimeoutMs: envInt('AGENT_TIMEOUT_MS', 45000),
      sessionMessageLimit: envInt('AGENT_SESSION_MESSAGE_LIMIT', 30),
      sessionIdleHours: envInt('AGENT_SESSION_IDLE_HOURS', 4),
      /** Simulated legacy: chance (%) of an outage per call, and its length. */
      ticketOutagePercent: envInt('TICKET_SERVICE_OUTAGE_PERCENT', 5),
      ticketOutageMs: envInt('TICKET_SERVICE_OUTAGE_MS', 2000),
      ticketLatencyMs: envInt('TICKET_SERVICE_LATENCY_MS', 150),
    },
  };
}

export const configuration = () => buildAppConfig();
