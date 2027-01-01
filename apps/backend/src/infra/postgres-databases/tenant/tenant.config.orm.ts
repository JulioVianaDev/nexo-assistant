import { DataSourceOptions } from 'typeorm';
import { mainConfig } from '../main/main.config.orm';

/** Used only when running migrations inside a tenant schema (tenant_1, tenant_2, ...). Never run in public. */
export const tenantConfig: DataSourceOptions = {
  ...mainConfig,
  // Tenant entities only. Users live in the main DB.
  entities: [
    __dirname + '/entities/employee.entity{.ts,.js}',
    __dirname + '/entities/help-article.entity{.ts,.js}',
    __dirname + '/entities/ticket.entity{.ts,.js}',
    __dirname + '/entities/ticket-event.entity{.ts,.js}',
    __dirname + '/entities/assist-conversation.entity{.ts,.js}',
    __dirname + '/entities/assist-message.entity{.ts,.js}',
    __dirname + '/entities/assist-draft.entity{.ts,.js}',
    __dirname + '/entities/assist-agent.entity{.ts,.js}',
    __dirname + '/entities/assist-provider-key.entity{.ts,.js}',
  ],
  // Only match migration files (timestamp-Name). Two patterns so both .ts (dev) and .js (compiled) are found
  migrations: [
    __dirname + '/migrations/*-*.ts',
    __dirname + '/migrations/*-*.js',
  ],
};
