import { Dot } from "@/components/assist/nexo-brand";
import { useTranslation } from "@/contexts/TranslationsContext";
import {
    daysSince,
    formatDay,
    formatDayTime,
    PRIORITY_DOT,
    STATUS_TONE,
} from "@/lib/assist-format";
import { cn } from "@/lib/utils";
import {
    TICKET_CATEGORY_LABELS,
    TICKET_PRIORITY_LABELS,
    TICKET_STATUS_LABELS,
    type ITicketView,
} from "@global-types/entities/ticket.entity-type";

export const CARD_CLASS =
    "w-full overflow-hidden rounded-2xl border border-nx-ink/10 bg-nx-paper nx-shadow-card";

export function TicketSelector({
    tickets,
    selected,
    onSelect,
}: {
    tickets: ITicketView[];
    selected?: string;
    /** Omitted when the question was already answered. */
    onSelect?: (ticket: ITicketView) => void;
}) {
    return (
        <ul className={CARD_CLASS}>
            {tickets.map((ticket) => {
                const isSelected = ticket.number === selected;
                return (
                    <li
                        key={ticket.id}
                        className="border-b border-nx-rule last:border-b-0"
                    >
                        <button
                            type="button"
                            disabled={!onSelect}
                            aria-pressed={isSelected}
                            onClick={() => onSelect?.(ticket)}
                            className={cn(
                                "flex min-h-[46px] w-full items-center gap-3 px-4 py-2 text-left enabled:cursor-pointer enabled:hover:bg-nx-desk focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-nx-brand",
                                isSelected && "bg-nx-brand-soft",
                            )}
                        >
                            <span
                                aria-hidden="true"
                                className={cn(
                                    "size-4 shrink-0 rounded-full border border-nx-ink/25",
                                    isSelected &&
                                        "border-[5px] border-nx-cta",
                                )}
                            />
                            <span className="w-[70px] shrink-0 text-[12.5px] font-medium text-nx-ink-3">
                                {ticket.number}
                            </span>
                            <span className="min-w-0 flex-1 truncate text-[14.5px] font-medium">
                                {ticket.title}
                            </span>
                            <span className="hidden items-center gap-1.5 text-[12.5px] text-nx-ink-3 sm:flex">
                                <Dot
                                    className={cn(
                                        "size-1.5",
                                        STATUS_TONE[ticket.status].dot,
                                    )}
                                />
                                {TICKET_STATUS_LABELS[ticket.status]}
                            </span>
                            <span className="w-11 shrink-0 text-right text-[12.5px] text-nx-ink-3">
                                {formatDay(ticket.createdAt)}
                            </span>
                        </button>
                    </li>
                );
            })}
        </ul>
    );
}

export function TicketCard({ ticket }: { ticket: ITicketView }) {
    const { t } = useTranslation();
    const tone = STATUS_TONE[ticket.status];
    const idleDays = daysSince(
        ticket.lastSupportUpdateAt ?? ticket.createdAt,
    );

    return (
        <article className={CARD_CLASS}>
            <div className="flex flex-col gap-1.5 px-[18px] pt-4 pb-3.5">
                <div className="flex items-center gap-2 pb-0.5 text-[12.5px] text-nx-ink-3">
                    <span className="font-medium">
                        {t("assist.ticket.kind")}
                    </span>
                    <Dot className="size-[3px] bg-nx-ink-3/40" />
                    <span>{ticket.number}</span>
                    <span
                        className={cn(
                            "ml-auto flex items-center gap-1.5 font-medium",
                            tone.text,
                        )}
                    >
                        <Dot className={cn("size-1.5", tone.dot)} />
                        {TICKET_STATUS_LABELS[ticket.status]}
                    </span>
                </div>
                <h3 className="text-[18px] leading-tight font-semibold tracking-[-0.2px]">
                    {ticket.title}
                </h3>
                <p className="text-[14.5px] leading-normal whitespace-pre-line text-nx-ink-2">
                    {ticket.description}
                </p>
            </div>
            <dl className="mx-[18px] grid grid-cols-2 gap-x-6 gap-y-3 border-t border-nx-rule pt-3 pb-4 lg:grid-cols-4">
                <Field label={t("assist.ticket.category")}>
                    {TICKET_CATEGORY_LABELS[ticket.category]}
                </Field>
                <Field label={t("assist.ticket.priority")}>
                    <Dot
                        className={cn(
                            "size-1.5",
                            PRIORITY_DOT[ticket.priority],
                        )}
                    />
                    {TICKET_PRIORITY_LABELS[ticket.priority]}
                </Field>
                <Field label={t("assist.ticket.openedAt")}>
                    {formatDayTime(ticket.createdAt)}
                </Field>
                <Field label={t("assist.ticket.lastUpdate")}>
                    <span
                        className={cn(
                            ticket.overdue && "text-nx-warning-text",
                        )}
                    >
                        {idleDays > 0
                            ? t(
                                  idleDays === 1
                                      ? "assist.ticket.dayAgo"
                                      : "assist.ticket.daysAgo",
                                  { days: idleDays },
                              )
                            : t("assist.ticket.today")}
                    </span>
                    {ticket.overdue ? (
                        <span className="text-[13.5px] font-normal text-nx-ink-3">
                            · {t("assist.ticket.overdue")}
                        </span>
                    ) : null}
                </Field>
            </dl>
        </article>
    );
}

export function Field({
    label,
    children,
}: {
    label: string;
    children: React.ReactNode;
}) {
    return (
        <div className="flex min-w-0 flex-col gap-1">
            <dt className="text-[12.5px] text-nx-ink-3">{label}</dt>
            <dd className="flex flex-wrap items-center gap-1.5 text-[14.5px] font-medium">
                {children}
            </dd>
        </div>
    );
}
