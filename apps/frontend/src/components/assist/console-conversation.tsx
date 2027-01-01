import { useEffect, useState } from "react";
import {
    ArrowLeft,
    Bot,
    CircleCheckBig,
    Hand,
    Headset,
    LoaderCircle,
    SendHorizontal,
    Tickets,
} from "lucide-react";
import {
    AssistError,
    AssistLoading,
} from "@/components/assist/assist-state";
import { DecisionTrace } from "@/components/assist/decision-trace";
import { DraftCard } from "@/components/assist/draft-card";
import { EmployeeAvatar } from "@/components/assist/employee-avatar";
import {
    DayDivider,
    SystemDivider,
} from "@/components/assist/system-divider";
import { TicketCard } from "@/components/assist/ticket-blocks";
import { useStickToBottom } from "@/components/assist/use-stick-to-bottom";
import { Button } from "@/components/ui/button";
import { useTranslation } from "@/contexts/TranslationsContext";
import {
    useAssistConsoleConversationQuery,
    useCloseAssistConversationMutation,
    useReadAssistConversationMutation,
    useReleaseAssistConversationMutation,
    useSendAssistConsoleMessageMutation,
    useTakeOverAssistConversationMutation,
} from "@/hooks/query/assist-console/assist-console.query";
import {
    formatDeadline,
    formatTime,
    getFirstName,
} from "@/lib/assist-format";
import { cn } from "@/lib/utils";
import { ASSIST_MESSAGE_MAX_LENGTH } from "@global-types/body-requests/assist-conversation.body-request";
import type {
    IAssistDraftView,
    IAssistMessageEntity,
} from "@global-types/entities/assist-conversation.entity-type";
import type { IGetAssistConsoleConversationResponse } from "@global-types/responses/assist-conversation.response";

const ACTION = "h-9 px-3 text-[13.5px] tracking-normal shadow-none hover:shadow-none";

export function ConsoleConversation({
    id,
    analystId,
    onBack,
    onToggleTickets,
}: {
    id: string;
    analystId: string;
    onBack: () => void;
    onToggleTickets: () => void;
}) {
    const { t } = useTranslation();
    const { data, error, refetch } =
        useAssistConsoleConversationQuery(id);

    return (
        <section className="flex min-w-0 flex-1 flex-col bg-nx-canvas">
            {data ? (
                <Conversation
                    key={id}
                    data={data}
                    analystId={analystId}
                    onBack={onBack}
                    onToggleTickets={onToggleTickets}
                />
            ) : error ? (
                <AssistError
                    error={error}
                    onRetry={() => void refetch()}
                />
            ) : (
                <AssistLoading label={t("assist.console.loadingChat")} />
            )}
        </section>
    );
}

function Conversation({
    data,
    analystId,
    onBack,
    onToggleTickets,
}: {
    data: IGetAssistConsoleConversationResponse;
    analystId: string;
    onBack: () => void;
    onToggleTickets: () => void;
}) {
    const { t } = useTranslation();
    const { conversation, messages, drafts, requester } = data;
    const { id, mode, analystUnread } = conversation;
    const takeOver = useTakeOverAssistConversationMutation();
    const release = useReleaseAssistConversationMutation();
    const close = useCloseAssistConversationMutation();
    const { mutate: markAsRead } = useReadAssistConversationMutation();
    const { scrollRef, contentRef, pin } =
        useStickToBottom<HTMLDivElement>(id);

    const isClosed = conversation.status === "CLOSED";
    const isMine =
        !isClosed &&
        mode === "ANALYST" &&
        conversation.analystId === analystId;
    const isBusy =
        takeOver.isPending || release.isPending || close.isPending;

    useEffect(() => {
        if (analystUnread > 0) markAsRead(id);
    }, [analystUnread, id, markAsRead]);

    return (
        <>
            <header className="flex h-16 shrink-0 items-center gap-3 border-b border-nx-rule bg-nx-paper pr-4 pl-3 lg:pl-5">
                <Button
                    variant="ghost"
                    size="icon"
                    className="size-9 lg:hidden"
                    aria-label={t("assist.console.back")}
                    onClick={onBack}
                >
                    <ArrowLeft />
                </Button>
                <EmployeeAvatar
                    name={requester.name}
                    className="size-10 text-[14.5px]"
                />
                <div className="min-w-0 flex-1">
                    <h2 className="truncate text-[15.5px] font-semibold">
                        {requester.name}
                    </h2>
                    <p className="truncate text-[12.5px] text-nx-ink-3">
                        {[
                            requester.department,
                            requester.deviceOs,
                            conversation.ticketNumber,
                        ]
                            .filter(Boolean)
                            .join(" · ")}
                    </p>
                </div>
                {isMine ? (
                    <>
                        <Button
                            variant="outline"
                            className={cn(ACTION, "font-medium")}
                            disabled={isBusy}
                            onClick={() => release.mutate({ id })}
                        >
                            <Bot />
                            <span className="hidden sm:inline">
                                {t("assist.console.release")}
                            </span>
                        </Button>
                        <Button
                            className={cn(
                                ACTION,
                                "bg-nx-danger-soft text-nx-danger-text hover:bg-nx-danger/15 hover:shadow-none",
                            )}
                            disabled={isBusy}
                            onClick={() => close.mutate({ id })}
                        >
                            <CircleCheckBig />
                            <span className="hidden sm:inline">
                                {t("assist.console.close")}
                            </span>
                        </Button>
                    </>
                ) : (
                    <ModePill data={data} />
                )}
                <Button
                    variant="ghost"
                    size="icon"
                    className="size-9"
                    aria-label={t("assist.console.toggleTickets")}
                    onClick={onToggleTickets}
                >
                    <Tickets />
                </Button>
            </header>

            <div ref={scrollRef} className="min-h-0 flex-1 overflow-y-auto">
                <div
                    ref={contentRef}
                    aria-live="polite"
                    className="flex min-h-full flex-col justify-end gap-4 px-4 pt-5 pb-4 lg:px-10"
                >
                    {messages.map((message, index) => (
                        <div
                            key={message.id}
                            className="flex flex-col gap-4"
                        >
                            <DayDivider
                                current={message}
                                previous={messages[index - 1]}
                            />
                            <ConsoleMessage
                                message={message}
                                drafts={drafts}
                            />
                        </div>
                    ))}
                </div>
            </div>

            <footer className="flex flex-col gap-2.5 border-t border-nx-rule bg-nx-paper px-5 pt-3 pb-3.5">
                {isMine ? (
                    <ConsoleComposer
                        id={id}
                        // It shows up once the take-over is done.
                        isBusy={release.isPending || close.isPending}
                        onSend={pin}
                    />
                ) : (
                    <>
                        <TakeOverBar
                            data={data}
                            isBusy={isBusy}
                            isTaking={takeOver.isPending}
                            onTakeOver={() => takeOver.mutate({ id })}
                        />
                        {isClosed ? null : (
                            <div className="flex h-11 items-center rounded-xl bg-nx-desk px-3.5 text-[14.5px] text-nx-ink-3 opacity-70">
                                {t("assist.console.locked")}
                            </div>
                        )}
                    </>
                )}
            </footer>
        </>
    );
}

