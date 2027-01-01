import { useDeferredValue, useState } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { KeyRound, LogOut, MessageCircle } from "lucide-react";
import { useSocketStatus } from "@/api/useSocketStatus";
import { ChangePasswordDialog } from "@/components/accounts/change-password-dialog";
import { AssistEmpty } from "@/components/assist/assist-state";
import { ConsoleConversation } from "@/components/assist/console-conversation";
import { ConsoleList } from "@/components/assist/console-list";
import { ConsoleTickets } from "@/components/assist/console-tickets";
import { NexoMark } from "@/components/assist/nexo-brand";
import { useTranslation } from "@/contexts/TranslationsContext";
import { endSession } from "@/lib/end-session";
import {
    useAssistConsoleConversationsQuery,
    useAssistConsoleSync,
} from "@/hooks/query/assist-console/assist-console.query";
import { getInitials } from "@/lib/assist-format";
import type { AssistConsoleFilter } from "@global-types/params/assist-console.params";

const PAGE_SIZE = 30;
const XL_QUERY = "(min-width: 1280px)";

export const Route = createFileRoute("/_assist/console/")({
    /** The open conversation lives in the URL, so a reload keeps it. */
    validateSearch: (
        search: Record<string, unknown>,
    ): { conversa?: string } => ({
        conversa:
            typeof search.conversa === "string"
                ? search.conversa
                : undefined,
    }),
    component: ConsolePage,
});

function ConsolePage() {
    const { t } = useTranslation();
    const { employee } = Route.useRouteContext();
    const { conversa: selectedId } = Route.useSearch();
    const navigate = useNavigate();
    const [filter, setFilter] = useState<AssistConsoleFilter>("TODAS");
    const [search, setSearch] = useState("");
    const [isChangingPassword, setIsChangingPassword] = useState(false);
    const [pageSize, setPageSize] = useState(PAGE_SIZE);
    const [showTickets, setShowTickets] = useState(
        () => window.matchMedia(XL_QUERY).matches,
    );
    const deferredSearch = useDeferredValue(search.trim());
    const isConnected = useSocketStatus();
    useAssistConsoleSync();
    const { data, error, refetch } = useAssistConsoleConversationsQuery({
        page: 1,
        pageSize,
        filter,
        ...(deferredSearch ? { search: deferredSearch } : {}),
    });

    const select = (conversa?: string) =>
        void navigate({ to: "/console", search: { conversa } });
    const waiting = data?.counts.PARA_VOCE ?? 0;

    return (
        <div className="nexo relative flex h-dvh overflow-hidden">
            <nav className="hidden w-16 shrink-0 flex-col items-center gap-1.5 border-r border-nx-rule bg-nx-desk py-4 sm:flex">
                <NexoMark className="my-2 mb-4 text-nx-brand" />
                <span
                    title={t("assist.console.title")}
                    className="relative flex size-10 items-center justify-center rounded-xl bg-nx-paper nx-shadow-xs"
                >
                    <MessageCircle className="size-[19px]" />
                    {waiting > 0 ? (
                        <span className="absolute -top-1 -right-1.5 flex h-4 items-center rounded-full bg-nx-cta px-[5px] text-[10px] font-bold text-white ring-2 ring-nx-desk">
                            {waiting}
                        </span>
                    ) : null}
                </span>
                <span
                    title={employee.name}
                    className="mt-auto flex size-9 items-center justify-center rounded-full bg-nx-brand-soft text-[12.5px] font-bold text-nx-brand-text"
                >
                    {getInitials(employee.name)}
                </span>
                <button
                    type="button"
                    title={t("password.title")}
                    aria-label={t("password.title")}
                    onClick={() => setIsChangingPassword(true)}
                    className="flex size-9 cursor-pointer items-center justify-center rounded-lg text-nx-ink-3 hover:bg-nx-rule"
                >
                    <KeyRound className="size-4" />
                </button>
                <button
                    type="button"
                    title={t("assist.nav.signOut")}
                    aria-label={t("assist.nav.signOut")}
                    onClick={endSession}
                    className="flex size-9 cursor-pointer items-center justify-center rounded-lg text-nx-ink-3 hover:bg-nx-rule"
                >
                    <LogOut className="size-4" />
                </button>
            </nav>
            {isChangingPassword ? (
                <ChangePasswordDialog
                    className="nexo"
                    onClose={() => setIsChangingPassword(false)}
                />
            ) : null}
            <ConsoleList
                data={data}
                error={error}
                filter={filter}
                search={search}
                selectedId={selectedId}
                analystId={employee.userId}
                isConnected={isConnected}
                onFilter={setFilter}
                onSearch={setSearch}
                onSelect={select}
                onLoadMore={() => setPageSize((size) => size + PAGE_SIZE)}
                onRetry={() => void refetch()}
            />
            {selectedId ? (
                <>
                    <ConsoleConversation
                        id={selectedId}
                        analystId={employee.userId}
                        onBack={() => select()}
                        onToggleTickets={() =>
                            setShowTickets((value) => !value)
                        }
                    />
                    {showTickets ? (
                        <ConsoleTickets
                            key={selectedId}
                            conversationId={selectedId}
                            onClose={() => setShowTickets(false)}
                        />
                    ) : null}
                </>
            ) : (
                <div className="hidden flex-1 bg-nx-canvas lg:flex">
                    <AssistEmpty title={t("assist.console.pickOne")}>
                        <p className="text-[14.5px] text-nx-ink-3">
                            {t("assist.console.pickOneHint")}
                        </p>
                    </AssistEmpty>
                </div>
            )}
        </div>
    );
}
