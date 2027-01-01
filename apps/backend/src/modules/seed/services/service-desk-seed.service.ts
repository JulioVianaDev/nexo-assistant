import { randomUUID } from 'node:crypto';
import { Injectable, Logger } from '@nestjs/common';
import { ModuleRef } from '@nestjs/core';
import { ConfigService } from '@nestjs/config';
import { InjectDataSource } from '@nestjs/typeorm';
import { DataSource, EntityManager } from 'typeorm';
import { SAMPLE_DECISION_DETAIL } from '@global-types/entities/assist-conversation.entity-type';
import type {
  IAssistDecisionTrace,
  IAssistMessageEntity,
} from '@global-types/entities/assist-conversation.entity-type';
import { Role } from 'src/infra/postgres-databases/main/entities/enums';
import { UserEntity } from 'src/infra/postgres-databases/main/entities/user.entity';
import { AssistAgentEntity } from 'src/infra/postgres-databases/tenant/entities/assist-agent.entity';
import { AssistConversationEntity } from 'src/infra/postgres-databases/tenant/entities/assist-conversation.entity';
import { AssistMessageEntity } from 'src/infra/postgres-databases/tenant/entities/assist-message.entity';
import { EmployeeEntity } from 'src/infra/postgres-databases/tenant/entities/employee.entity';
import { HelpArticleEntity } from 'src/infra/postgres-databases/tenant/entities/help-article.entity';
import { TicketEventEntity } from 'src/infra/postgres-databases/tenant/entities/ticket-event.entity';
import { TicketEntity } from 'src/infra/postgres-databases/tenant/entities/ticket.entity';
import { TenantsService } from 'src/infra/postgres-databases/tenant/tenant.service';
import { UserTenantViewCacheService } from 'src/infra/postgres-databases/tenant/user-tenant-view-cache.service';
import { getTenantConnection } from 'src/infra/postgres-databases/tenant/utils';
import { defaultAssistAgent } from 'src/modules/assist/services/assist-settings.service';
import { addBusinessHours } from 'src/modules/ticket/domain/ticket-sla';
import { UserService } from 'src/modules/user/services/user.service';
import {
  serviceDeskArticles,
  serviceDeskEmployees,
  serviceDeskTickets,
} from '../data/service-desk.seed';

const DAY_MS = 24 * 60 * 60 * 1000;
const MINUTE_MS = 60 * 1000;
/** Owner of the demo tenant: the first seeded analyst. */
const OWNER_KEY = 'rafael';

type SampleMessage = Pick<
  IAssistMessageEntity,
  'role' | 'authorName' | 'content'
> & { decision?: IAssistDecisionTrace };

/** Demo tenant "Nexo": employees, help center, tickets and conversations. */
@Injectable()
export class ServiceDeskSeedService {
  private readonly logger = new Logger(ServiceDeskSeedService.name);

  constructor(
    private readonly moduleRef: ModuleRef,
    @InjectDataSource() private readonly dataSource: DataSource,
    private readonly tenantsService: TenantsService,
    private readonly tenantViewCache: UserTenantViewCacheService,
    private readonly config: ConfigService,
  ) {}

  /** Each step fills only what is missing, so running it twice is safe. */
  async seed(): Promise<void> {
    const userIds = await this.seedUsers();
    const ownerId = userIds.get(OWNER_KEY)!;
    const tenant =
      (await this.tenantsService.findByUserId(ownerId)) ??
      (await this.tenantsService.createTenant(ownerId));

    for (const userId of userIds.values()) {
      await this.dataSource
        .getRepository(UserEntity)
        .update(userId, { currentTenantViewId: tenant.id });
      await this.linkToTenant(userId, tenant.id);
      await this.tenantViewCache.set(userId, tenant.id);
    }

    await this.giveAdminATenant(tenant.id);

    const connection = await getTenantConnection(tenant.id);
    const agents = connection.getRepository(AssistAgentEntity);
    if ((await agents.count()) === 0) {
      await agents.insert({
        ...defaultAssistAgent(this.config),
        isActive: true,
      });
    }
    await connection.transaction(async (manager) => {
      if ((await manager.count(EmployeeEntity)) > 0) {
        this.logger.log('Service desk data already seeded');
        return;
      }
      await this.seedEmployees(manager, userIds);
      await manager.insert(HelpArticleEntity, serviceDeskArticles);
      await this.seedTickets(manager, userIds);
      await this.seedConversations(manager, userIds);
      this.logger.log(`Service desk seeded in tenant ${tenant.id}`);
    });
  }

