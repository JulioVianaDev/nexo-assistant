import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Plus } from "lucide-react";
import { AgentCard } from "@/components/assist-settings/agent-card";
import { AgentDialog } from "@/components/assist-settings/agent-dialog";
import { AgentTestDialog } from "@/components/assist-settings/agent-test-dialog";
import { ProviderCard } from "@/components/assist-settings/provider-card";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/ui/page-header";
import { useTranslation } from "@/contexts/TranslationsContext";
import { useAssistSettingsQuery } from "@/hooks/query/assist-settings/assist-settings.query";
import type { IAssistAgentEntity } from "@global-types/entities/assist-settings.entity-type";

export const Route = createFileRoute(
    "/_authenticated/_admin/admin/agents/",
)({
    component: AgentsPage,
});

type OpenDialog =
    | { type: "edit"; agent: IAssistAgentEntity | null }
    | { type: "test"; agent: IAssistAgentEntity }
    | null;

function AgentsPage() {
    const { t } = useTranslation();
    const { data, error, refetch } = useAssistSettingsQuery();
    const [dialog, setDialog] = useState<OpenDialog>(null);
    const closeDialog = () => setDialog(null);

    return (
        <div className="mx-auto w-full max-w-5xl p-4 md:p-8">
            <PageHeader
                title={t("assistSettings.title")}
                subtitle={t("assistSettings.subtitle")}
            />
            {data ? (
                <div className="flex flex-col gap-10">
                    <section className="flex flex-col gap-4">
                        <h2 className="text-lg font-semibold">
                            {t("assistSettings.providers")}
                        </h2>
                        <div className="grid gap-4 md:grid-cols-2">
                            {data.providers.map((status) => (
                                <ProviderCard
                                    key={status.provider}
                                    status={status}
                                />
                            ))}
                        </div>
                    </section>
                    <section className="flex flex-col gap-4">
                        <div className="flex items-center justify-between gap-4">
                            <h2 className="text-lg font-semibold">
                                {t("assistSettings.agents")}
                            </h2>
                            <Button
                                onClick={() =>
                                    setDialog({ type: "edit", agent: null })
                                }
                            >
                                <Plus />
                                {t("assistSettings.newAgent")}
                            </Button>
                        </div>
                        {data.agents.length > 0 ? (
                            <ul className="flex flex-col gap-3">
                                {data.agents.map((agent) => (
                                    <AgentCard
                                        key={agent.id}
                                        agent={agent}
                                        onEdit={() =>
                                            setDialog({ type: "edit", agent })
                                        }
                                        onTest={() =>
                                            setDialog({ type: "test", agent })
                                        }
                                    />
                                ))}
                            </ul>
                        ) : (
                            <p className="rounded-xl border border-dashed p-6 text-sm text-muted-foreground">
                                {t("assistSettings.noAgents")}
                            </p>
                        )}
                    </section>
                </div>
            ) : error ? (
                <div role="alert" className="flex flex-col items-start gap-3">
                    <p className="text-destructive">
                        {t("assistSettings.loadError")}
                    </p>
                    <Button variant="outline" onClick={() => void refetch()}>
                        {t("assistSettings.retry")}
                    </Button>
                </div>
            ) : (
                <p role="status" className="text-muted-foreground">
                    {t("assistSettings.loading")}
                </p>
            )}
            {dialog?.type === "edit" && data ? (
                <AgentDialog
                    agent={dialog.agent}
                    providers={data.providers}
                    onClose={closeDialog}
                />
            ) : null}
            {dialog?.type === "test" ? (
                <AgentTestDialog agent={dialog.agent} onClose={closeDialog} />
            ) : null}
        </div>
    );
}
