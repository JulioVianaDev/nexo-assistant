import { FlaskConical, Pencil, Trash2 } from "lucide-react";
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
    AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useTranslation } from "@/contexts/TranslationsContext";
import {
    useActivateAssistAgentMutation,
    useDeleteAssistAgentMutation,
} from "@/hooks/query/assist-settings/assist-settings.query";
import type { IAssistAgentEntity } from "@global-types/entities/assist-settings.entity-type";
import { PROVIDER_LABELS } from "./provider-labels";

export function AgentCard({
    agent,
    onEdit,
    onTest,
}: {
    agent: IAssistAgentEntity;
    onEdit: () => void;
    onTest: () => void;
}) {
    const { t } = useTranslation();
    const activate = useActivateAssistAgentMutation();
    const remove = useDeleteAssistAgentMutation();

    return (
        <li className="flex flex-wrap items-center gap-4 rounded-xl border bg-card p-5">
            <div className="min-w-0 flex-1 basis-72">
                <h3 className="flex flex-wrap items-center gap-2 font-semibold">
                    <span className="break-words">{agent.name}</span>
                    {agent.isActive ? (
                        <Badge>{t("assistSettings.active")}</Badge>
                    ) : null}
                </h3>
                <p className="mt-1 text-sm break-words">
                    {PROVIDER_LABELS[agent.provider]} · {agent.model} ·{" "}
                    {t(`assistSettings.efforts.${agent.effort}`)}
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                    {t("assistSettings.summary", {
                        seconds: String(agent.timeoutSeconds),
                        confidence: String(agent.minConfidence),
                        limit: String(agent.sessionMessageLimit),
                    })}
                </p>
            </div>
            <div className="flex flex-wrap gap-2">
                {agent.isActive ? null : (
                    <Button
                        size="sm"
                        disabled={activate.isPending}
                        onClick={() => activate.mutate(agent.id)}
                    >
                        {t("assistSettings.activate")}
                    </Button>
                )}
                <Button size="sm" variant="outline" onClick={onTest}>
                    <FlaskConical />
                    {t("assistSettings.test")}
                </Button>
                <Button size="sm" variant="outline" onClick={onEdit}>
                    <Pencil />
                    {t("assistSettings.edit")}
                </Button>
                {agent.isActive ? null : (
                    <AlertDialog>
                        <AlertDialogTrigger asChild>
                            <Button size="sm" variant="ghost">
                                <Trash2 />
                                {t("assistSettings.delete")}
                            </Button>
                        </AlertDialogTrigger>
                        <AlertDialogContent>
                            <AlertDialogHeader>
                                <AlertDialogTitle>
                                    {t("assistSettings.deleteTitle", {
                                        name: agent.name,
                                    })}
                                </AlertDialogTitle>
                                <AlertDialogDescription>
                                    {t("assistSettings.deleteText")}
                                </AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter>
                                <AlertDialogCancel>
                                    {t("assistSettings.cancel")}
                                </AlertDialogCancel>
                                <AlertDialogAction
                                    onClick={() => remove.mutate(agent.id)}
                                >
                                    {t("assistSettings.delete")}
                                </AlertDialogAction>
                            </AlertDialogFooter>
                        </AlertDialogContent>
                    </AlertDialog>
                )}
            </div>
        </li>
    );
}
