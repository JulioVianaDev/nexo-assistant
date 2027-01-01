import type { ReactNode } from "react";
import { useTranslation } from "@/contexts/TranslationsContext";

export interface UsageRow {
    key: string;
    label: string;
    /** Size of the bar, compared with the other rows. */
    value: number;
    cells: ReactNode[];
}

/** Ranking: one bar per row, with the exact numbers beside it. */
export function UsageTable({
    title,
    columns,
    rows,
}: {
    title: string;
    columns: string[];
    rows: UsageRow[];
}) {
    const { t } = useTranslation();
    const max = Math.max(1, ...rows.map(({ value }) => value));

    return (
        <section className="min-w-0 rounded-xl border bg-card p-5">
            <h2 className="mb-3 font-semibold">{title}</h2>
            {rows.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                    {t("assistUsage.none")}
                </p>
            ) : (
                <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                        <thead>
                            <tr className="text-xs text-muted-foreground">
                                {columns.map((column, index) => (
                                    <th
                                        key={column}
                                        scope="col"
                                        className={`pb-1 font-medium ${index === 0 ? "text-left" : "pl-4 text-right"}`}
                                    >
                                        {column}
                                    </th>
                                ))}
                            </tr>
                        </thead>
                        <tbody>
                            {rows.map(
                                ({ key, label, value, cells }) => (
                                    <tr key={key}>
                                        <th
                                            scope="row"
                                            className="w-full py-2 text-left font-normal"
                                        >
                                            {label}
                                            <span
                                                aria-hidden
                                                className="mt-1.5 block h-1.5 rounded-r-sm bg-brand"
                                                style={{
                                                    width: `${(value / max) * 100}%`,
                                                }}
                                            />
                                        </th>
                                        {cells.map((cell, index) => (
                                            <td
                                                key={
                                                    columns[index + 1]
                                                }
                                                className="py-2 pl-4 text-right align-top whitespace-nowrap tabular-nums"
                                            >
                                                {cell}
                                            </td>
                                        ))}
                                    </tr>
                                ),
                            )}
                        </tbody>
                    </table>
                </div>
            )}
        </section>
    );
}
