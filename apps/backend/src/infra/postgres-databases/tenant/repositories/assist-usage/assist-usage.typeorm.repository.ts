import { Inject, Injectable } from '@nestjs/common';
import { EntityManager } from 'typeorm';
import { SAMPLE_DECISION_DETAIL } from '@global-types/entities/assist-conversation.entity-type';
import type { IGetAssistUsageParams } from '@global-types/params/assist-usage.params';
import type {
  IAssistUsageTotals,
  IGetAssistUsageResponse,
} from '@global-types/responses/assist-usage.response';
import { SERVICE_DESK_TIMEZONE } from 'src/modules/ticket/domain/ticket-sla';
import { TENANT_CONNECTION } from '../../tenant.module';
import { BaseTypeOrmRepository } from '../base.typeorm.repository';
import { IAssistUsageContractRepository } from './assist-usage.contract.repository';

/** Reads the decision saved with each answer, so there is nothing to sync. */
@Injectable()
export class AssistUsageTypeOrmRepository
  extends BaseTypeOrmRepository
  implements IAssistUsageContractRepository
{
  constructor(
    @Inject(TENANT_CONNECTION)
    entityManager: EntityManager | null,
  ) {
    super(entityManager);
  }

  async getUsage({
    days,
  }: IGetAssistUsageParams): Promise<IGetAssistUsageResponse> {
    const [totals, tools, steps, actions, rules, models, daily] =
      await Promise.all([
        this.run<IAssistUsageTotals>(
          days,
          `SELECT count(DISTINCT "conversationId")::int AS "conversations",
             count(*)::int AS "answers",
             count(model)::int AS "modelAnswers",
             coalesce(sum("toolCalls"), 0)::int AS "toolCalls",
             count(*) FILTER (WHERE d @> '{"steps":[{"key":"transfer","status":"DONE"}]}')::int AS "transfers",
             count(*) FILTER (WHERE d ? 'failure')::int AS "failures",
             coalesce(sum((d#>>'{usage,inputTokens}')::int), 0)::float AS "inputTokens",
             coalesce(sum((d#>>'{usage,cachedInputTokens}')::int), 0)::float AS "cachedInputTokens",
             coalesce(sum((d#>>'{usage,outputTokens}')::int), 0)::float AS "outputTokens",
             avg(latency) FILTER (WHERE model IS NOT NULL)::float AS "avgLatencyMs",
             percentile_cont(0.95) WITHIN GROUP (ORDER BY latency)
               FILTER (WHERE model IS NOT NULL) AS "p95LatencyMs",
             avg((d->>'confidence')::float) FILTER (WHERE model IS NOT NULL) AS "avgConfidence"
           FROM answers`,
        ),
        this.run<IGetAssistUsageResponse['tools'][number]>(
          days,
          `SELECT name, count(*)::int AS "calls"
           FROM answers, jsonb_array_elements_text(d->'toolCalls') AS name
           GROUP BY name ORDER BY 2 DESC, 1`,
        ),
        this.run<IGetAssistUsageResponse['steps'][number]>(
          days,
          `SELECT step->>'key' AS "key", count(*)::int AS "runs",
             count(*) FILTER (WHERE step->>'status' = 'FAILED')::int AS "failures",
             avg((step->>'durationMs')::float) AS "avgMs"
           FROM answers, jsonb_array_elements(d->'steps') AS step
           GROUP BY 1 ORDER BY 2 DESC, 1`,
        ),
        this.run<IGetAssistUsageResponse['actions'][number]>(
          days,
          `SELECT d->>'action' AS "action", count(*)::int AS "count"
           FROM answers WHERE NOT d ? 'failure'
           GROUP BY 1 ORDER BY 2 DESC, 1`,
        ),
        this.run<IGetAssistUsageResponse['rules'][number]>(
          days,
          `SELECT note->>'rule' AS "rule", count(*)::int AS "count"
           FROM answers, jsonb_array_elements(d->'policyNotes') AS note
           GROUP BY 1 ORDER BY 2 DESC, 1`,
        ),
        this.run<IGetAssistUsageResponse['models'][number]>(
          days,
          `SELECT model, count(*)::int AS "answers",
             coalesce(sum((d#>>'{usage,inputTokens}')::int), 0)::float AS "inputTokens",
             coalesce(sum((d#>>'{usage,outputTokens}')::int), 0)::float AS "outputTokens",
             avg(latency)::float AS "avgLatencyMs"
           FROM answers WHERE model IS NOT NULL
           GROUP BY 1 ORDER BY 2 DESC, 1`,
        ),
        this.run<IGetAssistUsageResponse['daily'][number]>(
          days,
          `SELECT to_char(days.day, 'YYYY-MM-DD') AS "day",
             count(answers.day)::int AS "answers",
             coalesce(sum(answers."toolCalls"), 0)::int AS "toolCalls"
           FROM period, generate_series(period.today - ($2::int - 1), period.today, '1 day') AS days(day)
           LEFT JOIN answers ON answers.day = days.day::date
           GROUP BY 1 ORDER BY 1`,
        ),
      ]);
    return {
      totals: totals[0],
      tools,
      steps,
      actions,
      rules,
      models,
      daily,
    };
  }

  /** `answers` holds the period; `d` is the decision of each answer. */
  private run<T>(days: number, select: string): Promise<T[]> {
    return this.getManager().query(
      `WITH period AS (SELECT (now() AT TIME ZONE $1)::date AS today),
       answers AS (
         SELECT message."conversationId", message.decision AS d,
           (message."createdAt" AT TIME ZONE $1)::date AS day,
           message.decision->>'model' AS model,
           (message.decision->>'latencyMs')::int AS latency,
           jsonb_array_length(coalesce(message.decision->'toolCalls', '[]')) AS "toolCalls"
         FROM ${this.qualifyTable('assist_messages')} AS message, period
         WHERE message.role = 'AGENT' AND message.decision IS NOT NULL
           AND (message."createdAt" AT TIME ZONE $1)::date > period.today - $2::int
           AND NOT message.decision @> $3::jsonb
       )
       ${select}`,
      [
        SERVICE_DESK_TIMEZONE,
        days,
        // The seed's sample conversations never ran.
        JSON.stringify({ steps: [{ detail: SAMPLE_DECISION_DETAIL }] }),
      ],
    );
  }
}
