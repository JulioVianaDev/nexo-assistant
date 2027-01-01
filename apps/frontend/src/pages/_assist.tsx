import {
    createFileRoute,
    isRedirect,
    Outlet,
    redirect,
} from "@tanstack/react-router";
import {
    AssistError,
    AssistLoading,
} from "@/components/assist/assist-state";
import { useTranslation } from "@/contexts/TranslationsContext";
import { ensureMyEmployeeQueryConfig } from "@/hooks/query/employee/employee.query";
import { useUserStore } from "@/zustand/user.store";
import { isAxiosError } from "axios";

const CONSOLE_PATH = "/console";

/** Nexo Assist screens: own layout, light theme and access by role. */
export const Route = createFileRoute("/_assist")({
    beforeLoad: async ({ context, location }) => {
        const { userAuth } = useUserStore.getState();
        if (!userAuth) {
            throw redirect({
                to: "/login",
                search: { redirect: location.pathname },
            });
        }
        try {
            const employee = await context.queryClient.ensureQueryData(
                ensureMyEmployeeQueryConfig(),
            );
            const isAnalyst = employee.kind === "ANALYST";
            const inConsole = location.pathname.startsWith(CONSOLE_PATH);
            if (isAnalyst !== inConsole) {
                throw redirect({
                    to: isAnalyst ? CONSOLE_PATH : "/atendimento",
                });
            }
            return { employee };
        } catch (error) {
            // The administrator is not an employee: their home is the panel.
            if (
                !isRedirect(error) &&
                userAuth.role === "ADMIN" &&
                isAxiosError(error) &&
                [403, 404].includes(error.response?.status ?? 0)
            ) {
                throw redirect({ to: "/admin/agents" });
            }
            throw error;
        }
    },
    component: Outlet,
    pendingComponent: AssistPending,
    errorComponent: ({ error }) => (
        <div className="nexo flex h-dvh">
            <AssistError
                error={error}
                onRetry={() => window.location.reload()}
            />
        </div>
    ),
});

function AssistPending() {
    const { t } = useTranslation();
    return (
        <div className="nexo flex h-dvh">
            <AssistLoading label={t("assist.loading")} />
        </div>
    );
}
