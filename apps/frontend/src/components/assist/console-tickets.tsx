import { useState } from "react";
import { ArrowRightLeft, ChevronRight, X } from "lucide-react";
import {
    AssistError,
    AssistLoading,
} from "@/components/assist/assist-state";
import { Dot } from "@/components/assist/nexo-brand";
import { Button } from "@/components/ui/button";
import { useTranslation } from "@/contexts/TranslationsContext";
import {
    useAssistConsoleConversationQuery,
    useAssistConsoleTicketsQuery,
} from "@/hooks/query/assist-console/assist-console.query";
import {
    formatDay,
    formatDeadline,
    formatDayTime,
    getFirstName,
    STATUS_TONE,
} from "@/lib/assist-format";
import { cn } from "@/lib/utils";
import {
    TICKET_AFFECTED_LABELS,
    TICKET_CATEGORY_LABELS,
    TICKET_PRIORITY_LABELS,
    TICKET_STATUS_LABELS,
    type ITicketView,
} from "@global-types/entities/ticket.entity-type";

const COLLAPSED_COUNT = 4;

export function ConsoleTickets({
    conversationId,
    onClose,
}: {
    conversationId: string;
    onClose: () => void;
}) {
    const { t } = useTranslation();
    const [showAll, setShowAll] = useState(false);
    const { data: detail } =
        useAssistConsoleConversationQuery(conversationId);
    const {
        data: tickets,
        error,
        refetch,
    } = useAssistConsoleTicketsQuery(conversationId);

    const name = detail ? getFirstName(detail.requester.name) : "";
    const currentNumber = detail?.conversation.ticketNumber;
    const current = tickets?.find(
        ({ number }) => number === currentNumber,
    );
    const others = (tickets ?? [])
        .filter(({ number }) => number !== currentNumber)
        .sort(
            (a, b) =>
                Number(a.status === "RESOLVIDO") -
                Number(b.status === "RESOLVIDO"),
        );
    const visible = showAll ? others : others.slice(0, COLLAPSED_COUNT);
    const closedCount = (tickets ?? []).filter(
        ({ status }) => status === "RESOLVIDO",
    ).length;

    return (
        <aside className="absolute inset-y-0 right-0 z-10 flex w-full max-w-[340px] shrink-0 flex-col border-l border-nx-rule bg-nx-paper xl:static">
            <header className="flex h-16 shrink-0 items-center gap-2 border-b border-nx-rule pr-3.5 pl-5">
                <div className="min-w-0 flex-1">
                    <h2 className="truncate text-[15.5px] font-semibold">
                        {t("assist.console.ticketsOf", { name })}
                    </h2>
                    {tickets ? (
                        <p className="text-[12.5px] text-nx-ink-3">
                            {t("assist.console.ticketsCount", {
                                open: tickets.length - closedCount,
                                closed: closedCount,
                            })}
                        </p>
                    ) : null}
                </div>
                <Button
                    variant="ghost"
                    size="icon"
                    className="size-9 rounded-full"
                    aria-label={t("assist.console.closePanel")}
                    onClick={onClose}
                >
                    <X />
                </Button>
            </header>
            {tickets ? (
                <div className="flex min-h-0 flex-1 flex-col gap-8 overflow-y-auto px-5 py-6">
                    <section className="flex flex-col gap-3">
                        <h3 className="text-[12.5px] font-semibold text-nx-ink-3">
                            {t("assist.console.thisConversation")}
                        </h3>
                        {current ? (
                            <CurrentTicket ticket={current} />
                        ) : (
                            <p className="rounded-xl bg-nx-desk p-4 text-[13.5px] text-nx-ink-3">
                                {t("assist.console.noTicket")}
                            </p>
                        )}
                    </section>
                    {others.length > 0 ? (
                        <section className="flex flex-col gap-1">
                            <h3 className="text-[12.5px] font-semibold text-nx-ink-3">
                                {t("assist.console.otherTickets")}
                            </h3>
                            {visible.map((ticket) => (
                                <OtherTicket
                                    key={ticket.id}
                                    ticket={ticket}
                                />
                            ))}
                        </section>
                    ) : null}
                </div>
            ) : error ? (
                <AssistError
                    error={error}
                    onRetry={() => void refetch()}
                />
            ) : (
                <AssistLoading
                    label={t("assist.console.loadingTickets")}
                />
            )}
            {others.length > COLLAPSED_COUNT ? (
                <footer className="border-t border-nx-rule px-4 pt-3 pb-4">
                    <Button
                        variant="outline"
                        className="h-9 w-full text-[13.5px] font-medium tracking-normal"
                        onClick={() => setShowAll((value) => !value)}
                    >
                        {showAll
                            ? t("assist.console.showLess")
                            : t("assist.console.showAll", { name })}
                    </Button>
                </footer>
            ) : null}
        </aside>
    );
}

