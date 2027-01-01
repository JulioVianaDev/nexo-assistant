import { Inject, Injectable } from '@nestjs/common';
import {
  EntityManager,
  FindOptionsWhere,
  IsNull,
  Not,
  Repository,
  SelectQueryBuilder,
} from 'typeorm';
import type {
  AssistDraftStatus,
  IAssistConversationEntity,
  IAssistConversationListItem,
  IAssistDraftEntity,
  IAssistDraftPayload,
  IAssistMessageEntity,
} from '@global-types/entities/assist-conversation.entity-type';
import {
  ASSIST_CONSOLE_FILTERS,
  AssistConsoleFilter,
  IGetAllAssistConsoleConversationsParams,
} from '@global-types/params/assist-console.params';
import type { IGetAllAssistConsoleConversationsResponse } from '@global-types/responses/assist-conversation.response';
import { AssistConversationEntity } from '../../entities/assist-conversation.entity';
import { AssistDraftEntity } from '../../entities/assist-draft.entity';
import { AssistMessageEntity } from '../../entities/assist-message.entity';
import { EmployeeEntity } from '../../entities/employee.entity';
import { TENANT_CONNECTION } from '../../tenant.module';
import { BaseTypeOrmRepository } from '../base.typeorm.repository';
import {
  AssistConversationChanges,
  AssistConversationGuard,
  IAssistConversationContractRepository,
  NewAssistDraft,
  NewAssistMessage,
} from './assist-conversation.contract.repository';

const PREVIEW_LENGTH = 120;

type ConversationRow = AssistConversationEntity & {
  requester: EmployeeEntity;
};

