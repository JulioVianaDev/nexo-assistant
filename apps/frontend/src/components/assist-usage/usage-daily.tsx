import { useState } from "react";
import { useTranslation } from "@/contexts/TranslationsContext";
import type { IGetAssistUsageResponse } from "@global-types/responses/assist-usage.response";

type Day = IGetAssistUsageResponse["daily"][number];

/** "2026-12-31" as a local date: `new Date(day)` would be the day before. */
function formatDay(day: string): string {
    return new Date(`${day}T12:00:00`).toLocaleDateString("pt-BR", {
        day: "2-digit",
        month: "2-digit",
    });
}

/** Answers per day. Hover, touch or Tab shows the numbers of a day. */
export function UsageDaily({ days }: { days: Day[] }) {
    const { t } = useTranslation();
    const [selected, setSelected] = useState<string | null>(null);
    const max = Math.max(1, ...days.map(({ answers }) => answers));
    const describe = ({ day, answers, toolCalls }: Day) =>
        t("assistUsage.dailyItem", {
            day: formatDay(day),
            answers: String(answers),
            calls: String(toolCalls),
        });
    const current =
        days.find(({ day }) => day === selected) ?? days.at(-1);

    return (
        <section className="rounded-xl border bg-card p-5">
            <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
                <h2 className="font-semibold">
                    {t("assistUsage.daily")}
                </h2>
                <p className="text-sm text-muted-foreground tabular-nums">
                    {current ? describe(current) : null}
                </p>
            </div>
            <ul
                className="flex h-36 items-stretch gap-0.5 border-b"
                onMouseLeave={() => setSelected(null)}
            >
                {days.map((item) => (
                    <li
                        key={item.day}
                        className="flex min-w-0 flex-1"
                    >
                        <button
                            type="button"
                            aria-label={describe(item)}
                            onMouseEnter={() => setSelected(item.day)}
                            onFocus={() => setSelected(item.day)}
                            onClick={() => setSelected(item.day)}
                            className="flex flex-1 items-end justify-center rounded-t-sm outline-none hover:bg-muted focus-visible:bg-muted"
                        >
                            <span
                                className="block w-full max-w-10 rounded-t-sm bg-brand"
                                style={{
                                    height: `${(item.answers / max) * 100}%`,
                                }}
                            />
                        </button>
                    </li>
                ))}
            </ul>
            <div className="mt-2 flex justify-between text-xs text-muted-foreground tabular-nums">
                <span>{formatDay(days[0].day)}</span>
                <span>{formatDay(days[days.length - 1].day)}</span>
            </div>
        </section>
    );
}
