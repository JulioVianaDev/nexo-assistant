import { useEffect, useState } from "react";
import { LoaderCircle } from "lucide-react";
import { Dot } from "@/components/assist/nexo-brand";
import { CARD_CLASS, Field } from "@/components/assist/ticket-blocks";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useTranslation } from "@/contexts/TranslationsContext";
import { formatDeadline, PRIORITY_DOT } from "@/lib/assist-format";
import { cn } from "@/lib/utils";
import type { IPutAssistDraftBodyRequest } from "@global-types/body-requests/assist-conversation.body-request";
import type { IAssistDraftView } from "@global-types/entities/assist-conversation.entity-type";
import {
    TICKET_AFFECTED,
    TICKET_AFFECTED_LABELS,
    TICKET_CATEGORIES,
    TICKET_CATEGORY_LABELS,
    TICKET_PRIORITY_LABELS,
    type TicketAffected,
    type TicketCategory,
} from "@global-types/entities/ticket.entity-type";

const STATUS_CLASS: Record<
    IAssistDraftView["status"],
    { dot: string; text: string }
> = {
    PENDING: { dot: "bg-nx-warning", text: "text-nx-warning-text" },
    EXECUTING: { dot: "bg-nx-brand", text: "text-nx-brand-text" },
    CONFIRMED: { dot: "bg-nx-success", text: "text-nx-success-text" },
    CANCELLED: { dot: "bg-nx-ink-3/40", text: "text-nx-ink-3" },
    SUPERSEDED: { dot: "bg-nx-ink-3/40", text: "text-nx-ink-3" },
};

export interface DraftActions {
    isBusy: boolean;
    isConfirming: boolean;
    onConfirm: () => void;
    onCancel: () => void;
    onSave: (
        payload: IPutAssistDraftBodyRequest,
        onSaved: () => void,
    ) => void;
}

/** Nothing reaches the ticket service before "Confirmar". */
export function DraftCard({
    draft,
    actions,
}: {
    draft: IAssistDraftView;
    /** Omitted where the draft is read-only (console, history). */
    actions?: DraftActions;
}) {
    const { t } = useTranslation();
    const [isEditing, setIsEditing] = useState(false);
    const { payload, status, kind } = draft;
    const tone = STATUS_CLASS[status];
    const canAct = status === "PENDING" && actions !== undefined;
    const isCreate = kind === "CREATE";
    const onConfirm = actions?.onConfirm;
    const hotkey = canAct && !isEditing && !actions.isBusy;

    useEffect(() => {
        if (!hotkey) return;
        const listener = (event: KeyboardEvent) => {
            if (
                event.key === "Enter" &&
                (event.metaKey || event.ctrlKey) &&
                !event.repeat
            ) {
                event.preventDefault();
                onConfirm?.();
            }
        };
        window.addEventListener("keydown", listener);
        return () => window.removeEventListener("keydown", listener);
    }, [hotkey, onConfirm]);

    return (
        <article className={CARD_CLASS}>
            <div className="flex flex-col gap-1.5 px-[18px] pt-4 pb-3.5">
                <div className="flex flex-wrap items-center gap-2 pb-0.5 text-[12.5px] text-nx-ink-3">
                    <span className="font-medium">
                        {t(`assist.draft.kind.${kind}`, {
                            number: draft.ticketNumber ?? "",
                        })}
                    </span>
                    <Dot className="size-[3px] bg-nx-ink-3/40" />
                    <span>
                        {t("assist.draft.code", { code: draft.code })}
                    </span>
                    <span
                        className={cn(
                            "ml-auto flex items-center gap-1.5 font-medium",
                            tone.text,
                        )}
                    >
                        <Dot className={cn("size-1.5", tone.dot)} />
                        {t(`assist.draft.status.${status}`)}
                    </span>
                </div>
                {canAct && isEditing ? null : (
                    <>
                        <h3 className="text-[18px] leading-tight font-semibold tracking-[-0.2px]">
                            {payload.title}
                        </h3>
                        <p className="text-[14.5px] leading-normal whitespace-pre-line text-nx-ink-2">
                            {isCreate
                                ? payload.description
                                : payload.updateText}
                        </p>
                    </>
                )}
            </div>
            {canAct && isEditing ? (
                <DraftForm
                    draft={draft}
                    isBusy={actions.isBusy}
                    onDiscard={() => setIsEditing(false)}
                    onSave={(changes) =>
                        actions.onSave(changes, () =>
                            setIsEditing(false),
                        )
                    }
                />
            ) : (
                <dl className="mx-[18px] grid grid-cols-1 gap-x-6 gap-y-3 border-t border-nx-rule pt-3 pb-4 sm:grid-cols-3">
                    <Field label={t("assist.ticket.category")}>
                        {TICKET_CATEGORY_LABELS[payload.category]}
                    </Field>
                    <Field label={t("assist.ticket.priority")}>
                        <Dot
                            className={cn(
                                "size-1.5",
                                PRIORITY_DOT[payload.priority],
                            )}
                        />
                        {TICKET_PRIORITY_LABELS[payload.priority]}
                        {draft.dueAt && status === "PENDING" ? (
                            <span className="text-[13.5px] font-normal text-nx-ink-3">
                                ·{" "}
                                {t("assist.draft.dueAt", {
                                    date: formatDeadline(draft.dueAt),
                                })}
                            </span>
                        ) : null}
                    </Field>
                    <Field label={t("assist.ticket.affected")}>
                        {TICKET_AFFECTED_LABELS[payload.affected]}
                    </Field>
                </dl>
            )}
            {canAct && !isEditing ? (
                <div className="flex items-center gap-1.5 border-t border-nx-rule bg-nx-desk p-2">
                    <Button
                        className="h-9 px-3.5 text-[13.5px] tracking-normal shadow-none hover:shadow-none"
                        disabled={actions.isBusy}
                        onClick={actions.onConfirm}
                    >
                        {actions.isConfirming ? (
                            <LoaderCircle className="animate-spin" />
                        ) : null}
                        {t("assist.draft.confirm")}
                        <kbd className="hidden rounded-md bg-white/15 px-1.5 py-px font-sans text-[11.5px] font-normal sm:inline">
                            {isMac() ? "⌘↵" : "Ctrl ↵"}
                        </kbd>
                    </Button>
                    <Button
                        variant="outline"
                        className="h-9 px-3.5 text-[13.5px] font-medium tracking-normal"
                        disabled={actions.isBusy}
                        onClick={() => setIsEditing(true)}
                    >
                        {t("assist.draft.edit")}
                    </Button>
                    <Button
                        variant="ghost"
                        className="h-9 px-3.5 text-[13.5px] font-medium tracking-normal text-nx-ink-2"
                        disabled={actions.isBusy}
                        onClick={actions.onCancel}
                    >
                        {t("assist.draft.cancel")}
                    </Button>
                </div>
            ) : null}
        </article>
    );
}

