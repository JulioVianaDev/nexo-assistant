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
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import { useTranslation } from "@/contexts/TranslationsContext";
import { useCreateAccountMutation } from "@/hooks/query/account/account.query";
import {
    ACCOUNT_LIMITS,
    type IPostAccountBodyRequest,
} from "@global-types/body-requests/account.body-request";
import {
    EMPLOYEE_KINDS,
    type EmployeeKind,
} from "@global-types/entities/employee.entity-type";

const NEW_ACCOUNT = {
    name: "",
    email: "",
    password: "",
    kind: "EMPLOYEE" as EmployeeKind,
    department: "",
    supportTeam: "Suporte N2",
    deviceOs: "",
};
type TextField = Exclude<keyof typeof NEW_ACCOUNT, "kind">;

/** Creates a person who can log in. Mount it only while open. */
export function AccountDialog({ onClose }: { onClose: () => void }) {
    const { t } = useTranslation();
    const id = useId();
    const [form, setForm] = useState(NEW_ACCOUNT);
    const create = useCreateAccountMutation();
    const isAnalyst = form.kind === "ANALYST";

    const submit = (event: FormEvent) => {
        event.preventDefault();
        const data: IPostAccountBodyRequest = {
            ...form,
            supportTeam: isAnalyst ? form.supportTeam : null,
            deviceOs: isAnalyst ? null : form.deviceOs || null,
        };
        create.mutate(data, { onSuccess: onClose });
    };

    const field = (
        name: TextField,
        props: React.ComponentProps<typeof Input> = {},
        help?: string,
    ) => (
        <div className="flex flex-col gap-2">
            <Label htmlFor={`${id}-${name}`}>{t(`accounts.${name}`)}</Label>
            <Input
                id={`${id}-${name}`}
                required
                maxLength={ACCOUNT_LIMITS.text.max}
                autoComplete="off"
                aria-describedby={help ? `${id}-${name}-help` : undefined}
                value={form[name]}
                onChange={(event) =>
                    setForm((current) => ({
                        ...current,
                        [name]: event.target.value,
                    }))
                }
                {...props}
            />
            {help ? (
                <p
                    id={`${id}-${name}-help`}
                    className="text-xs text-muted-foreground"
                >
                    {help}
                </p>
            ) : null}
        </div>
    );

    return (
        <Dialog open onOpenChange={(open) => !open && onClose()}>
            <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-2xl">
                <DialogHeader>
                    <DialogTitle>{t("accounts.newTitle")}</DialogTitle>
                    <DialogDescription>
                        {t("accounts.newText")}
                    </DialogDescription>
                </DialogHeader>
                <form onSubmit={submit} className="flex flex-col gap-5">
                    <div className="grid items-start gap-5 sm:grid-cols-2">
                        {field("name")}
                        {field("email", {
                            type: "email",
                            maxLength: ACCOUNT_LIMITS.email.max,
                        })}
                        {field(
                            "password",
                            {
                                type: "password",
                                autoComplete: "new-password",
                                minLength: ACCOUNT_LIMITS.password.min,
                                maxLength: ACCOUNT_LIMITS.password.max,
                            },
                            t("accounts.passwordHelp", {
                                min: String(ACCOUNT_LIMITS.password.min),
                            }),
                        )}
                        {field("department")}
                        <div className="flex flex-col gap-2">
                            <Label htmlFor={`${id}-kind`}>
                                {t("accounts.kind")}
                            </Label>
                            <Select
                                value={form.kind}
                                onValueChange={(value) =>
                                    setForm((current) => ({
                                        ...current,
                                        kind: value as EmployeeKind,
                                    }))
                                }
                            >
                                <SelectTrigger
                                    id={`${id}-kind`}
                                    className="w-full"
                                    aria-describedby={`${id}-kind-help`}
                                >
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    {EMPLOYEE_KINDS.map((kind) => (
                                        <SelectItem key={kind} value={kind}>
                                            {t(`accounts.kinds.${kind}`)}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                            <p
                                id={`${id}-kind-help`}
                                className="text-xs text-muted-foreground"
                            >
                                {t(`accounts.kindHelp.${form.kind}`)}
                            </p>
                        </div>
                        {isAnalyst
                            ? field("supportTeam")
                            : field(
                                  "deviceOs",
                                  {
                                      required: false,
                                      placeholder: "Windows 11",
                                  },
                                  t("accounts.deviceOsHelp"),
                              )}
                    </div>
                    <DialogFooter>
                        <Button
                            type="button"
                            variant="outline"
                            onClick={onClose}
                        >
                            {t("accounts.cancel")}
                        </Button>
                        <Button type="submit" disabled={create.isPending}>
                            {create.isPending
                                ? t("accounts.creating")
                                : t("accounts.create")}
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}