function CurrentTicket({ ticket }: { ticket: ITicketView }) {
    const { t } = useTranslation();
    const tone = STATUS_TONE[ticket.status];
    return (
        <article className="flex flex-col gap-3.5 rounded-xl bg-nx-desk p-4">
            <div className="flex flex-col gap-1.5">
                <p className="flex items-center justify-between text-[12.5px]">
                    <span className="font-medium text-nx-ink-3">
                        {ticket.number}
                    </span>
                    <span
                        className={cn(
                            "flex items-center gap-1.5 font-semibold",
                            tone.text,
                        )}
                    >
                        <Dot className={tone.dot} />
                        {TICKET_STATUS_LABELS[ticket.status]}
                    </span>
                </p>
                <h4 className="text-[15.5px] leading-[1.3] font-semibold">
                    {ticket.title}
                </h4>
                <TicketMeta ticket={ticket} />
                <p className="text-[13.5px] leading-normal whitespace-pre-line text-nx-ink-2">
                    {ticket.description}
                </p>
            </div>
            {ticket.lastEvent ? (
                <p className="flex items-center gap-2 border-t border-nx-rule pt-3 text-[13.5px] text-nx-ink-2">
                    <ArrowRightLeft className="size-[15px] shrink-0 text-nx-ink-3" />
                    <span
                        title={ticket.lastEvent.description}
                        className="line-clamp-2 min-w-0 flex-1"
                    >
                        {ticket.lastEvent.description}
                    </span>
                    <span className="text-[12.5px] text-nx-ink-3">
                        {formatDeadline(ticket.lastEvent.createdAt)}
                    </span>
                </p>
            ) : (
                <p className="text-[13.5px] text-nx-ink-3">
                    {t("assist.console.noEvents")}
                </p>
            )}
        </article>
    );
}

function TicketMeta({ ticket }: { ticket: ITicketView }) {
    const { t } = useTranslation();
    return (
        <p className="text-[13.5px] text-nx-ink-3">
            {TICKET_CATEGORY_LABELS[ticket.category]} ·{" "}
            {t("assist.console.priority", {
                priority:
                    TICKET_PRIORITY_LABELS[ticket.priority].toLowerCase(),
            })}
            {ticket.overdue ? (
                <span className="font-medium text-nx-danger-text">
                    {" "}
                    · {t("assist.ticket.overdue")}
                </span>
            ) : null}
        </p>
    );
}

function OtherTicket({ ticket }: { ticket: ITicketView }) {
    const { t } = useTranslation();
    return (
        <details className="group border-b border-nx-rule last:border-b-0">
            <summary className="flex cursor-pointer list-none items-center gap-3 py-3 focus-visible:outline-2 focus-visible:outline-nx-brand">
                <Dot className={STATUS_TONE[ticket.status].dot} />
                <span className="min-w-0 flex-1">
                    <span className="block truncate text-[14.5px] font-medium">
                        {ticket.title}
                    </span>
                    <span className="block text-[12.5px] text-nx-ink-3">
                        {ticket.number} ·{" "}
                        {ticket.resolvedAt
                            ? t("assist.console.resolvedOn", {
                                  date: formatDay(ticket.resolvedAt),
                              })
                            : TICKET_STATUS_LABELS[ticket.status]}
                    </span>
                </span>
                <ChevronRight className="size-4 text-nx-ink-3 transition-transform group-open:rotate-90" />
            </summary>
            <div className="flex flex-col gap-1.5 pb-3 pl-[19px] text-[13.5px] leading-normal text-nx-ink-2">
                <TicketMeta ticket={ticket} />
                <p className="whitespace-pre-line">{ticket.description}</p>
                <p className="text-[12.5px] text-nx-ink-3">
                    {TICKET_AFFECTED_LABELS[ticket.affected]} ·{" "}
                    {formatDayTime(ticket.createdAt)}
                </p>
            </div>
        </details>
    );
}
