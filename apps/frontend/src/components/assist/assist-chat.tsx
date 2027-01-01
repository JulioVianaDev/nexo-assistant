import { useEffect, useReducer, useState } from "react";
import {
    ArrowUp,
    Check,
    Headset,
    LoaderCircle,
    MessageSquarePlus,
} from "lucide-react";
import { DecisionTrace } from "@/components/assist/decision-trace";
import { DraftCard } from "@/components/assist/draft-card";
import {
    DayDivider,
    SystemDivider,
} from "@/components/assist/system-divider";
import {
    TicketCard,
    TicketSelector,
} from "@/components/assist/ticket-blocks";
import { useStickToBottom } from "@/components/assist/use-stick-to-bottom";
import { Button } from "@/components/ui/button";
import { useTranslation } from "@/contexts/TranslationsContext";
import {
    useAssistConversationSync,
    useCancelAssistDraftMutation,
    useConfirmAssistDraftMutation,
    useSendAssistMessageMutation,
    useStartAssistConversationMutation,
    useUpdateAssistDraftMutation,
} from "@/hooks/query/assist-conversation/assist-conversation.query";
import {
    formatDeadline,
    formatTime,
    getFirstName,
} from "@/lib/assist-format";
import { cn } from "@/lib/utils";
import { ASSIST_MESSAGE_MAX_LENGTH } from "@global-types/body-requests/assist-conversation.body-request";
import type {
    AssistMessageBlock,
    IAssistMessageEntity,
} from "@global-types/entities/assist-conversation.entity-type";
import type { IGetAssistConversationResponse } from "@global-types/responses/assist-conversation.response";

/** Same text the backend recognizes without calling the model. */
const TALK_TO_ANALYST = "Falar com um analista";
/** After this the server considers the turn abandoned. */
const TURN_STALE_MS = 120_000;
const COLUMN = "mx-auto w-full max-w-[848px] px-4 md:px-6";
const SUGGESTIONS = [
    "assist.chat.suggestionVpn",
    "assist.chat.suggestionStatus",
    "assist.chat.suggestionHours",
];

