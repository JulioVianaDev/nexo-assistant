import type { ReactNode } from "react";
import { LoaderCircle, RotateCcw, TriangleAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useTranslation } from "@/contexts/TranslationsContext";
import { extractAxiosErrorMessage } from "@/lib/extract-axios-error-message";

export function AssistLoading({ label }: { label: string }) {
    return (
        <div
            role="status"
            className="flex flex-1 items-center justify-center gap-2 p-8 text-[14.5px] text-nx-ink-3"
        >
            <LoaderCircle className="size-4 animate-spin" />
            {label}
        </div>
    );
}

export function AssistError({
    error,
    onRetry,
}: {
    error: unknown;
    onRetry: () => void;
}) {
    const { t } = useTranslation();
    return (
        <div
            role="alert"
            className="flex flex-1 flex-col items-center justify-center gap-3 p-8 text-center"
        >
            <span className="flex size-10 items-center justify-center rounded-full bg-nx-danger-soft text-nx-danger-text">
                <TriangleAlert className="size-[18px]" />
            </span>
            <p className="max-w-sm text-[14.5px] text-nx-ink-2">
                {extractAxiosErrorMessage(
                    error,
                    t("assist.errors.load"),
                )}
            </p>
            <Button variant="outline" size="sm" onClick={onRetry}>
                <RotateCcw />
                {t("assist.errors.retry")}
            </Button>
        </div>
    );
}

export function AssistEmpty({
    title,
    children,
}: {
    title: string;
    children?: ReactNode;
}) {
    return (
        <div className="flex flex-1 flex-col items-center justify-center gap-2 p-8 text-center">
            <p className="text-[15.5px] font-semibold">{title}</p>
            {children}
        </div>
    );
}
