import { Inject, Injectable } from '@nestjs/common';
import { EntityManager, Repository } from 'typeorm';
import type { IHelpArticleEntity } from '@global-types/entities/help-article.entity-type';
import { HelpArticleEntity } from '../../entities/help-article.entity';
import { TENANT_CONNECTION } from '../../tenant.module';
import { BaseTypeOrmRepository } from '../base.typeorm.repository';
import { IHelpArticleContractRepository } from './help-article.contract.repository';

@Injectable()
export class HelpArticleTypeOrmRepository
  extends BaseTypeOrmRepository
  implements IHelpArticleContractRepository
{
  // Repositories resolve on use, so the auth guard answers before them.
  constructor(
    @Inject(TENANT_CONNECTION)
    entityManager: EntityManager | null,
  ) {
    super(entityManager);
  }

  private get repo(): Repository<HelpArticleEntity> {
    return this.getManager().getRepository(HelpArticleEntity);
  }

  async getAll(): Promise<IHelpArticleEntity[]> {
    return this.repo.find({ order: { code: 'ASC' } });
  }
}
