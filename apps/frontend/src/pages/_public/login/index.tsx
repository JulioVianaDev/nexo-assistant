import { createFileRoute } from "@tanstack/react-router";
import { LoginForm } from "@/components/login-form";
import { LoginShowcase } from "@/components/login-form/showcase";
import { useTranslation } from "@/contexts/TranslationsContext";

export const Route = createFileRoute("/_public/login/")({
    component: RouteComponent,
});

function RouteComponent() {
    const { t } = useTranslation();

    return (
        <div className="nexo flex min-h-dvh">
            <LoginShowcase />
            <main className="flex flex-1 flex-col items-center justify-between gap-8 px-6 py-10 md:px-16">
                <p className="flex gap-1.5 self-end text-[13.5px]">
                    <span className="text-nx-ink-3">
                        {t("assist.login.trouble")}
                    </span>
                    <span className="font-semibold text-nx-brand-text">
                        {t("assist.login.callUs")}
                    </span>
                </p>
                <LoginForm />
                <footer className="flex w-full justify-between gap-4 text-[12.5px] text-nx-ink-3">
                    <span>
                        {t("assist.login.copyright", {
                            year: new Date().getFullYear(),
                        })}
                    </span>
                    <span>{t("assist.login.privacy")}</span>
                </footer>
            </main>
        </div>
    );
}
