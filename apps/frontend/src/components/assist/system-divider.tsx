import { ArrowRightLeft } from "lucide-react";
import { useTranslation } from "@/contexts/TranslationsContext";
import { formatDay, formatTime, isSameDay } from "@/lib/assist-format";
import type { IAssistMessageEntity } from "@global-types/entities/assist-conversation.entity-type";

export function SystemDivider({
    message,
}: {
    message: IAssistMessageEntity;
}) {
    return (
        <div className="flex w-full items-center gap-3 pt-2 text-[12px] font-medium text-nx-ink-3">
            <span className="h-px min-w-4 flex-1 bg-nx-ink/10" />
            <span className="flex items-center gap-1.5 text-center">
                <ArrowRightLeft className="size-[13px] shrink-0" />
                {message.content} · {formatTime(message.createdAt)}
            </span>
            <span className="h-px min-w-4 flex-1 bg-nx-ink/10" />
        </div>
    );
}

/** Pill shown when the day changes between two messages. */
export function DayDivider({
    current,
    previous,
}: {
    current: IAssistMessageEntity;
    previous?: IAssistMessageEntity;
}) {
    const { t } = useTranslation();
    if (previous && isSameDay(previous.createdAt, current.createdAt)) {
        return null;
    }
    return (
        <div className="flex justify-center">
            <span className="rounded-full bg-nx-paper/80 px-2.5 py-1 text-[12px] font-medium text-nx-ink-3">
                {isSameDay(current.createdAt, new Date())
                    ? t("assist.chat.today")
                    : formatDay(current.createdAt)}
            </span>
        </div>
    );
}
