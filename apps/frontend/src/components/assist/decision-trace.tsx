import { useEffect, useId, useRef, useState } from "react";
import { Bot, Check, ChevronDown, X } from "lucide-react";
import { useTranslation } from "@/contexts/TranslationsContext";
import { cn } from "@/lib/utils";
import {
    ASSIST_ACTION_LABELS,
    type IAssistDecisionTrace,
} from "@global-types/entities/assist-conversation.entity-type";

/** For answers saved before the minimum was configurable. */
const DEFAULT_MIN_CONFIDENCE = 0.5;

/**
 * Line above each agent answer: what it did, and on demand what it
 * understood, the chosen action, how sure it was and why.
 */
export function DecisionTrace({
    author,
    decision,
    align = "start",
}: {
    author: string;
    decision: IAssistDecisionTrace | null;
    align?: "start" | "end";
}) {
    const { t } = useTranslation();
    const [open, setOpen] = useState(false);
    const panelId = useId();

    return (
        <div
            className={cn(
                "flex w-full flex-col gap-1.5",
                align === "end" && "items-end",
            )}
        >
            <div
                className={cn(
                    "flex flex-wrap items-center gap-x-3 gap-y-1 text-[12.5px] text-nx-ink-3",
                    align === "end" && "justify-end",
                )}
            >
                <span className="flex items-center gap-1.5 font-semibold text-nx-ink">
                    {author}
                    {align === "end" ? (
                        <span className="rounded-md bg-nx-brand-soft px-1.5 py-px text-[11px] text-nx-brand-text">
                            {t("assist.decision.aiTag")}
                        </span>
                    ) : null}
                </span>
                {decision?.steps.map((step, index) => (
                    <span
                        key={index}
                        className={cn(
                            "flex items-center gap-1",
                            step.status === "FAILED" &&
                                "text-nx-danger-text",
                        )}
                    >
                        {step.status === "DONE" ? (
                            <Check className="size-3" />
                        ) : (
                            <X className="size-3" />
                        )}
                        {step.label}
                    </span>
                ))}
                {decision ? (
                    <button
                        type="button"
                        aria-expanded={open}
                        aria-controls={panelId}
                        onClick={() => setOpen((value) => !value)}
                        className="flex cursor-pointer items-center gap-1 rounded font-medium text-nx-brand-text hover:underline focus-visible:outline-2 focus-visible:outline-nx-brand"
                    >
                        {t("assist.decision.toggle")}
                        <ChevronDown
                            className={cn(
                                "size-3 transition-transform",
                                open && "rotate-180",
                            )}
                        />
                    </button>
                ) : null}
            </div>
            {open && decision ? (
                <DecisionDetails id={panelId} decision={decision} />
            ) : null}
        </div>
    );
}

function DecisionDetails({
    id,
    decision,
}: {
    id: string;
    decision: IAssistDecisionTrace;
}) {
    const { t } = useTranslation();
    const panelRef = useRef<HTMLElement>(null);
    // Near the composer the panel would open out of sight.
    useEffect(() => {
        panelRef.current?.scrollIntoView({ block: "nearest" });
    }, []);
    const percent = Math.round(decision.confidence * 100);
    const changedByPolicy =
        decision.proposedAction !== null &&
        decision.proposedAction !== decision.action;

    return (
        <section
            ref={panelRef}
            id={id}
            aria-label={t("assist.decision.title")}
            className="w-full max-w-[600px] rounded-xl border border-nx-rule bg-nx-desk p-4 text-left text-[13.5px] leading-normal"
        >
            <dl className="grid gap-x-4 gap-y-3 sm:grid-cols-[104px_1fr]">
                <Row label={t("assist.decision.understanding")}>
                    {decision.understanding}
                </Row>
                <Row label={t("assist.decision.action")}>
                    <span className="font-semibold">
                        {ASSIST_ACTION_LABELS[decision.action]}
                    </span>
                    {changedByPolicy && decision.proposedAction ? (
                        <span className="block text-[12.5px] text-nx-ink-3">
                            {t("assist.decision.proposed", {
                                action: ASSIST_ACTION_LABELS[
                                    decision.proposedAction
                                ],
                            })}
                        </span>
                    ) : null}
                </Row>
                <Row label={t("assist.decision.confidence")}>
                    <span className="flex items-center gap-2.5">
                        <span
                            aria-hidden="true"
                            className="h-1.5 w-28 overflow-hidden rounded-full bg-nx-rule"
                        >
                            <span
                                className={cn(
                                    "block h-full rounded-full",
                                    decision.confidence <
                                        (decision.minConfidence ??
                                            DEFAULT_MIN_CONFIDENCE)
                                        ? "bg-nx-warning"
                                        : "bg-nx-success",
                                )}
                                style={{ width: `${percent}%` }}
                            />
                        </span>
                        <span className="font-semibold tabular-nums">
                            {percent}%
                        </span>
                    </span>
                </Row>
                <Row label={t("assist.decision.reason")}>
                    {decision.reason}
                </Row>
                {decision.policyNotes.length > 0 ? (
                    <Row label={t("assist.decision.rules")}>
                        <ul className="space-y-1">
                            {decision.policyNotes.map((note) => (
                                <li key={note.rule}>
                                    <span className="font-semibold">
                                        {note.rule}:
                                    </span>{" "}
                                    {note.description}
                                </li>
                            ))}
                        </ul>
                    </Row>
                ) : null}
                {decision.sources.length > 0 ? (
                    <Row label={t("assist.decision.sources")}>
                        {decision.sources
                            .map(({ code, title }) => `${code} · ${title}`)
                            .join(", ")}
                    </Row>
                ) : null}
                {decision.steps.some(({ detail }) => detail) ? (
                    <Row label={t("assist.decision.steps")}>
                        <ol className="space-y-1">
                            {decision.steps.map((step, index) => (
                                <li key={index}>
                                    {step.label}
                                    {step.detail ? (
                                        <span className="text-nx-ink-3">
                                            {" "}
                                            — {step.detail}
                                        </span>
                                    ) : null}
                                </li>
                            ))}
                        </ol>
                    </Row>
                ) : null}
            </dl>
            <p className="mt-3 flex flex-wrap items-center gap-x-2 border-t border-nx-rule pt-2.5 text-[12px] text-nx-ink-3 tabular-nums">
                <Bot className="size-3.5" />
                {decision.model ?? t("assist.decision.noModel")}
                {decision.latencyMs > 0 ? (
                    <span>
                        ·{" "}
                        {t("assist.decision.latency", {
                            seconds: (decision.latencyMs / 1000)
                                .toFixed(1)
                                .replace(".", ","),
                        })}
                    </span>
                ) : null}
                {decision.usage ? (
                    <span>
                        ·{" "}
                        {t("assist.decision.tokens", {
                            input: decision.usage.inputTokens,
                            cached: decision.usage.cachedInputTokens,
                            output: decision.usage.outputTokens,
                        })}
                    </span>
                ) : null}
            </p>
        </section>
    );
}

function Row({
    label,
    children,
}: {
    label: string;
    children: React.ReactNode;
}) {
    return (
        <>
            <dt className="text-nx-ink-3">{label}</dt>
            <dd className="min-w-0 break-words text-nx-ink">{children}</dd>
        </>
    );
}
