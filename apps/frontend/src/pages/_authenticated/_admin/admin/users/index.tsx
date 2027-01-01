import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Plus } from "lucide-react";
import { AccountDialog } from "@/components/accounts/account-dialog";
import { AccountRow } from "@/components/accounts/account-row";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/ui/page-header";
import { useTranslation } from "@/contexts/TranslationsContext";
import { useAccountsQuery } from "@/hooks/query/account/account.query";
import { useUserStore } from "@/zustand/user.store";

export const Route = createFileRoute("/_authenticated/_admin/admin/users/")({
    component: UsersPage,
});

function UsersPage() {
    const { t } = useTranslation();
    const { data, error, refetch } = useAccountsQuery();
    const myId = useUserStore((state) => state.userAuth?.id);
    const [isCreating, setIsCreating] = useState(false);

    return (
        <div className="mx-auto w-full max-w-5xl p-4 md:p-8">
            <PageHeader
                title={t("accounts.title")}
                subtitle={t("accounts.subtitle")}
                actions={
                    <Button onClick={() => setIsCreating(true)}>
                        <Plus />
                        {t("accounts.new")}
                    </Button>
                }
            />
            {data ? (
                <ul className="flex flex-col gap-3">
                    {data.accounts.map((account) => (
                        <AccountRow
                            key={account.id}
                            account={account}
                            isMe={account.id === myId}
                        />
                    ))}
                </ul>
            ) : error ? (
                <div role="alert" className="flex flex-col items-start gap-3">
                    <p className="text-destructive">
                        {t("accounts.loadError")}
                    </p>
                    <Button variant="outline" onClick={() => void refetch()}>
                        {t("accounts.retry")}
                    </Button>
                </div>
            ) : (
                <p role="status" className="text-muted-foreground">
                    {t("accounts.loading")}
                </p>
            )}
            {isCreating ? (
                <AccountDialog onClose={() => setIsCreating(false)} />
            ) : null}
        </div>
    );
}
