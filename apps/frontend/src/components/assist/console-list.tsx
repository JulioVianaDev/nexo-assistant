import { Search } from "lucide-react";
import { AssistEmpty, AssistError, AssistLoading } from "@/components/assist/assist-state";
import { EmployeeAvatar } from "@/components/assist/employee-avatar";
import { Dot } from "@/components/assist/nexo-brand";
import { Button } from "@/components/ui/button";
import { useTranslation } from "@/contexts/TranslationsContext";
import {
    formatDay,
    formatDeadline,
    formatTime,
    isSameDay,
} from "@/lib/assist-format";
import { cn } from "@/lib/utils";
import type { IAssistConversationListItem } from "@global-types/entities/assist-conversation.entity-type";
import {
    ASSIST_CONSOLE_FILTERS,
    type AssistConsoleFilter,
} from "@global-types/params/assist-console.params";
import type { IGetAllAssistConsoleConversationsResponse } from "@global-types/responses/assist-conversation.response";

export function ConsoleList({
    data,
    error,
    filter,
    search,
    selectedId,
    analystId,
    isConnected,
    onFilter,
    onSearch,
    onSelect,
    onLoadMore,
    onRetry,
}: {
    data?: IGetAllAssistConsoleConversationsResponse;
    error: Error | null;
    filter: AssistConsoleFilter;
    search: string;
    selectedId?: string;
    analystId: string;
    isConnected: boolean;
    onFilter: (filter: AssistConsoleFilter) => void;
    onSearch: (search: string) => void;
    onSelect: (id: string) => void;
    onLoadMore: () => void;
    onRetry: () => void;
}) {
    const { t } = useTranslation();

    return (
        <section
            aria-label={t("assist.console.title")}
            className={cn(
                "w-full shrink-0 flex-col border-r border-nx-rule lg:flex lg:w-[380px]",
                selectedId ? "hidden" : "flex",
            )}
        >
            <div className="flex flex-col gap-3 px-4 pt-4 pb-2.5">
                <div className="flex items-center justify-between">
                    <h1 className="text-[20px] font-bold tracking-[-0.3px]">
                        {t("assist.console.title")}
                    </h1>
                    <span
                        className={cn(
                            "flex items-center gap-1.5 rounded-full px-2.5 py-[5px] text-[12.5px] font-semibold",
                            isConnected
                                ? "bg-nx-success-soft text-nx-success-text"
                                : "bg-nx-warning-soft text-nx-warning-text",
                        )}
                    >
                        <Dot
                            className={
                                isConnected
                                    ? "bg-nx-success"
                                    : "bg-nx-warning"
                            }
                        />
                        {isConnected
                            ? t("assist.console.available")
                            : t("assist.status.reconnecting")}
                    </span>
                </div>
                <label className="flex h-9 items-center gap-2.5 rounded-full bg-nx-desk px-3 focus-within:outline-2 focus-within:outline-nx-brand">
                    <Search className="size-[15px] text-nx-ink-3" />
                    <input
                        type="search"
                        value={search}
                        placeholder={t("assist.console.search")}
                        aria-label={t("assist.console.search")}
                        onChange={(event) => onSearch(event.target.value)}
                        className="w-full bg-transparent text-[13.5px] outline-none placeholder:text-nx-ink-3"
                    />
                </label>
                <div className="flex flex-wrap gap-1">
                    {ASSIST_CONSOLE_FILTERS.map((value) => {
                        const isActive = value === filter;
                        const count = data?.counts[value] ?? 0;
                        return (
                            <button
                                key={value}
                                type="button"
                                aria-pressed={isActive}
                                onClick={() => onFilter(value)}
                                className={cn(
                                    "flex cursor-pointer items-center gap-1.5 rounded-full bg-nx-desk px-[9px] py-1.5 text-[12.5px] leading-none font-medium text-nx-ink-2 hover:bg-nx-rule focus-visible:outline-2 focus-visible:outline-nx-brand",
                                    isActive &&
                                        "bg-nx-brand-soft text-nx-brand-text",
                                )}
                            >
                                {t(`assist.console.filters.${value}`)}
                                {value !== "TODAS" && count > 0 ? (
                                    <span className="font-semibold opacity-80">
                                        {count}
                                    </span>
                                ) : null}
                            </button>
                        );
                    })}
                </div>
            </div>
            {data ? (
                data.data.length === 0 ? (
                    <AssistEmpty title={t("assist.console.emptyList")} />
                ) : (
                    <ul className="min-h-0 flex-1 overflow-y-auto px-2 pb-2">
                        {data.data.map((item) => (
                            <li key={item.id}>
                                <ConversationItem
                                    item={item}
                                    analystId={analystId}
                                    isSelected={item.id === selectedId}
                                    onSelect={() => onSelect(item.id)}
                                />
                            </li>
                        ))}
                        {data.metadata.hasNextPage ? (
                            <li className="p-2">
                                <Button
                                    variant="outline"
                                    size="sm"
                                    className="w-full"
                                    onClick={onLoadMore}
                                >
                                    {t("assist.console.loadMore")}
                                </Button>
                            </li>
                        ) : null}
                    </ul>
                )
            ) : error ? (
                <AssistError error={error} onRetry={onRetry} />
            ) : (
                <AssistLoading label={t("assist.console.loading")} />
            )}
        </section>
    );
}

