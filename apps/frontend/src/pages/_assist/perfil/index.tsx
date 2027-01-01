import { createFileRoute } from "@tanstack/react-router";
import { KeyRound, Lock } from "lucide-react";
import { useState } from "react";
import { ChangePasswordDialog } from "@/components/accounts/change-password-dialog";
import { EmployeeShell } from "@/components/assist/employee-shell";
import { Button } from "@/components/ui/button";
import { useTranslation } from "@/contexts/TranslationsContext";

export const Route = createFileRoute("/_assist/perfil/")({
    component: ProfilePage,
});

const CARD =
    "overflow-hidden rounded-2xl border border-nx-ink/10 bg-nx-paper nx-shadow-card";

function ProfilePage() {
    const { t } = useTranslation();
    const { employee } = Route.useRouteContext();
    const [isChanging, setIsChanging] = useState(false);
    const rows = [
        { label: t("assist.profile.name"), value: employee.name },
        {
            label: t("assist.profile.email"),
            value: employee.email,
            managed: true,
        },
        {
            label: t("assist.profile.department"),
            value: employee.department,
        },
        ...(employee.deviceOs
            ? [
                  {
                      label: t("assist.profile.device"),
                      value: employee.deviceOs,
                      managed: true,
                  },
              ]
            : []),
    ];

    return (
        <EmployeeShell
            employee={employee}
            title={t("assist.nav.profile")}
        >
            <div className="flex-1 overflow-y-auto px-4 py-8 md:px-10 md:py-12">
                <div className="mx-auto flex max-w-[600px] flex-col gap-8">
                    <div className="flex flex-col gap-1.5">
                        <h1 className="text-[24px] font-bold tracking-[-0.4px]">
                            {t("assist.nav.profile")}
                        </h1>
                        <p className="text-[14.5px] text-nx-ink-3">
                            {t("assist.profile.subtitle")}
                        </p>
                    </div>
                    <dl className={CARD}>
                        {rows.map(({ label, value, managed }) => (
                            <div
                                key={label}
                                className="flex flex-wrap items-center gap-x-4 gap-y-1 border-b border-nx-rule px-6 py-5 last:border-b-0"
                            >
                                <dt className="w-40 text-[13.5px] text-nx-ink-3">
                                    {label}
                                </dt>
                                <dd className="flex-1 text-[14.5px] font-medium break-all">
                                    {value}
                                </dd>
                                {managed ? (
                                    <span className="flex items-center gap-1.5 text-[12.5px] text-nx-ink-3">
                                        <Lock className="size-[13px]" />
                                        {t("assist.profile.managed")}
                                    </span>
                                ) : null}
                            </div>
                        ))}
                    </dl>
                    <section className={CARD}>
                        <div className="flex flex-wrap items-center gap-4 p-6">
                            <span className="flex size-10 items-center justify-center rounded-full bg-nx-desk">
                                <KeyRound className="size-[18px] text-nx-ink-2" />
                            </span>
                            <div className="flex-1">
                                <h2 className="text-[14.5px] font-semibold">
                                    {t("assist.profile.password")}
                                </h2>
                                <p className="text-[13.5px] text-nx-ink-3">
                                    {t("assist.profile.passwordHint")}
                                </p>
                            </div>
                            <Button
                                variant="outline"
                                className="h-9 px-3.5 text-[13.5px] font-medium tracking-normal"
                                onClick={() => setIsChanging(true)}
                            >
                                {t("password.title")}
                            </Button>
                        </div>
                        {isChanging ? (
                            <ChangePasswordDialog
                                className="nexo"
                                onClose={() => setIsChanging(false)}
                            />
                        ) : null}
                    </section>
                </div>
            </div>
        </EmployeeShell>
    );
}
