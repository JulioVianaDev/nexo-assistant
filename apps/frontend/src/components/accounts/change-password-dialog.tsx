import { useId, useState, type FormEvent } from "react";
import { toast } from "sonner";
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
import { useChangePasswordMutation } from "@/hooks/query/auth/auth.query";
import { extractAxiosErrorMessage } from "@/lib/extract-axios-error-message";
import { ACCOUNT_LIMITS } from "@global-types/body-requests/account.body-request";

const { min, max } = ACCOUNT_LIMITS.password;
const FIELDS = [
    { name: "current", autoComplete: "current-password", minLength: 1 },
    { name: "next", autoComplete: "new-password", minLength: min },
    { name: "confirm", autoComplete: "new-password", minLength: min },
] as const;

/**
 * Own password, for every role. Mount it only while open. `className="nexo"`
 * keeps the look of the service desk screens.
 */
export function ChangePasswordDialog({
    className = "",
    onClose,
}: {
    className?: string;
    onClose: () => void;
}) {
    const { t } = useTranslation();
    const id = useId();
    const [form, setForm] = useState({ current: "", next: "", confirm: "" });
    const [error, setError] = useState("");
    const change = useChangePasswordMutation();

    const submit = (event: FormEvent) => {
        event.preventDefault();
        if (form.next !== form.confirm) {
            setError(t("password.mismatch"));
            return;
        }
        setError("");
        change.mutate(
            { currentPassword: form.current, newPassword: form.next },
            {
                onSuccess: () => {
                    toast.success(t("password.changed"));
                    onClose();
                },
                onError: (reason) =>
                    setError(
                        extractAxiosErrorMessage(
                            reason,
                            t("assist.errors.tryAgain"),
                        ),
                    ),
            },
        );
    };

    return (
        <Dialog open onOpenChange={(open) => !open && onClose()}>
            <DialogContent className={className}>
                <DialogHeader>
                    <DialogTitle>{t("password.title")}</DialogTitle>
                    <DialogDescription>
                        {t("password.text", { min: String(min) })}
                    </DialogDescription>
                </DialogHeader>
                <form onSubmit={submit} className="flex flex-col gap-5">
                    {FIELDS.map(({ name, ...props }) => (
                        <div key={name} className="flex flex-col gap-2">
                            <Label htmlFor={`${id}-${name}`}>
                                {t(`password.${name}`)}
                            </Label>
                            <Input
                                id={`${id}-${name}`}
                                type="password"
                                required
                                maxLength={max}
                                value={form[name]}
                                onChange={(event) =>
                                    setForm((current) => ({
                                        ...current,
                                        [name]: event.target.value,
                                    }))
                                }
                                {...props}
                            />
                        </div>
                    ))}
                    {error ? (
                        <p role="alert" className="text-sm text-destructive">
                            {error}
                        </p>
                    ) : null}
                    <DialogFooter>
                        <Button
                            type="button"
                            variant="outline"
                            onClick={onClose}
                        >
                            {t("password.cancel")}
                        </Button>
                        <Button type="submit" disabled={change.isPending}>
                            {change.isPending
                                ? t("password.saving")
                                : t("password.save")}
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}