function ConversationItem({
    item,
    analystId,
    isSelected,
    onSelect,
}: {
    item: IAssistConversationListItem;
    analystId: string;
    isSelected: boolean;
    onSelect: () => void;
}) {
    const tag = useConversationTag(item, analystId);
    const isUnread = item.analystUnread > 0;
    const prefix =
        item.lastMessageRole === "AGENT"
            ? "Nexo: "
            : item.lastMessageRole === "ANALYST" && item.analystName
              ? `${item.analystName.split(" ")[0]}: `
              : "";

    return (
        <button
            type="button"
            aria-current={isSelected}
            onClick={onSelect}
            className={cn(
                "flex w-full cursor-pointer items-center gap-3 rounded-xl px-2.5 pt-2.5 text-left hover:bg-nx-desk focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-nx-brand",
                isSelected && "bg-nx-desk",
            )}
        >
            <EmployeeAvatar name={item.requester.name} />
            <span
                className={cn(
                    "flex min-w-0 flex-1 flex-col gap-[3px] border-b border-nx-rule pb-2.5",
                    isSelected && "border-transparent",
                )}
            >
                <span className="flex items-center gap-2">
                    <span
                        className={cn(
                            "min-w-0 flex-1 truncate text-[15.5px]",
                            isUnread ? "font-semibold" : "font-medium",
                        )}
                    >
                        {item.requester.name}
                    </span>
                    {item.lastMessageAt ? (
                        <span
                            className={cn(
                                "text-[12.5px] text-nx-ink-3",
                                isUnread && "font-semibold text-nx-cta",
                            )}
                        >
                            {isSameDay(item.lastMessageAt, new Date())
                                ? formatTime(item.lastMessageAt)
                                : formatDay(item.lastMessageAt)}
                        </span>
                    ) : null}
                </span>
                <span className="flex items-center gap-1.5">
                    <span className="min-w-0 flex-1 truncate text-[13.5px] text-nx-ink-3">
                        {prefix}
                        {item.lastMessagePreview}
                    </span>
                    {isUnread ? (
                        <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-nx-cta px-1.5 text-[11.5px] font-bold text-white">
                            {item.analystUnread}
                        </span>
                    ) : null}
                </span>
                <span
                    className={cn(
                        "flex items-center gap-[5px] text-[11.5px] font-medium",
                        tag.text,
                    )}
                >
                    <Dot className={cn("size-1.5", tag.dot)} />
                    {tag.label}
                </span>
            </span>
        </button>
    );
}

function useConversationTag(
    item: IAssistConversationListItem,
    analystId: string,
): { label: string; dot: string; text: string } {
    const { t } = useTranslation();
    const muted = { dot: "bg-nx-ink-3/50", text: "text-nx-ink-3" };

    if (item.status === "CLOSED") {
        return { ...muted, label: t("assist.console.tag.closed") };
    }
    if (item.mode === "ANALYST") {
        return item.analystId === analystId
            ? {
                  dot: "bg-nx-cta",
                  text: "text-nx-brand-text",
                  label: t("assist.console.tag.mine"),
              }
            : {
                  ...muted,
                  label: t("assist.console.tag.other", {
                      name: item.analystName ?? "",
                  }),
              };
    }
    if (item.mode === "WAITING_ANALYST") {
        if (item.transferReason === "BAIXA_CONFIANCA") {
            return {
                dot: "bg-nx-warning",
                text: "text-nx-warning-text",
                label: t("assist.console.tag.unsure", {
                    percent: Math.round((item.lastConfidence ?? 0) * 100),
                }),
            };
        }
        return {
            dot: "bg-nx-danger",
            text: "text-nx-danger-text",
            label: item.ticketNumber
                ? t("assist.console.tag.transferredTicket", {
                      number: item.ticketNumber,
                  })
                : item.contactDueAt
                  ? t("assist.console.tag.transferredUntil", {
                        date: formatDeadline(item.contactDueAt),
                    })
                  : t("assist.console.tag.transferred"),
        };
    }
    return item.resolvedByAgent
        ? { ...muted, label: t("assist.console.tag.resolved") }
        : {
              dot: "bg-nx-success",
              text: "text-nx-ink-3",
              label: t("assist.console.tag.agent"),
          };
}