  /** The panel works on the current tenant; keep one already chosen. */
  private async giveAdminATenant(tenantId: string): Promise<void> {
    const users = this.dataSource.getRepository(UserEntity);
    const admin = await users.findOne({
      where: { email: 'admin@admin.com' },
    });
    if (!admin) return;
    await this.linkToTenant(admin.id, tenantId);
    if (admin.currentTenantViewId) return;
    await users.update(admin.id, { currentTenantViewId: tenantId });
    await this.tenantViewCache.set(admin.id, tenantId);
  }

  /** The table has no unique key, so check first: the seed may run twice. */
  private async linkToTenant(
    userId: string,
    tenantId: string,
  ): Promise<void> {
    await this.dataSource.query(
      `INSERT INTO "pivot_relation_user_tenant" ("userId", "tenantId")
       SELECT $1::uuid, $2::uuid WHERE NOT EXISTS (
         SELECT 1 FROM "pivot_relation_user_tenant" WHERE "userId" = $1::uuid AND "tenantId" = $2::uuid
       )`,
      [userId, tenantId],
    );
  }

  private async seedUsers(): Promise<Map<string, string>> {
    const userService = await this.moduleRef.resolve(
      UserService,
      undefined,
      { strict: false },
    );
    const repository = this.dataSource.getRepository(UserEntity);
    const ids = new Map<string, string>();
    for (const employee of serviceDeskEmployees) {
      let user: { id: string } | null = await repository.findOne({
        where: { email: employee.email },
      });
      if (!user) {
        user = await userService.createUser(
          {
            name: employee.name,
            email: employee.email,
            // With no password set and demo login off, nobody gets in.
            password:
              this.config.get<string>('serviceDesk.seedDemoPassword') ??
              randomUUID(),
            role: Role.USER,
            language: 'pt-BR',
          },
        );
        await repository.update(user!.id, { isDemoAccount: true });
      }
      ids.set(employee.key, user!.id);
    }
    return ids;
  }

  private async seedEmployees(
    manager: EntityManager,
    userIds: Map<string, string>,
  ): Promise<void> {
    await manager.insert(
      EmployeeEntity,
      serviceDeskEmployees.map(({ key, ...employee }) => ({
        ...employee,
        userId: userIds.get(key),
        supportTeam: employee.supportTeam ?? null,
        deviceOs: employee.deviceOs ?? null,
      })),
    );
  }

  private async seedTickets(
    manager: EntityManager,
    userIds: Map<string, string>,
  ): Promise<void> {
    for (const seed of serviceDeskTickets) {
      const {
        owner,
        createdDaysAgo,
        supportDaysAgo,
        resolvedDaysAgo,
        lastEvent,
        ...data
      } = seed;
      const createdAt = daysAgo(createdDaysAgo);
      const supportAt =
        supportDaysAgo === undefined ? null : daysAgo(supportDaysAgo);
      const { identifiers } = await manager.insert(TicketEntity, {
        ...data,
        requesterId: userIds.get(owner),
        createdAt,
        updatedAt: supportAt ?? createdAt,
        lastSupportUpdateAt: supportAt,
        resolvedAt:
          resolvedDaysAgo === undefined
            ? null
            : daysAgo(resolvedDaysAgo),
      });
      await manager.insert(TicketEventEntity, {
        ticketId: identifiers[0].id,
        kind: lastEvent.kind,
        description: lastEvent.text,
        authorName: lastEvent.author,
        createdAt: supportAt ?? createdAt,
      });
    }
  }

