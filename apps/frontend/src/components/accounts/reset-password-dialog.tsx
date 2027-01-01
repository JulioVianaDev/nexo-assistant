import { useId, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useTranslation } from "@/contexts/TranslationsContext";
import { useResetAccountPasswordMutation } from "@/hooks/query/account/account.query";
import { ACCOUNT_LIMITS } from "@global-types/body-requests/account.body-request";
import type { IAccountEntity } from "@global-types/entities/account.entity-type";

const { min, max } = ACCOUNT_LIMITS.password;

/** The administrator gives someone a new password. Mount only while open. */
export function ResetPasswordDialog({
    account,
    onClose,
}: {
    account: IAccountEntity;
    onClose: () => void;
}) {
    const { t } = useTranslation();
    const id = useId();
    const [password, setPassword] = useState("");
    const reset = useResetAccountPasswordMutation();

    const submit = (event: FormEvent) => {
        event.preventDefault();
        reset.mutate({ id: account.id, password }, { onSuccess: onClose });
    };

    return (
        <Dialog open onOpenChange={(open) => !open && onClose()}>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>
                        {t("accounts.resetTitle", { name: account.name })}
                    </DialogTitle>
                    <DialogDescription>
                        {t("accounts.resetText")}
                    </DialogDescription>
                </DialogHeader>
                <form onSubmit={submit} className="flex flex-col gap-5">
                    <div className="flex flex-col gap-2">
                        <Label htmlFor={id}>{t("password.next")}</Label>
                        {/* Visible: the administrator has to pass it on. */}
                        <Input
                            id={id}
                            type="text"
                            required
                            autoComplete="off"
                            spellCheck={false}
                            minLength={min}
                            maxLength={max}
                            aria-describedby={`${id}-help`}
                            value={password}
                            onChange={(event) =>
                                setPassword(event.target.value)
                            }
                        />
                        <p
                            id={`${id}-help`}
                            className="text-xs text-muted-foreground"
                        >
                            {t("accounts.passwordHelp", { min: String(min) })}
                        </p>
                    </div>
                    <DialogFooter>
                        <Button
                            type="button"
                            variant="outline"
                            onClick={onClose}
                        >
                            {t("accounts.cancel")}
                        </Button>
                        <Button type="submit" disabled={reset.isPending}>
                            {t("accounts.resetPassword")}
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}