@Injectable()
export class AssistConversationTypeOrmRepository
  extends BaseTypeOrmRepository
  implements IAssistConversationContractRepository
{
  // Repositories resolve on use, so the auth guard answers before them.
  constructor(
    @Inject(TENANT_CONNECTION)
    entityManager: EntityManager | null,
  ) {
    super(entityManager);
  }

  private get repo(): Repository<AssistConversationEntity> {
    return this.getManager().getRepository(AssistConversationEntity);
  }

  private get messageRepo(): Repository<AssistMessageEntity> {
    return this.getManager().getRepository(AssistMessageEntity);
  }

  private get draftRepo(): Repository<AssistDraftEntity> {
    return this.getManager().getRepository(AssistDraftEntity);
  }

  async getLatestByRequester(
    requesterId: string,
  ): Promise<IAssistConversationEntity | null> {
    return this.repo.findOne({
      where: { requesterId },
      order: { createdAt: 'DESC' },
    });
  }

  async getById(
    id: string,
  ): Promise<IAssistConversationEntity | null> {
    return this.repo.findOne({ where: { id } });
  }

  async open(
    requesterId: string,
  ): Promise<IAssistConversationEntity> {
    // The partial unique index decides when two tabs race.
    await this.repo
      .createQueryBuilder()
      .insert()
      .values({ requesterId })
      .orIgnore()
      .execute();
    return this.repo.findOneOrFail({
      where: { requesterId, status: 'OPEN' },
    });
  }

  async getAttendedBy(
    analystId: string,
  ): Promise<IAssistConversationEntity[]> {
    return this.repo.find({
      where: { analystId, mode: 'ANALYST', status: 'OPEN' },
    });
  }

  async getAllForConsole(
    params: IGetAllAssistConsoleConversationsParams,
    analystId: string,
  ): Promise<IGetAllAssistConsoleConversationsResponse> {
    const {
      page = 1,
      pageSize = 30,
      filter = 'TODAS',
      search,
    } = params;

    const query = this.consoleQuery(search);
    this.applyFilter(query, filter, analystId);
    if (filter === 'PARA_VOCE') {
      query.orderBy('conversation.contactDueAt', 'ASC');
    } else {
      query.orderBy('conversation.lastMessageAt', 'DESC');
    }

    const [[rows, total], counts] = await Promise.all([
      query
        .skip((page - 1) * pageSize)
        .take(pageSize)
        .getManyAndCount(),
      this.countFilters(analystId),
    ]);

    return {
      data: (rows as ConversationRow[]).map((row) =>
        this.toListItem(row),
      ),
      counts,
      metadata: {
        page,
        total,
        hasNextPage: total > page * pageSize,
        hasPreviousPage: page > 1,
        lastPage: Math.max(1, Math.ceil(total / pageSize)),
      },
    };
  }

  async update(
    id: string,
    changes: AssistConversationChanges,
  ): Promise<void> {
    await this.repo.update(id, changes);
  }

  async updateIf(
    id: string,
    guard: AssistConversationGuard,
    changes: AssistConversationChanges,
  ): Promise<boolean> {
    const where: FindOptionsWhere<AssistConversationEntity> = { id };
    if (guard.mode) where.mode = guard.mode;
    if (guard.status) where.status = guard.status;
    if (guard.analystId !== undefined) {
      where.analystId = guard.analystId ?? IsNull();
    }
    const result = await this.repo.update(where, changes);
    return result.affected === 1;
  }

  async acquireTurn(id: string, staleMs: number): Promise<boolean> {
    const now = new Date();
    const result = await this.repo
      .createQueryBuilder()
      .update()
      .set({ processingSince: now })
      .where('id = :id', { id })
      .andWhere(
        '("processingSince" IS NULL OR "processingSince" < :stale)',
        { stale: new Date(now.getTime() - staleMs) },
      )
      .execute();
    return result.affected === 1;
  }

  async releaseTurn(id: string): Promise<void> {
    await this.repo.update(id, { processingSince: null });
  }

  async getMessages(
    conversationId: string,
  ): Promise<IAssistMessageEntity[]> {
    return this.messageRepo.find({
      where: { conversationId },
      order: { createdAt: 'ASC' },
    });
  }

  async addMessage(
    data: NewAssistMessage,
  ): Promise<IAssistMessageEntity> {
    const message = await this.messageRepo.save(
      this.messageRepo.create({ ...data, createdAt: new Date() }),
    );
    if (data.role !== 'SYSTEM') {
      await this.repo.update(data.conversationId, {
        lastMessageAt: message.createdAt,
        lastMessagePreview: data.content.slice(0, PREVIEW_LENGTH),
        lastMessageRole: data.role,
      });
    }
    if (data.role === 'EMPLOYEE') {
      // Unread by analysts only matters once the agent is out.
      await this.repo.increment(
        { id: data.conversationId, mode: Not('AGENT') },
        'analystUnread',
        1,
      );
    }
    return message;
  }

  async getDrafts(
    conversationId: string,
  ): Promise<IAssistDraftEntity[]> {
    return this.draftRepo.find({
      where: { conversationId },
      order: { createdAt: 'ASC' },
    });
  }

  async getDraftById(
    conversationId: string,
    draftId: string,
  ): Promise<IAssistDraftEntity | null> {
    return this.draftRepo.findOne({
      where: { id: draftId, conversationId },
    });
  }

  async createDraft(
    data: NewAssistDraft,
  ): Promise<IAssistDraftEntity> {
    return this.getManager().transaction(async (manager) => {
      const repo = manager.getRepository(AssistDraftEntity);
      await repo.update(
        {
          conversationId: data.conversationId,
          status: 'PENDING',
        },
        { status: 'SUPERSEDED' },
      );
      return repo.save(repo.create(data));
    });
  }

  async updateDraftPayload(
    draftId: string,
    payload: IAssistDraftPayload,
  ): Promise<boolean> {
    const result = await this.draftRepo.update(
      { id: draftId, status: 'PENDING' },
      { payload },
    );
    return result.affected === 1;
  }

  async moveDraft(
    draftId: string,
    from: AssistDraftStatus,
    to: AssistDraftStatus,
    ticketNumber?: string,
  ): Promise<boolean> {
    const result = await this.draftRepo.update(
      { id: draftId, status: from },
      { status: to, ...(ticketNumber ? { ticketNumber } : {}) },
    );
    return result.affected === 1;
  }

  private consoleQuery(
    search?: string,
  ): SelectQueryBuilder<AssistConversationEntity> {
    const query = this.repo
      .createQueryBuilder('conversation')
      .innerJoinAndMapOne(
        'conversation.requester',
        EmployeeEntity,
        'employee',
        'employee."userId" = conversation."requesterId"',
      )
      .where('conversation.lastMessageAt IS NOT NULL');
    const term = search?.trim();
    if (term) {
      query.andWhere(
        '(employee.name ILIKE :term OR conversation.ticketNumber ILIKE :term OR conversation.lastMessagePreview ILIKE :term)',
        { term: `%${term.replace(/[\\%_]/g, '\\$&')}%` },
      );
    }
    return query;
  }

  private applyFilter(
    query: SelectQueryBuilder<AssistConversationEntity>,
    filter: AssistConsoleFilter,
    analystId: string,
  ): void {
    if (filter === 'TODAS') return;
    query.andWhere('conversation.status = :status', {
      status: filter === 'ENCERRADAS' ? 'CLOSED' : 'OPEN',
    });
    if (filter === 'PARA_VOCE') {
      query.andWhere(`conversation.mode = 'WAITING_ANALYST'`);
    } else if (filter === 'COM_O_AGENT') {
      query.andWhere(`conversation.mode = 'AGENT'`);
    } else if (filter === 'MINHAS') {
      query
        .andWhere(`conversation.mode = 'ANALYST'`)
        .andWhere('conversation.analystId = :analystId', {
          analystId,
        });
    }
  }

  private async countFilters(
    analystId: string,
  ): Promise<Record<AssistConsoleFilter, number>> {
    const totals = await Promise.all(
      ASSIST_CONSOLE_FILTERS.map((filter) => {
        const query = this.consoleQuery();
        this.applyFilter(query, filter, analystId);
        return query.getCount();
      }),
    );
    return Object.fromEntries(
      ASSIST_CONSOLE_FILTERS.map((filter, index) => [
        filter,
        totals[index],
      ]),
    ) as Record<AssistConsoleFilter, number>;
  }

  private toListItem(
    row: ConversationRow,
  ): IAssistConversationListItem {
    const { requester, ...conversation } = row;
    return {
      ...conversation,
      requester: {
        userId: requester.userId,
        name: requester.name,
        email: requester.email,
        department: requester.department,
      },
    };
  }
}