function ModePill({
    data: { conversation },
}: {
    data: IGetAssistConsoleConversationResponse;
}) {
    const { t } = useTranslation();
    const isWaiting =
        conversation.status === "OPEN" &&
        conversation.mode === "WAITING_ANALYST";
    const label =
        conversation.status === "CLOSED"
            ? t("assist.console.tag.closed")
            : isWaiting
              ? t("assist.status.waiting")
              : conversation.mode === "ANALYST"
                ? t("assist.console.tag.other", {
                      name: conversation.analystName ?? "",
                  })
                : t("assist.console.tag.agent");
    return (
        <span
            className={cn(
                "hidden items-center gap-[7px] rounded-full px-[11px] py-1.5 text-[12.5px] font-semibold sm:flex",
                isWaiting
                    ? "bg-nx-warning-soft text-nx-warning-text"
                    : "bg-nx-desk text-nx-ink-2",
            )}
        >
            <Bot className="size-3.5" />
            {label}
        </span>
    );
}

function TakeOverBar({
    data: { conversation, requester },
    isBusy,
    isTaking,
    onTakeOver,
}: {
    data: IGetAssistConsoleConversationResponse;
    isBusy: boolean;
    isTaking: boolean;
    onTakeOver: () => void;
}) {
    const { t } = useTranslation();
    const name = getFirstName(requester.name);
    const isWaiting = conversation.mode === "WAITING_ANALYST";

    if (conversation.status === "CLOSED") {
        return (
            <p className="py-1 text-[14.5px] text-nx-ink-3">
                {t("assist.console.closedHint")}
            </p>
        );
    }
    if (conversation.mode === "ANALYST") {
        return (
            <p className="py-1 text-[14.5px] text-nx-ink-3">
                {t("assist.console.otherAnalyst", {
                    name: conversation.analystName ?? "",
                })}
            </p>
        );
    }
    return (
        <div className="flex flex-wrap items-center gap-3">
            <span
                className={cn(
                    "flex size-9 shrink-0 items-center justify-center rounded-full",
                    isWaiting
                        ? "bg-nx-warning-soft text-nx-warning-text"
                        : "bg-nx-brand-soft text-nx-brand-text",
                )}
            >
                {isWaiting ? (
                    <Hand className="size-[17px]" />
                ) : (
                    <Bot className="size-[17px]" />
                )}
            </span>
            <div className="min-w-0 flex-1 basis-60">
                <p className="text-[14.5px] font-semibold">
                    {isWaiting
                        ? t("assist.console.waitingTitle", { name })
                        : t("assist.console.agentTitle", { name })}
                </p>
                <p className="text-[12.5px] text-nx-ink-3">
                    {!isWaiting
                        ? t("assist.console.agentBody")
                        : conversation.contactDueAt
                          ? t("assist.console.waitingBody", {
                                date: formatDeadline(
                                    conversation.contactDueAt,
                                ),
                            })
                          : t("assist.console.paused")}
                </p>
                {isWaiting && conversation.transferSummary ? (
                    <p className="mt-1 text-[13.5px] leading-normal text-nx-ink-2">
                        {conversation.transferSummary}
                    </p>
                ) : null}
            </div>
            <Button className={ACTION} disabled={isBusy} onClick={onTakeOver}>
                {isTaking ? (
                    <LoaderCircle className="animate-spin" />
                ) : (
                    <Headset />
                )}
                {t("assist.console.takeOver")}
            </Button>
        </div>
    );
}

