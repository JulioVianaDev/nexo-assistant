import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { UsageDaily } from "@/components/assist-usage/usage-daily";
import { UsageTable } from "@/components/assist-usage/usage-table";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/ui/page-header";
import { useTranslation } from "@/contexts/TranslationsContext";
import { useAssistUsageQuery } from "@/hooks/query/assist-usage/assist-usage.query";
import { ASSIST_ACTION_LABELS } from "@global-types/entities/assist-conversation.entity-type";
import {
    ASSIST_USAGE_PERIODS,
    type AssistUsagePeriod,
} from "@global-types/params/assist-usage.params";
import type { IGetAssistUsageResponse } from "@global-types/responses/assist-usage.response";

export const Route = createFileRoute(
    "/_authenticated/_admin/admin/usage/",
)({
    component: UsagePage,
});

const number = (value: number, digits = 0) =>
    value.toLocaleString("pt-BR", { maximumFractionDigits: digits });
const percent = (part: number, total: number) =>
    number(total > 0 ? (part / total) * 100 : 0);
const duration = (ms: number | null) =>
    ms === null
        ? "–"
        : ms < 1
          ? "< 1 ms"
          : ms < 1000
            ? `${number(ms)} ms`
            : `${number(ms / 1000, 1)} s`;

function UsagePage() {
    const { t } = useTranslation();
    const [days, setDays] = useState<AssistUsagePeriod>(7);
    const { data, error, refetch } = useAssistUsageQuery({ days });

    return (
        <div className="mx-auto w-full max-w-5xl p-4 md:p-8">
            <PageHeader
                title={t("assistUsage.title")}
                subtitle={t("assistUsage.subtitle")}
                actions={
                    <div
                        role="group"
                        aria-label={t("assistUsage.period")}
                        className="flex gap-1"
                    >
                        {ASSIST_USAGE_PERIODS.map((period) => (
                            <Button
                                key={period}
                                size="sm"
                                variant={
                                    period === days
                                        ? "default"
                                        : "outline"
                                }
                                aria-pressed={period === days}
                                onClick={() => setDays(period)}
                            >
                                {t(`assistUsage.periods.${period}`)}
                            </Button>
                        ))}
                    </div>
                }
            />
            {error ? (
                <div
                    role="alert"
                    className="flex flex-col items-start gap-3"
                >
                    <p className="text-destructive">
                        {t("assistUsage.loadError")}
                    </p>
                    <Button
                        variant="outline"
                        onClick={() => void refetch()}
                    >
                        {t("assistUsage.retry")}
                    </Button>
                </div>
            ) : !data ? (
                <p
                    role="status"
                    className="text-muted-foreground"
                >
                    {t("assistUsage.loading")}
                </p>
            ) : data.totals.answers === 0 ? (
                <p className="rounded-xl border bg-card p-8 text-center text-muted-foreground">
                    {t("assistUsage.empty")}
                </p>
            ) : (
                <Usage data={data} />
            )}
        </div>
    );
}

function Usage({ data }: { data: IGetAssistUsageResponse }) {
    const { t } = useTranslation();
    const { totals } = data;
    const column = (name: string) => t(`assistUsage.column.${name}`);
    const tiles = [
        {
            label: t("assistUsage.toolCalls"),
            value: number(totals.toolCalls),
            hint: t("assistUsage.toolCallsHint", {
                average: number(
                    totals.toolCalls /
                        Math.max(1, totals.modelAnswers),
                    1,
                ),
            }),
        },
        {
            label: t("assistUsage.answers"),
            value: number(totals.answers),
            hint: t("assistUsage.answersHint", {
                count: number(totals.conversations),
            }),
        },
        {
            label: t("assistUsage.tokens"),
            value: number(totals.inputTokens + totals.outputTokens),
            hint: t("assistUsage.tokensHint", {
                input: number(totals.inputTokens),
                cached: percent(
                    totals.cachedInputTokens,
                    totals.inputTokens,
                ),
                output: number(totals.outputTokens),
            }),
        },
        {
            label: t("assistUsage.latency"),
            value: duration(totals.avgLatencyMs),
            hint: t("assistUsage.latencyHint", {
                p95: duration(totals.p95LatencyMs),
            }),
        },
        {
            label: t("assistUsage.confidence"),
            value:
                totals.avgConfidence === null
                    ? "–"
                    : `${percent(totals.avgConfidence, 1)}%`,
            hint: t("assistUsage.confidenceHint", {
                count: number(totals.modelAnswers),
            }),
        },
        {
            label: t("assistUsage.transfers"),
            value: number(totals.transfers),
            hint: t("assistUsage.transfersHint", {
                percent: percent(totals.transfers, totals.answers),
            }),
        },
        {
            label: t("assistUsage.failures"),
            value: number(totals.failures),
            hint: t("assistUsage.failuresHint"),
        },
    ];

    return (
        <div className="flex flex-col gap-4">
            <dl className="grid grid-cols-2 gap-4 md:grid-cols-4">
                {tiles.map(({ label, value, hint }) => (
                    <div
                        key={label}
                        className="min-w-0 rounded-xl border bg-card p-4"
                    >
                        <dt className="text-sm text-muted-foreground">
                            {label}
                        </dt>
                        <dd className="mt-1 text-2xl font-semibold">
                            {value}
                        </dd>
                        <dd className="mt-1 text-xs text-muted-foreground">
                            {hint}
                        </dd>
                    </div>
                ))}
            </dl>
            {data.daily.length > 1 ? (
                <UsageDaily days={data.daily} />
            ) : null}
            <div className="grid items-start gap-4 md:grid-cols-2">
                <UsageTable
                    title={t("assistUsage.tools")}
                    columns={[column("tool"), column("calls")]}
                    rows={data.tools.map(({ name, calls }) => ({
                        key: name,
                        label: t(`assistUsage.tool.${name}`),
                        value: calls,
                        cells: [number(calls)],
                    }))}
                />
                <UsageTable
                    title={t("assistUsage.models")}
                    columns={[
                        column("model"),
                        column("answers"),
                        column("input"),
                        column("output"),
                        column("average"),
                    ]}
                    rows={data.models.map((item) => ({
                        key: item.model,
                        label: item.model,
                        value: item.answers,
                        cells: [
                            number(item.answers),
                            number(item.inputTokens),
                            number(item.outputTokens),
                            duration(item.avgLatencyMs),
                        ],
                    }))}
                />
                <UsageTable
                    title={t("assistUsage.actions")}
                    columns={[column("decision"), column("count")]}
                    rows={data.actions.map(({ action, count }) => ({
                        key: action,
                        label: ASSIST_ACTION_LABELS[action],
                        value: count,
                        cells: [number(count)],
                    }))}
                />
                <UsageTable
                    title={t("assistUsage.steps")}
                    columns={[
                        column("step"),
                        column("runs"),
                        column("failures"),
                        column("average"),
                    ]}
                    rows={data.steps.map((item) => ({
                        key: item.key,
                        label: t(`assistUsage.step.${item.key}`),
                        value: item.runs,
                        cells: [
                            number(item.runs),
                            number(item.failures),
                            duration(item.avgMs),
                        ],
                    }))}
                />
                <UsageTable
                    title={t("assistUsage.rules")}
                    columns={[column("rule"), column("count")]}
                    rows={data.rules.map(({ rule, count }) => ({
                        key: rule,
                        label: rule,
                        value: count,
                        cells: [number(count)],
                    }))}
                />
            </div>
            <p className="text-xs text-muted-foreground">
                {t("assistUsage.note")}
            </p>
        </div>
    );
}
