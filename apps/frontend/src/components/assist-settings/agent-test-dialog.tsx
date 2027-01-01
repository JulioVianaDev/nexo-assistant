import { useId, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useTranslation } from "@/contexts/TranslationsContext";
import { useTestAssistAgentMutation } from "@/hooks/query/assist-settings/assist-settings.query";
import { ASSIST_MESSAGE_MAX_LENGTH } from "@global-types/body-requests/assist-conversation.body-request";
import { ASSIST_ACTION_LABELS } from "@global-types/entities/assist-conversation.entity-type";
import type { IAssistAgentEntity } from "@global-types/entities/assist-settings.entity-type";

/** Tries an agent before (or after) it is the one in use. */
export function AgentTestDialog({
    agent,
    onClose,
}: {
    agent: IAssistAgentEntity;
    onClose: () => void;
}) {
    const { t } = useTranslation();
    const messageId = useId();
    const [content, setContent] = useState(() =>
        t("assistSettings.testDefault"),
    );
    const test = useTestAssistAgentMutation();
    const result = test.data;

    const submit = (event: FormEvent) => {
        event.preventDefault();
        test.mutate({ id: agent.id, content });
    };

    return (
        <Dialog open onOpenChange={(open) => !open && onClose()}>
            <DialogContent className="max-h-[90dvh] overflow-y-auto">
                <DialogHeader>
                    <DialogTitle>
                        {t("assistSettings.testTitle", { name: agent.name })}
                    </DialogTitle>
                    <DialogDescription>
                        {t("assistSettings.testText")}
                    </DialogDescription>
                </DialogHeader>
                <form onSubmit={submit} className="flex flex-col gap-4">
                    <div className="flex flex-col gap-2">
                        <Label htmlFor={messageId}>
                            {t("assistSettings.testMessage")}
                        </Label>
                        <Textarea
                            id={messageId}
                            required
                            rows={3}
                            maxLength={ASSIST_MESSAGE_MAX_LENGTH}
                            value={content}
                            onChange={(event) =>
                                setContent(event.target.value)
                            }
                        />
                    </div>
                    <div role="status">
                        {result && !test.isPending ? (
                            <div className="rounded-lg border bg-muted/40 p-4 text-sm">
                                {result.ok ? (
                                    <>
                                        <p className="whitespace-pre-wrap">
                                            {result.reply}
                                        </p>
                                        <p className="mt-2 text-xs text-muted-foreground">
                                            {t("assistSettings.testMeta", {
                                                action: ASSIST_ACTION_LABELS[
                                                    result.action
                                                ],
                                                confidence: String(
                                                    Math.round(
                                                        result.confidence,
                                                    ),
                                                ),
                                                seconds: (
                                                    result.latencyMs / 1000
                                                ).toFixed(1),
                                                tokens: String(
                                                    result.totalTokens,
                                                ),
                                            })}
                                        </p>
                                    </>
                                ) : (
                                    <>
                                        <p className="font-medium text-destructive">
                                            {t("assistSettings.testFailed")}
                                        </p>
                                        <p className="mt-1 break-words">
                                            {result.error}
                                        </p>
                                    </>
                                )}
                            </div>
                        ) : null}
                    </div>
                    <DialogFooter>
                        <Button
                            type="button"
                            variant="outline"
                            onClick={onClose}
                        >
                            {t("assistSettings.close")}
                        </Button>
                        <Button
                            type="submit"
                            disabled={!content.trim() || test.isPending}
                        >
                            {test.isPending
                                ? t("assistSettings.testing")
                                : t("assistSettings.runTest")}
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}
