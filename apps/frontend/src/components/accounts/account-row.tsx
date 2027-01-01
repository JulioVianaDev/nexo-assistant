import { useState } from "react";
import { KeyRound } from "lucide-react";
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
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useTranslation } from "@/contexts/TranslationsContext";
import { useSetAccountActiveMutation } from "@/hooks/query/account/account.query";
import { getInitials } from "@/lib/assist-format";
import { ResetPasswordDialog } from "./reset-password-dialog";
import type { IAccountEntity } from "@global-types/entities/account.entity-type";

export function AccountRow({
    account,
    isMe,
}: {
    account: IAccountEntity;
    isMe: boolean;
}) {
    const { t } = useTranslation();
    const setActive = useSetAccountActiveMutation();
    const [isResetting, setIsResetting] = useState(false);
    const details = [
        account.department,
        account.supportTeam ?? account.deviceOs,
    ].filter(Boolean);

    return (
        <li className="flex flex-wrap items-center gap-4 rounded-xl border bg-card p-4">
            <Avatar className="size-10">
                <AvatarFallback>{getInitials(account.name)}</AvatarFallback>
            </Avatar>
            <div className="min-w-0 flex-1 basis-60">
                <h2 className="flex flex-wrap items-center gap-2 font-semibold">
                    <span className="break-words">{account.name}</span>
                    <Badge variant="secondary">
                        {t(`accounts.kinds.${account.kind ?? account.role}`)}
                    </Badge>
                    {account.isActive ? null : (
                        <Badge variant="destructive">
                            {t("accounts.inactive")}
                        </Badge>
                    )}
                </h2>
                <p className="mt-1 text-sm break-all text-muted-foreground">
                    {account.email}
                </p>
                {details.length > 0 ? (
                    <p className="mt-1 text-xs text-muted-foreground">
                        {details.join(" · ")}
                    </p>
                ) : null}
            </div>
            {isMe ? null : (
                <Button
                    size="sm"
                    variant="outline"
                    onClick={() => setIsResetting(true)}
                >
                    <KeyRound />
                    {t("accounts.resetPassword")}
                </Button>
            )}
            {isResetting ? (
                <ResetPasswordDialog
                    account={account}
                    onClose={() => setIsResetting(false)}
                />
            ) : null}
            {isMe ? (
                <span className="text-sm text-muted-foreground">
                    {t("accounts.you")}
                </span>
            ) : account.isActive ? (
                <AlertDialog>
                    <AlertDialogTrigger asChild>
                        <Button
                            size="sm"
                            variant="outline"
                            disabled={setActive.isPending}
                        >
                            {t("accounts.deactivate")}
                        </Button>
                    </AlertDialogTrigger>
                    <AlertDialogContent>
                        <AlertDialogHeader>
                            <AlertDialogTitle>
                                {t("accounts.deactivateTitle", {
                                    name: account.name,
                                })}
                            </AlertDialogTitle>
                            <AlertDialogDescription>
                                {t(
                                    account.kind === "ANALYST"
                                        ? "accounts.deactivateAnalystText"
                                        : "accounts.deactivateText",
                                )}
                            </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                            <AlertDialogCancel>
                                {t("accounts.cancel")}
                            </AlertDialogCancel>
                            <AlertDialogAction
                                onClick={() =>
                                    setActive.mutate({
                                        id: account.id,
                                        isActive: false,
                                    })
                                }
                            >
                                {t("accounts.deactivate")}
                            </AlertDialogAction>
                        </AlertDialogFooter>
                    </AlertDialogContent>
                </AlertDialog>
            ) : (
                <Button
                    size="sm"
                    disabled={setActive.isPending}
                    onClick={() =>
                        setActive.mutate({ id: account.id, isActive: true })
                    }
                >
                    {t("accounts.activate")}
                </Button>
            )}
        </li>
    );
}