/** Another tab may be waiting, or the server may have died mid-turn. */
function useIsTurnRunning(
    processingSince: Date | string | null,
): boolean {
    const remaining = processingSince
        ? new Date(processingSince).getTime() + TURN_STALE_MS - Date.now()
        : 0;
    const [, rerender] = useReducer((count: number) => count + 1, 0);

    useEffect(() => {
        if (remaining <= 0) return;
        const timer = setTimeout(rerender, remaining + 50);
        return () => clearTimeout(timer);
        // One timer per turn; `remaining` changes at every render.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [processingSince]);

    return remaining > 0;
}

export function AssistChat({
    data,
    employeeName,
}: {
    data: IGetAssistConversationResponse;
    employeeName: string;
}) {
    const { t } = useTranslation();
    const { conversation, messages, drafts, sessionLimit } = data;
    const [text, setText] = useState("");
    /** Message on its way, shown before the server has it. */
    const [outgoing, setOutgoing] = useState<{
        content: string;
        baseline: number;
    } | null>(null);

    const send = useSendAssistMessageMutation();
    const start = useStartAssistConversationMutation();
    const update = useUpdateAssistDraftMutation();
    const confirm = useConfirmAssistDraftMutation();
    const cancel = useCancelAssistDraftMutation();

    const isTurnRunning = useIsTurnRunning(
        conversation.processingSince,
    );
    const isAgent = conversation.mode === "AGENT";
    const isClosed = conversation.status === "CLOSED";
    const isAnswering =
        isAgent &&
        !isClosed &&
        (send.isPending ||
            confirm.isPending ||
            isTurnRunning);
    const isBusy = isAnswering || send.isPending || cancel.isPending;
    const limitReached =
        isAgent && conversation.sessionMessageCount >= sessionLimit;
    const { liveSteps } = useAssistConversationSync(
        conversation.id,
        isAnswering,
    );
    const { scrollRef, contentRef, pin } =
        useStickToBottom<HTMLDivElement>(conversation.id);

    const pendingOutgoing =
        outgoing &&
        !messages
            .slice(outgoing.baseline)
            .some(({ role }) => role === "EMPLOYEE")
            ? outgoing.content
            : null;

    const submit = (raw: string) => {
        const content = raw.trim();
        if (!content || isBusy || isClosed) return;
        const typed = raw === text;
        if (typed) setText("");
        pin();
        setOutgoing({ content, baseline: messages.length });
        send.mutate(
            { conversationId: conversation.id, content },
            {
                onError: () => {
                    if (typed) setText((now) => now || content);
                },
                onSettled: () => setOutgoing(null),
            },
        );
    };

    const lastMessage = messages[messages.length - 1];
    const canAnswer = isAgent && !isClosed && !isBusy;

    const renderBlock = (
        block: AssistMessageBlock,
        message: IAssistMessageEntity,
    ) => {
        const isCurrent = message.id === lastMessage?.id;
        switch (block.type) {
            case "TICKET_SELECTOR": {
                const next = messages[messages.indexOf(message) + 1];
                return (
                    <TicketSelector
                        tickets={block.tickets}
                        selected={
                            next?.role === "EMPLOYEE"
                                ? block.tickets.find(({ number }) =>
                                      next.content.includes(number),
                                  )?.number
                                : undefined
                        }
                        onSelect={
                            isCurrent && canAnswer
                                ? ({ number, title }) =>
                                      submit(`${number} · ${title}`)
                                : undefined
                        }
                    />
                );
            }
            case "TICKET_CARD":
                return <TicketCard ticket={block.ticket} />;
            case "DRAFT": {
                const draft = drafts.find(
                    ({ id }) => id === block.draftId,
                );
                if (!draft) return null;
                const ids = {
                    conversationId: conversation.id,
                    draftId: draft.id,
                };
                return (
                    <DraftCard
                        draft={draft}
                        actions={
                            isAgent && !isClosed
                                ? {
                                      isBusy: isBusy || update.isPending,
                                      isConfirming: confirm.isPending,
                                      onConfirm: () => {
                                          pin();
                                          confirm.mutate(ids);
                                      },
                                      onCancel: () => cancel.mutate(ids),
                                      onSave: (payload, onSaved) =>
                                          update.mutate(
                                              { ...ids, payload },
                                              { onSuccess: onSaved },
                                          ),
                                  }
                                : undefined
                        }
                    />
                );
            }
            // Drawn inside the bubble.
            case "QUESTION":
            case "OPTIONS":
                return null;
        }
    };

    return (
        <div className="flex min-h-0 flex-1 flex-col">
            <div ref={scrollRef} className="min-h-0 flex-1 overflow-y-auto">
                <div
                    ref={contentRef}
                    aria-live="polite"
                    className={cn(
                        COLUMN,
                        "flex min-h-full flex-col justify-end gap-5 pt-7 pb-1",
                    )}
                >
                    {messages.length === 0 && !pendingOutgoing ? (
                        <Welcome
                            name={getFirstName(employeeName)}
                            onPick={submit}
                        />
                    ) : null}
                    {messages.map((message, index) => (
                        <div
                            key={message.id}
                            className="flex flex-col gap-5"
                        >
                            {index > 0 ? (
                                <DayDivider
                                    current={message}
                                    previous={messages[index - 1]}
                                />
                            ) : null}
                            <ChatMessage
                                message={message}
                                onOption={
                                    message.id === lastMessage?.id &&
                                    canAnswer
                                        ? submit
                                        : undefined
                                }
                            >
                                {message.blocks.map((block, position) => (
                                    <div key={position} className="contents">
                                        {renderBlock(block, message)}
                                    </div>
                                ))}
                            </ChatMessage>
                        </div>
                    ))}
                    {pendingOutgoing ? (
                        <UserBubble content={pendingOutgoing} isSending />
                    ) : null}
                    {isAnswering ? <Thinking steps={liveSteps} /> : null}
                </div>
            </div>

            <div className={cn(COLUMN, "flex flex-col gap-1.5 pt-2.5 pb-4")}>
                {isClosed ? (
                    <Notice text={t("assist.chat.closed")}>
                        <Button
                            size="sm"
                            className="tracking-normal shadow-none hover:shadow-none"
                            disabled={start.isPending}
                            onClick={() => start.mutate()}
                        >
                            <MessageSquarePlus />
                            {t("assist.chat.startNew")}
                        </Button>
                    </Notice>
                ) : null}
                {!isClosed && !isAgent ? (
                    <Notice
                        text={
                            conversation.mode === "ANALYST"
                                ? t("assist.chat.withAnalyst", {
                                      name: conversation.analystName ?? "",
                                  })
                                : conversation.contactDueAt
                                  ? t("assist.chat.waitingUntil", {
                                        date: formatDeadline(
                                            conversation.contactDueAt,
                                        ),
                                    })
                                  : t("assist.chat.waiting")
                        }
                    />
                ) : null}
                {limitReached && !isClosed ? (
                    <Notice
                        text={t("assist.chat.limitReached", {
                            limit: sessionLimit,
                        })}
                    >
                        <Button
                            size="sm"
                            className="tracking-normal shadow-none hover:shadow-none"
                            disabled={isBusy}
                            onClick={() => submit(TALK_TO_ANALYST)}
                        >
                            <Headset />
                            {TALK_TO_ANALYST}
                        </Button>
                    </Notice>
                ) : null}
                <form
                    onSubmit={(event) => {
                        event.preventDefault();
                        submit(text);
                    }}
                    className="flex min-h-12 items-end gap-2 rounded-xl border border-nx-ink/12 bg-nx-paper py-[5px] pr-[5px] pl-4 nx-shadow-xs focus-within:border-nx-brand"
                >
                    <textarea
                        rows={1}
                        value={text}
                        aria-label={t("assist.chat.placeholder")}
                        placeholder={t("assist.chat.placeholder")}
                        maxLength={ASSIST_MESSAGE_MAX_LENGTH}
                        disabled={isClosed || limitReached}
                        onChange={(event) => setText(event.target.value)}
                        onKeyDown={(event) => {
                            if (
                                event.key === "Enter" &&
                                !event.shiftKey &&
                                !event.metaKey &&
                                !event.ctrlKey &&
                                !event.nativeEvent.isComposing
                            ) {
                                event.preventDefault();
                                submit(text);
                            }
                        }}
                        className="field-sizing-content max-h-36 min-h-9 flex-1 resize-none bg-transparent py-2 text-[14.5px] leading-5 outline-none placeholder:text-nx-ink-3 disabled:cursor-not-allowed"
                    />
                    <Button
                        type="submit"
                        className="h-9 rounded-md px-3 text-[13.5px] tracking-normal shadow-none hover:shadow-none"
                        disabled={
                            !text.trim() ||
                            isBusy ||
                            isClosed ||
                            limitReached
                        }
                    >
                        <ArrowUp className="!size-3.5" />
                        {t("assist.chat.send")}
                    </Button>
                </form>
                {isAgent ? (
                    <p className="text-right text-[12.5px] text-nx-ink-3 tabular-nums">
                        {t("assist.chat.counter", {
                            count: conversation.sessionMessageCount,
                            limit: sessionLimit,
                        })}
                    </p>
                ) : null}
            </div>
        </div>
    );
}

function ChatMessage({
    message,
    onOption,
    children,
}: {
    message: IAssistMessageEntity;
    onOption?: (option: string) => void;
    children: React.ReactNode;
}) {
    if (message.role === "SYSTEM") {
        return <SystemDivider message={message} />;
    }
    if (message.role === "EMPLOYEE") {
        return <UserBubble content={message.content} />;
    }
    const isAgent = message.role === "AGENT";
    const question = message.blocks.find(
        (block) => block.type === "QUESTION",
    );
    const options = message.blocks.find(
        (block) => block.type === "OPTIONS",
    );
    const hasCard = message.blocks.some(
        ({ type }) => type === "TICKET_CARD",
    );

    const bubble = (
        <div
            className={cn(
                "flex w-fit max-w-[600px] flex-col gap-3 rounded-xl rounded-tl border border-nx-rule px-4 py-3 text-[14.5px] leading-normal",
                isAgent ? "bg-nx-paper" : "bg-[#e3f4ea]",
            )}
        >
            {message.content ? (
                <p className="break-words whitespace-pre-line">
                    {message.content}
                </p>
            ) : null}
            {question ? (
                <p className="font-semibold">{question.text}</p>
            ) : null}
            {options ? (
                <div className="flex flex-wrap gap-1.5">
                    {options.options.map((option) => (
                        <button
                            key={option}
                            type="button"
                            disabled={!onOption}
                            onClick={() => onOption?.(option)}
                            className="rounded-lg border border-nx-rule px-3 py-[7px] text-[13.5px] leading-none font-medium transition-colors enabled:cursor-pointer enabled:hover:border-nx-brand enabled:hover:bg-nx-brand-soft enabled:hover:text-nx-brand-text focus-visible:outline-2 focus-visible:outline-nx-brand disabled:text-nx-ink-3"
                        >
                            {option}
                        </button>
                    ))}
                </div>
            ) : null}
        </div>
    );

    return (
        <div className="flex flex-col gap-1.5">
            {isAgent ? (
                <DecisionTrace
                    author={message.authorName}
                    decision={message.decision}
                />
            ) : (
                <p className="flex items-center gap-1.5 text-[12.5px] font-semibold">
                    {message.authorName}
                    {message.authorTeam ? (
                        <span className="rounded-md bg-nx-success-soft px-1.5 py-px text-[11px] text-nx-success-text">
                            {message.authorTeam}
                        </span>
                    ) : null}
                    <span className="text-[11px] font-normal text-nx-ink-3">
                        {formatTime(message.createdAt)}
                    </span>
                </p>
            )}
            {/* A ticket comes first, then what to do about it. */}
            {hasCard ? (
                <>
                    {children}
                    {bubble}
                </>
            ) : (
                <>
                    {bubble}
                    {children}
                </>
            )}
        </div>
    );
}

function UserBubble({
    content,
    isSending = false,
}: {
    content: string;
    isSending?: boolean;
}) {
    return (
        <div className="flex justify-end">
            <p
                className={cn(
                    "max-w-[min(520px,88%)] rounded-xl rounded-br bg-nx-ink px-4 py-[11px] text-[14.5px] leading-[1.45] break-words whitespace-pre-line text-white",
                    isSending && "opacity-70",
                )}
            >
                {content}
            </p>
        </div>
    );
}

function Thinking({ steps }: { steps: string[] }) {
    const { t } = useTranslation();
    return (
        <div
            role="status"
            className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[12.5px] text-nx-ink-3"
        >
            <span className="font-semibold text-nx-ink">Nexo Assist</span>
            {steps.map((step) => (
                <span key={step} className="flex items-center gap-1">
                    <Check className="size-3" />
                    {step}
                </span>
            ))}
            <span className="flex items-center gap-1.5">
                <LoaderCircle className="size-3 animate-spin" />
                {t("assist.chat.thinking")}
            </span>
        </div>
    );
}

function Notice({
    text,
    children,
}: {
    text: string;
    children?: React.ReactNode;
}) {
    return (
        <div
            role="status"
            className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-nx-desk px-4 py-2.5 text-[13.5px] text-nx-ink-2"
        >
            {text}
            {children}
        </div>
    );
}

function Welcome({
    name,
    onPick,
}: {
    name: string;
    onPick: (text: string) => void;
}) {
    const { t } = useTranslation();
    return (
        <div className="flex flex-1 flex-col items-start justify-center gap-4 py-10">
            <h1 className="nx-display text-[34px] font-normal leading-tight tracking-[-0.6px]">
                {t("assist.chat.welcomeTitle", { name })}
            </h1>
            <p className="max-w-[520px] text-[15.5px] leading-normal text-nx-ink-3">
                {t("assist.chat.welcomeBody")}
            </p>
            <div className="flex flex-wrap gap-1.5">
                {SUGGESTIONS.map((key) => (
                    <button
                        key={key}
                        type="button"
                        onClick={() => onPick(t(key))}
                        className="cursor-pointer rounded-lg border border-nx-rule px-3 py-2 text-[13.5px] font-medium hover:border-nx-brand hover:bg-nx-brand-soft hover:text-nx-brand-text focus-visible:outline-2 focus-visible:outline-nx-brand"
                    >
                        {t(key)}
                    </button>
                ))}
            </div>
        </div>
    );
}