function ConsoleComposer({
    id,
    isBusy,
    onSend,
}: {
    id: string;
    isBusy: boolean;
    onSend: () => void;
}) {
    const { t } = useTranslation();
    const [text, setText] = useState("");
    const send = useSendAssistConsoleMessageMutation();

    const submit = () => {
        const content = text.trim();
        if (!content || isBusy || send.isPending) return;
        onSend();
        send.mutate({ id, content }, { onSuccess: () => setText("") });
    };

    return (
        <form
            onSubmit={(event) => {
                event.preventDefault();
                submit();
            }}
            className="flex items-end gap-3"
        >
            <textarea
                autoFocus
                rows={1}
                value={text}
                readOnly={send.isPending}
                maxLength={ASSIST_MESSAGE_MAX_LENGTH}
                aria-label={t("assist.console.composer")}
                placeholder={t("assist.console.composer")}
                onChange={(event) => setText(event.target.value)}
                onKeyDown={(event) => {
                    if (
                        event.key === "Enter" &&
                        !event.shiftKey &&
                        !event.nativeEvent.isComposing
                    ) {
                        event.preventDefault();
                        submit();
                    }
                }}
                className="field-sizing-content max-h-36 min-h-11 flex-1 resize-none rounded-xl bg-nx-desk px-3.5 py-3 text-[14.5px] leading-5 outline-none placeholder:text-nx-ink-3 focus-visible:outline-2 focus-visible:outline-nx-brand"
            />
            <Button
                type="submit"
                aria-label={t("assist.chat.send")}
                className="size-11 rounded-full p-0 shadow-none hover:shadow-none"
                disabled={!text.trim() || isBusy || send.isPending}
            >
                {send.isPending ? (
                    <LoaderCircle className="animate-spin" />
                ) : (
                    <SendHorizontal />
                )}
            </Button>
        </form>
    );
}

function ConsoleMessage({
    message,
    drafts,
}: {
    message: IAssistMessageEntity;
    drafts: IAssistDraftView[];
}) {
    if (message.role === "SYSTEM") {
        return <SystemDivider message={message} />;
    }
    if (message.role === "EMPLOYEE") {
        return (
            <Bubble
                message={message}
                className="self-start rounded-tl bg-nx-paper"
            />
        );
    }
    return (
        <div className="flex flex-col items-end gap-1">
            {message.role === "AGENT" ? (
                <DecisionTrace
                    author={message.authorName}
                    decision={message.decision}
                    align="end"
                />
            ) : (
                <p className="flex items-center gap-1.5 px-1 text-[12px] font-semibold text-nx-ink-2">
                    {message.authorName}
                    {message.authorTeam ? (
                        <span className="rounded-md bg-nx-success-soft px-1.5 py-px text-[11px] text-nx-success-text">
                            {message.authorTeam}
                        </span>
                    ) : null}
                </p>
            )}
            <Bubble
                message={message}
                className={cn(
                    "rounded-tr",
                    message.role === "AGENT"
                        ? "bg-[#e6effa]"
                        : "bg-[#e3f4ea]",
                )}
            />
            {message.blocks.map((block, index) => {
                if (block.type === "TICKET_CARD") {
                    return (
                        <div key={index} className="w-full max-w-[560px]">
                            <TicketCard ticket={block.ticket} />
                        </div>
                    );
                }
                const draft =
                    block.type === "DRAFT"
                        ? drafts.find(({ id }) => id === block.draftId)
                        : undefined;
                return draft ? (
                    <div key={index} className="w-full max-w-[560px]">
                        <DraftCard draft={draft} />
                    </div>
                ) : null;
            })}
        </div>
    );
}

function Bubble({
    message,
    className,
}: {
    message: IAssistMessageEntity;
    className: string;
}) {
    const question = message.blocks.find(
        (block) => block.type === "QUESTION",
    );
    return (
        <div
            className={cn(
                "flex w-fit max-w-[min(420px,88%)] flex-wrap items-end justify-end gap-x-2.5 rounded-xl px-3 pt-2 pb-1.5 text-[14.5px] leading-[1.45] shadow-[0_1px_2px_#1b243112]",
                className,
            )}
        >
            <p className="min-w-0 flex-auto break-words whitespace-pre-line">
                {message.content}
                {question ? (
                    <span className="block font-semibold">
                        {question.text}
                    </span>
                ) : null}
            </p>
            <time className="text-[11px] text-nx-ink-3">
                {formatTime(message.createdAt)}
            </time>
        </div>
    );
}