  /** Gives the analyst console something to show on the first login. */
  private async seedConversations(
    manager: EntityManager,
    userIds: Map<string, string>,
  ): Promise<void> {
    const now = new Date();
    const contactDueAt = addBusinessHours(now, 2);
    await this.saveConversation(
      manager,
      {
        requesterId: userIds.get('carla'),
        mode: 'WAITING_ANALYST',
        ticketNumber: 'REQ-10431',
        transferReason: 'PEDIDO_DO_FUNCIONARIO',
        transferSummary:
          'Carla precisa do perfil de aprovação no SAP ainda hoje. O REQ-10431 está sem resposta há 5 dias.',
        transferredAt: now,
        contactDueAt,
        lastConfidence: 0.95,
        analystUnread: 1,
      },
      [
        {
          role: 'EMPLOYEE',
          authorName: 'Carla Mendes',
          content:
            'Preciso de acesso ao SAP ainda hoje. Quero falar com um analista.',
        },
        {
          role: 'AGENT',
          authorName: 'Nexo Assist',
          content:
            'Encaminhei para o Suporte N2. Um analista vai falar com você em até 2 h úteis.',
          decision: sampleDecision(
            'Carla quer falar com um analista sobre o acesso ao SAP.',
            'Pedido explícito de atendimento humano e chamado atrasado.',
            0.95,
          ),
        },
      ],
    );
    await this.saveConversation(
      manager,
      {
        requesterId: userIds.get('bruno'),
        mode: 'WAITING_ANALYST',
        transferReason: 'BAIXA_CONFIANCA',
        transferSummary:
          'O sistema do armazém alterna entre dois erros sem relação clara. Bruno já reiniciou o computador.',
        transferredAt: now,
        contactDueAt,
        lastConfidence: 0.41,
        analystUnread: 1,
      },
      [
        {
          role: 'EMPLOYEE',
          authorName: 'Bruno Tavares',
          content:
            'O sistema do armazém às vezes abre em branco e às vezes pede um certificado. Já reiniciei.',
        },
        {
          role: 'AGENT',
          authorName: 'Nexo Assist',
          content:
            'Não tenho segurança para resolver isso sozinho. Encaminhei para o Suporte N2. Um analista vai falar com você em até 2 h úteis.',
          decision: sampleDecision(
            'O sistema do armazém falha de duas formas diferentes.',
            'Nenhum artigo cobre os sintomas e a causa não está clara.',
            0.41,
          ),
        },
      ],
    );
  }

  private async saveConversation(
    manager: EntityManager,
    data: Partial<AssistConversationEntity>,
    messages: SampleMessage[],
  ): Promise<void> {
    const last = messages[messages.length - 1];
    const lastMessageAt = new Date();
    const { identifiers } = await manager.insert(
      AssistConversationEntity,
      {
        ...data,
        sessionMessageCount: 1,
        lastMessageAt,
        lastMessagePreview: last.content.slice(0, 120),
        lastMessageRole: last.role,
      },
    );
    for (const [index, message] of messages.entries()) {
      await manager.save(
        manager.create(AssistMessageEntity, {
          ...message,
          conversationId: identifiers[0].id,
          blocks: [],
          decision: message.decision ?? null,
          createdAt: new Date(
            lastMessageAt.getTime() -
              (messages.length - 1 - index) * MINUTE_MS,
          ),
        }),
      );
    }
  }
}

function daysAgo(days: number): Date {
  return new Date(Date.now() - days * DAY_MS);
}

function sampleDecision(
  understanding: string,
  reason: string,
  confidence: number,
): IAssistDecisionTrace {
  return {
    understanding,
    reason,
    proposedAction: 'TRANSFERIR',
    action: 'TRANSFERIR',
    confidence,
    steps: [
      {
        key: 'transfer',
        label: 'chamou um analista',
        status: 'DONE',
        detail: SAMPLE_DECISION_DETAIL,
        durationMs: 0,
      },
    ],
    policyNotes: [],
    sources: [],
    model: null,
    latencyMs: 0,
    usage: null,
  };
}
