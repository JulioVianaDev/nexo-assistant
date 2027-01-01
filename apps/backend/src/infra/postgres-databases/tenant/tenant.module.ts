import { Global, Module, Scope } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { ClsService } from 'nestjs-cls';
import { EntityManager } from 'typeorm';
import { getTenantConnection } from './utils';
import { TypeOrmModule } from '@nestjs/typeorm';
import { TenantClsSetupService } from './tenant-cls-setup.service';
import { UserTenantViewCacheService } from './user-tenant-view-cache.service';
import { AssistAgentEntity } from './entities/assist-agent.entity';
import { AssistProviderKeyEntity } from './entities/assist-provider-key.entity';
import { EmployeeEntity } from './entities/employee.entity';
import { HelpArticleEntity } from './entities/help-article.entity';
import { TicketEntity } from './entities/ticket.entity';
import { TicketEventEntity } from './entities/ticket-event.entity';
import { AssistConversationEntity } from './entities/assist-conversation.entity';
import { AssistMessageEntity } from './entities/assist-message.entity';
import { AssistDraftEntity } from './entities/assist-draft.entity';

/** Inject this token to get the current tenant's EntityManager (null if no tenant in context). */
export const TENANT_CONNECTION = Symbol('TENANT_CONNECTION');

const connectionFactory = {
  provide: TENANT_CONNECTION,
  scope: Scope.REQUEST,
  useFactory: async (
    cls: ClsService,
  ): Promise<EntityManager | null> => {
    const tenantId = cls.get<string>('tenantId');
    if (!tenantId) return null;

    const connection = await getTenantConnection(tenantId);
    // Use the default manager — do not create a QueryRunner per request without
    // releasing it; that holds pool connections until timeout (poolSize is small).
    return connection.manager;
  },
  inject: [ClsService],
};

@Global()
@Module({
  imports: [
    JwtModule.registerAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => ({
        secret: configService.get<string>('JWT_SECRET'),
        signOptions: { expiresIn: '10h' },
      }),
    }),
    TypeOrmModule.forFeature([
      EmployeeEntity,
      HelpArticleEntity,
      TicketEntity,
      TicketEventEntity,
      AssistConversationEntity,
      AssistMessageEntity,
      AssistDraftEntity,
      AssistAgentEntity,
      AssistProviderKeyEntity,
    ]),
  ],
  providers: [
    connectionFactory,
    TenantClsSetupService,
    UserTenantViewCacheService,
  ],
  exports: [
    TENANT_CONNECTION,
    TenantClsSetupService,
    UserTenantViewCacheService,
  ],
})
export class TenancyModule {}
