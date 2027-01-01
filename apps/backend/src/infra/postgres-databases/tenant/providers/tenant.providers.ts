import { Provider, Scope } from '@nestjs/common';
import { REPOSITORY_TOKENS_TENANT } from 'src/infra/postgres-databases/tenant/repository-tokens';

// TypeORM repository implementations - inject TENANT_CONNECTION (EntityManager)
import { AssistSettingsTypeOrmRepository } from '../repositories/assist-settings/assist-settings.typeorm.repository';
import { AssistUsageTypeOrmRepository } from '../repositories/assist-usage/assist-usage.typeorm.repository';
import { EmployeeTypeOrmRepository } from '../repositories/employee/employee.typeorm.repository';
import { HelpArticleTypeOrmRepository } from '../repositories/help-article/help-article.typeorm.repository';
import { TicketTypeOrmRepository } from '../repositories/ticket/ticket.typeorm.repository';
import { AssistConversationTypeOrmRepository } from '../repositories/assist-conversation/assist-conversation.typeorm.repository';
/**
 * TypeORM repository providers - use TENANT_CONNECTION (EntityManager) for tenant-scoped queries.
 * Request-scoped because TENANT_CONNECTION is per-request.
 */
export const typeOrmRepositoryTenantProviders: Provider[] = [
  {
    provide: REPOSITORY_TOKENS_TENANT.ASSIST_SETTINGS_REPOSITORY,
    useClass: AssistSettingsTypeOrmRepository,
  },
  {
    provide: REPOSITORY_TOKENS_TENANT.ASSIST_USAGE_REPOSITORY,
    useClass: AssistUsageTypeOrmRepository,
    scope: Scope.REQUEST,
  },
  {
    provide: REPOSITORY_TOKENS_TENANT.EMPLOYEE_REPOSITORY,
    useClass: EmployeeTypeOrmRepository,
    scope: Scope.REQUEST,
  },
  {
    provide: REPOSITORY_TOKENS_TENANT.HELP_ARTICLE_REPOSITORY,
    useClass: HelpArticleTypeOrmRepository,
    scope: Scope.REQUEST,
  },
  {
    provide: REPOSITORY_TOKENS_TENANT.TICKET_REPOSITORY,
    useClass: TicketTypeOrmRepository,
    scope: Scope.REQUEST,
  },
  {
    provide: REPOSITORY_TOKENS_TENANT.ASSIST_CONVERSATION_REPOSITORY,
    useClass: AssistConversationTypeOrmRepository,
    scope: Scope.REQUEST,
  },
];
