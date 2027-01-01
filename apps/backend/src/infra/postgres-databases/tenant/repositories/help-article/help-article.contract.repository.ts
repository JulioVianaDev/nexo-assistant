import type { IHelpArticleEntity } from '@global-types/entities/help-article.entity-type';

export abstract class IHelpArticleContractRepository {
  abstract getAll(): Promise<IHelpArticleEntity[]>;
}
