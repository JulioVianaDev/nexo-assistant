import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { ChevronDown, KeyRound, LogOut, Moon, Sun } from "lucide-react";
import { useTheme } from "next-themes";
import { ChangePasswordDialog } from "@/components/accounts/change-password-dialog";
import { NexoMark } from "@/components/assist/nexo-brand";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useTranslation } from "@/contexts/TranslationsContext";
import { getInitials } from "@/lib/assist-format";
import { endSession } from "@/lib/end-session";
import { getHomePath } from "@/lib/home-path";
import { useUserStore } from "@/zustand/user.store";

const ADMIN_LINKS = [
    { to: "/admin/agents", label: "navbar.agents" },
    { to: "/admin/usage", label: "navbar.usage" },
    { to: "/admin/users", label: "navbar.users" },
] as const;

/** Top bar of the administrator panel. */
export default function Navbar() {
    const { t } = useTranslation();
    const { userAuth, user } = useUserStore();
    const { resolvedTheme, setTheme } = useTheme();
    const [isChanging, setIsChanging] = useState(false);

    if (!userAuth) return null;

    const name = user?.name ?? userAuth.email;
    const isDark = resolvedTheme === "dark";

    return (
        <header className="sticky top-0 z-10 flex h-16 items-center justify-between border-b bg-background px-4 md:px-6">
            <div className="flex min-w-0 items-center gap-4 md:gap-8">
                <Link
                    to={getHomePath(userAuth.role)}
                    className="flex shrink-0 items-center gap-2"
                >
                    <NexoMark className="text-[#0285f7]" />
                    <span className="hidden text-lg font-semibold sm:inline">
                        Nexo Assist
                    </span>
                </Link>
                {userAuth.role === "ADMIN" ? (
                    <nav className="flex items-center gap-1">
                        {ADMIN_LINKS.map(({ to, label }) => (
                            <Link
                                key={to}
                                to={to}
                                className="rounded-md px-3 py-2 text-sm font-medium text-muted-foreground hover:text-foreground"
                                activeProps={{
                                    className: "bg-muted text-foreground",
                                }}
                            >
                                {t(label)}
                            </Link>
                        ))}
                    </nav>
                ) : null}
            </div>
            <DropdownMenu>
                <DropdownMenuTrigger asChild>
                    <Button
                        variant="ghost"
                        aria-label={name}
                        className="h-auto gap-3 p-2"
                    >
                        <Avatar className="size-8">
                            <AvatarFallback>{getInitials(name)}</AvatarFallback>
                        </Avatar>
                        <span className="hidden max-w-40 flex-col items-start md:flex">
                            <span className="w-full truncate text-left text-sm font-medium">
                                {name}
                            </span>
                            <span className="w-full truncate text-left text-xs text-muted-foreground">
                                {userAuth.email}
                            </span>
                        </span>
                        <ChevronDown />
                    </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-48">
                    <DropdownMenuItem
                        onSelect={() => setTheme(isDark ? "light" : "dark")}
                    >
                        {isDark ? <Sun /> : <Moon />}
                        {t(isDark ? "navbar.lightMode" : "navbar.darkMode")}
                    </DropdownMenuItem>
                    <DropdownMenuItem onSelect={() => setIsChanging(true)}>
                        <KeyRound />
                        {t("password.title")}
                    </DropdownMenuItem>
                    <DropdownMenuItem onSelect={endSession}>
                        <LogOut />
                        {t("navbar.logout")}
                    </DropdownMenuItem>
                </DropdownMenuContent>
            </DropdownMenu>
            {isChanging ? (
                <ChangePasswordDialog onClose={() => setIsChanging(false)} />
            ) : null}
        </header>
    );
}
