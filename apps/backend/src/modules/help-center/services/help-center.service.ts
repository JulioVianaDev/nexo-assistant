import { Inject, Injectable } from '@nestjs/common';
import type { IHelpArticleEntity } from '@global-types/entities/help-article.entity-type';
import { REPOSITORY_TOKENS_TENANT } from 'src/infra/postgres-databases/tenant/repository-tokens';
import { IHelpArticleContractRepository } from 'src/infra/postgres-databases/tenant/repositories/help-article/help-article.contract.repository';
import { textTokens } from 'src/modules/common/text-similarity';

const MAX_RESULTS = 3;
const KEYWORD_WEIGHT = 3;
const TITLE_WEIGHT = 2;

/**
 * Lexical search. With 5–10 short articles it is precise, instant and free;
 * a vector index would only pay off with a much larger base.
 */
@Injectable()
export class HelpCenterService {
  constructor(
    @Inject(REPOSITORY_TOKENS_TENANT.HELP_ARTICLE_REPOSITORY)
    private readonly articleRepository: IHelpArticleContractRepository,
  ) {}

  async search(query: string): Promise<IHelpArticleEntity[]> {
    const wanted = textTokens(query);
    if (wanted.size === 0) return [];
    const articles = await this.articleRepository.getAll();

    return articles
      .map((article) => ({
        article,
        score: this.score(article, wanted),
      }))
      .filter(({ score }) => score > 1)
      .sort((a, b) => b.score - a.score)
      .slice(0, MAX_RESULTS)
      .map(({ article }) => article);
  }

  private score(
    article: IHelpArticleEntity,
    wanted: Set<string>,
  ): number {
    const keywords = textTokens(article.keywords.join(' '));
    const title = textTokens(article.title);
    const content = textTokens(article.content);
    let score = 0;
    for (const token of wanted) {
      if (keywords.has(token)) score += KEYWORD_WEIGHT;
      if (title.has(token)) score += TITLE_WEIGHT;
      if (content.has(token)) score += 1;
    }
    return score;
  }
}