function isMac(): boolean {
    return /Mac|iPhone|iPad/.test(navigator.userAgent);
}

const SELECT_CLASS =
    "h-10 w-full rounded-lg border border-input bg-nx-paper px-3 text-[14.5px] focus-visible:outline-2 focus-visible:outline-nx-brand";

function DraftForm({
    draft,
    isBusy,
    onDiscard,
    onSave,
}: {
    draft: IAssistDraftView;
    isBusy: boolean;
    onDiscard: () => void;
    onSave: (payload: IPutAssistDraftBodyRequest) => void;
}) {
    const { t } = useTranslation();
    const { payload } = draft;
    const isCreate = draft.kind === "CREATE";
    const [title, setTitle] = useState(payload.title);
    const [text, setText] = useState(
        (isCreate ? payload.description : payload.updateText) ?? "",
    );
    const [category, setCategory] = useState(payload.category);
    const [affected, setAffected] = useState(payload.affected);
    const isValid =
        text.trim() !== "" && (!isCreate || title.trim() !== "");

    const submit = (event: React.FormEvent) => {
        event.preventDefault();
        if (!isValid) return;
        onSave(
            isCreate
                ? {
                      title: title.trim(),
                      description: text.trim(),
                      category,
                      affected,
                  }
                : { updateText: text.trim() },
        );
    };

    return (
        <form
            onSubmit={submit}
            className="flex flex-col gap-3 px-[18px] pb-4 text-[13.5px] font-medium"
        >
            {isCreate ? (
                <label className="flex flex-col gap-1.5">
                    {t("assist.draft.titleField")}
                    <Input
                        autoFocus
                        value={title}
                        maxLength={120}
                        onChange={(event) =>
                            setTitle(event.target.value)
                        }
                    />
                </label>
            ) : null}
            <label className="flex flex-col gap-1.5">
                {t(
                    isCreate
                        ? "assist.draft.descriptionField"
                        : "assist.draft.updateField",
                )}
                <Textarea
                    rows={3}
                    autoFocus={!isCreate}
                    value={text}
                    maxLength={2000}
                    onChange={(event) => setText(event.target.value)}
                />
            </label>
            {isCreate ? (
                <div className="grid gap-3 sm:grid-cols-2">
                    <label className="flex flex-col gap-1.5">
                        {t("assist.ticket.category")}
                        <select
                            className={SELECT_CLASS}
                            value={category}
                            onChange={(event) =>
                                setCategory(
                                    event.target.value as TicketCategory,
                                )
                            }
                        >
                            {TICKET_CATEGORIES.map((value) => (
                                <option key={value} value={value}>
                                    {TICKET_CATEGORY_LABELS[value]}
                                </option>
                            ))}
                        </select>
                    </label>
                    <label className="flex flex-col gap-1.5">
                        {t("assist.ticket.affected")}
                        <select
                            className={SELECT_CLASS}
                            value={affected}
                            onChange={(event) =>
                                setAffected(
                                    event.target.value as TicketAffected,
                                )
                            }
                        >
                            {TICKET_AFFECTED.map((value) => (
                                <option key={value} value={value}>
                                    {TICKET_AFFECTED_LABELS[value]}
                                </option>
                            ))}
                        </select>
                    </label>
                    <p className="text-[12.5px] font-normal text-nx-ink-3 sm:col-span-2">
                        {t("assist.draft.priorityHint")}
                    </p>
                </div>
            ) : null}
            <div className="flex gap-1.5">
                <Button
                    type="submit"
                    className="h-9 px-3.5 text-[13.5px] tracking-normal shadow-none hover:shadow-none"
                    disabled={!isValid || isBusy}
                >
                    {isBusy ? (
                        <LoaderCircle className="animate-spin" />
                    ) : null}
                    {t("assist.draft.save")}
                </Button>
                <Button
                    type="button"
                    variant="ghost"
                    className="h-9 px-3.5 text-[13.5px] font-medium tracking-normal"
                    onClick={onDiscard}
                >
                    {t("assist.draft.discard")}
                </Button>
            </div>
        </form>
    );
}
