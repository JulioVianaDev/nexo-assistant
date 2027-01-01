import type { ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import {
    ChevronRight,
    LogOut,
    MessageSquare,
    UserRound,
} from "lucide-react";
import { NexoMark } from "@/components/assist/nexo-brand";
import { useTranslation } from "@/contexts/TranslationsContext";
import { endSession } from "@/lib/end-session";
import { getInitials } from "@/lib/assist-format";
import type { IEmployeeEntity } from "@global-types/entities/employee.entity-type";

const NAV = [
    {
        to: "/atendimento",
        label: "assist.nav.chat",
        icon: MessageSquare,
    },
    { to: "/perfil", label: "assist.nav.profile", icon: UserRound },
] as const;
const NAV_ITEM =
    "flex h-9 items-center gap-2.5 rounded-lg px-2.5 text-[13.5px] font-medium text-nx-ink-2 hover:bg-nx-desk focus-visible:outline-2 focus-visible:outline-nx-brand";

/** Sidebar and top bar shared by the employee screens. */
export function EmployeeShell({
    employee,
    title,
    status,
    children,
}: {
    employee: IEmployeeEntity;
    title: string;
    status?: ReactNode;
    children: ReactNode;
}) {
    const { t } = useTranslation();

    return (
        <div className="nexo flex h-dvh overflow-hidden">
            <aside className="hidden w-[232px] shrink-0 flex-col border-r border-nx-rule px-3.5 pt-5 pb-3.5 md:flex">
                <div className="flex items-center gap-2.5 px-2 pb-[22px] text-[16px] font-bold tracking-[-0.2px]">
                    <NexoMark className="text-nx-brand" />
                    Nexo Assist
                </div>
                <nav className="flex flex-col gap-0.5">
                    {NAV.map(({ to, label, icon: Icon }) => (
                        <Link
                            key={to}
                            to={to}
                            className={NAV_ITEM}
                            activeProps={{
                                className:
                                    "!bg-nx-brand-soft !text-nx-brand-text !font-semibold",
                            }}
                        >
                            <Icon className="size-4" />
                            {t(label)}
                        </Link>
                    ))}
                </nav>
                <div className="mt-auto flex items-center gap-2.5 border-t border-nx-rule px-2 pt-3.5 pb-1">
                    <span className="flex size-[34px] shrink-0 items-center justify-center rounded-full bg-nx-brand-soft text-[12.5px] font-bold text-nx-brand-text">
                        {getInitials(employee.name)}
                    </span>
                    <span className="min-w-0">
                        <span className="block truncate text-[13.5px] font-semibold">
                            {employee.name}
                        </span>
                        <span className="block truncate text-[11.5px] text-nx-ink-3">
                            {employee.email}
                        </span>
                    </span>
                </div>
                <button
                    type="button"
                    onClick={endSession}
                    className={`${NAV_ITEM} cursor-pointer`}
                >
                    <LogOut className="size-4 text-nx-ink-3" />
                    {t("assist.nav.signOut")}
                </button>
            </aside>
            <main className="flex min-w-0 flex-1 flex-col">
                <header className="flex h-16 shrink-0 items-center gap-4 border-b border-nx-rule px-4 md:px-8">
                    <p className="hidden flex-1 items-center gap-2 text-[13.5px] md:flex">
                        <span className="text-nx-ink-3">
                            {t("assist.nav.root")}
                        </span>
                        <ChevronRight className="size-3.5 text-nx-ink-3" />
                        <span className="font-semibold">{title}</span>
                    </p>
                    <nav className="flex flex-1 items-center gap-1 md:hidden">
                        <NexoMark className="mr-2 text-nx-brand" />
                        {NAV.map(({ to, label, icon: Icon }) => (
                            <Link
                                key={to}
                                to={to}
                                aria-label={t(label)}
                                className={NAV_ITEM}
                                activeProps={{
                                    className: "!text-nx-brand-text",
                                }}
                            >
                                <Icon className="size-4" />
                            </Link>
                        ))}
                        <button
                            type="button"
                            aria-label={t("assist.nav.signOut")}
                            onClick={endSession}
                            className={NAV_ITEM}
                        >
                            <LogOut className="size-4" />
                        </button>
                    </nav>
                    {status}
                </header>
                {children}
            </main>
        </div>
    );
}
