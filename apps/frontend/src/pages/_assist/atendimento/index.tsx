import { createFileRoute } from "@tanstack/react-router";
import { AssistChat } from "@/components/assist/assist-chat";
import {
    AssistError,
    AssistLoading,
} from "@/components/assist/assist-state";
import { EmployeeShell } from "@/components/assist/employee-shell";
import { Dot } from "@/components/assist/nexo-brand";
import { useSocketStatus } from "@/api/useSocketStatus";
import { useTranslation } from "@/contexts/TranslationsContext";
import { useCurrentAssistConversationQuery } from "@/hooks/query/assist-conversation/assist-conversation.query";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_assist/atendimento/")({
    component: AttendancePage,
});

function AttendancePage() {
    const { t } = useTranslation();
    const { employee } = Route.useRouteContext();
    const { data, error, refetch } =
        useCurrentAssistConversationQuery();
    const isConnected = useSocketStatus();
    const isAgent = (data?.conversation.mode ?? "AGENT") === "AGENT";

    return (
        <EmployeeShell
            employee={employee}
            title={t("assist.nav.chat")}
            status={
                <span
                    className={cn(
                        "flex items-center gap-[7px] rounded-full px-2.5 py-[5px] text-[12.5px] font-semibold",
                        isConnected && isAgent
                            ? "bg-nx-success-soft text-nx-success-text"
                            : "bg-nx-warning-soft text-nx-warning-text",
                    )}
                >
                    <Dot
                        className={
                            isConnected && isAgent
                                ? "bg-nx-success"
                                : "bg-nx-warning"
                        }
                    />
                    {!isConnected
                        ? t("assist.status.reconnecting")
                        : isAgent
                          ? t("assist.status.online")
                          : data?.conversation.mode === "ANALYST"
                            ? t("assist.status.analyst")
                            : t("assist.status.waiting")}
                </span>
            }
        >
            {data ? (
                <AssistChat
                    key={data.conversation.id}
                    data={data}
                    employeeName={employee.name}
                />
            ) : error ? (
                <AssistError
                    error={error}
                    onRetry={() => void refetch()}
                />
            ) : (
                <AssistLoading label={t("assist.chat.loading")} />
            )}
        </EmployeeShell>
    );
}
