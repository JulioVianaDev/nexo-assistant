import { useId, useState, type FormEvent, type ReactNode } from "react";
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
import { Textarea } from "@/components/ui/textarea";
import { useTranslation } from "@/contexts/TranslationsContext";
import {
    useAssistProviderModelsQuery,
    useSaveAssistAgentMutation,
} from "@/hooks/query/assist-settings/assist-settings.query";
import type { IPutAssistAgentBodyRequest } from "@global-types/body-requests/assist-settings.body-request";
import {
    ASSIST_AGENT_LIMITS,
    ASSIST_EFFORTS,
    ASSIST_PROVIDERS,
    type AssistEffort,
    type AssistProvider,
    type IAssistAgentEntity,
    type IAssistProviderStatus,
} from "@global-types/entities/assist-settings.entity-type";
import { PROVIDER_LABELS } from "./provider-labels";

const NEW_AGENT: IPutAssistAgentBodyRequest = {
    name: "",
    provider: "OPENAI",
    model: "",
    effort: "LOW",
    timeoutSeconds: 45,
    minConfidence: 50,
    sessionMessageLimit: 30,
    extraInstructions: "",
};
const NUMBER_FIELDS = [
    { field: "timeoutSeconds", label: "assistSettings.timeout" },
    { field: "minConfidence", label: "assistSettings.minConfidence" },
    {
        field: "sessionMessageLimit",
        label: "assistSettings.messageLimit",
    },
] as const;

/** Creates or edits an agent. Mount it only while open. */
export function AgentDialog({
    agent,
    providers,
    onClose,
}: {
    agent: IAssistAgentEntity | null;
    providers: IAssistProviderStatus[];
    onClose: () => void;
}) {
    const { t } = useTranslation();
    const id = useId();
    const [form, setForm] = useState<IPutAssistAgentBodyRequest>(() =>
        agent ? toForm(agent) : NEW_AGENT,
    );
    const save = useSaveAssistAgentMutation();
    const hasKey = providers.some(
        ({ provider, keySource }) =>
            provider === form.provider && keySource !== null,
    );
    const models = useAssistProviderModelsQuery(form.provider, hasKey);

    const change = (values: Partial<IPutAssistAgentBodyRequest>) =>
        setForm((current) => ({ ...current, ...values }));
    const submit = (event: FormEvent) => {
        event.preventDefault();
        save.mutate({ id: agent?.id, data: form }, { onSuccess: onClose });
    };

    return (
        <Dialog open onOpenChange={(open) => !open && onClose()}>
            <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-2xl">
                <DialogHeader>
                    <DialogTitle>
                        {agent
                            ? t("assistSettings.editTitle")
                            : t("assistSettings.newTitle")}
                    </DialogTitle>
                    <DialogDescription>
                        {t("assistSettings.subtitle")}
                    </DialogDescription>
                </DialogHeader>
                <form onSubmit={submit} className="flex flex-col gap-5">
                    <div className="grid gap-5 sm:grid-cols-2">
                        <Field
                            id={`${id}-name`}
                            label={t("assistSettings.name")}
                        >
                            <Input
                                id={`${id}-name`}
                                required
                                maxLength={80}
                                value={form.name}
                                onChange={(event) =>
                                    change({ name: event.target.value })
                                }
                            />
                        </Field>
                        <Field
                            id={`${id}-provider`}
                            label={t("assistSettings.provider")}
                        >
                            <Select
                                value={form.provider}
                                // A model belongs to one provider.
                                onValueChange={(value) =>
                                    change({
                                        provider: value as AssistProvider,
                                        model: "",
                                    })
                                }
                            >
                                <SelectTrigger
                                    id={`${id}-provider`}
                                    className="w-full"
                                >
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    {ASSIST_PROVIDERS.map((provider) => (
                                        <SelectItem
                                            key={provider}
                                            value={provider}
                                        >
                                            {PROVIDER_LABELS[provider]}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </Field>
                        <Field
                            id={`${id}-model`}
                            label={t("assistSettings.model")}
                            help={
                                !hasKey
                                    ? t("assistSettings.modelHelpNoKey")
                                    : models.isLoading
                                      ? t("assistSettings.modelLoading")
                                      : t("assistSettings.modelHelp")
                            }
                        >
                            <Input
                                id={`${id}-model`}
                                required
                                maxLength={120}
                                pattern="[\w.:\/\-]+"
                                list={`${id}-models`}
                                autoComplete="off"
                                aria-describedby={`${id}-model-help`}
                                value={form.model}
                                onChange={(event) =>
                                    change({
                                        model: event.target.value.trim(),
                                    })
                                }
                            />
                            <datalist id={`${id}-models`}>
                                {models.data?.models.map((model) => (
                                    <option key={model} value={model} />
                                ))}
                            </datalist>
                        </Field>
                        <Field
                            id={`${id}-effort`}
                            label={t("assistSettings.effort")}
                            help={t("assistSettings.effortHelp")}
                        >
                            <Select
                                value={form.effort}
                                onValueChange={(value) =>
                                    change({ effort: value as AssistEffort })
                                }
                            >
                                <SelectTrigger
                                    id={`${id}-effort`}
                                    className="w-full"
                                    aria-describedby={`${id}-effort-help`}
                                >
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    {ASSIST_EFFORTS.map((effort) => (
                                        <SelectItem
                                            key={effort}
                                            value={effort}
                                        >
                                            {t(
                                                `assistSettings.efforts.${effort}`,
                                            )}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </Field>
                    </div>
                    <div className="grid gap-5 sm:grid-cols-3">
                        {NUMBER_FIELDS.map(({ field, label }) => (
                            <Field
                                key={field}
                                id={`${id}-${field}`}
                                label={t(label)}
                                help={
                                    field === "minConfidence"
                                        ? t(
                                              "assistSettings.minConfidenceHelp",
                                          )
                                        : undefined
                                }
                            >
                                <Input
                                    id={`${id}-${field}`}
                                    type="number"
                                    required
                                    step={1}
                                    min={ASSIST_AGENT_LIMITS[field].min}
                                    max={ASSIST_AGENT_LIMITS[field].max}
                                    // NaN while the field is empty.
                                    value={
                                        Number.isNaN(form[field])
                                            ? ""
                                            : form[field]
                                    }
                                    onChange={(event) =>
                                        change({
                                            [field]:
                                                event.target.valueAsNumber,
                                        })
                                    }
                                />
                            </Field>
                        ))}
                    </div>
                    <Field
                        id={`${id}-instructions`}
                        label={t("assistSettings.instructions")}
                        help={t("assistSettings.instructionsHelp")}
                    >
                        <Textarea
                            id={`${id}-instructions`}
                            rows={4}
                            maxLength={
                                ASSIST_AGENT_LIMITS.extraInstructions.max
                            }
                            aria-describedby={`${id}-instructions-help`}
                            value={form.extraInstructions}
                            onChange={(event) =>
                                change({
                                    extraInstructions: event.target.value,
                                })
                            }
                        />
                    </Field>
                    <DialogFooter>
                        <Button
                            type="button"
                            variant="outline"
                            onClick={onClose}
                        >
                            {t("assistSettings.cancel")}
                        </Button>
                        <Button type="submit" disabled={save.isPending}>
                            {save.isPending
                                ? t("assistSettings.saving")
                                : t("assistSettings.save")}
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}

function Field({
    id,
    label,
    help,
    children,
}: {
    id: string;
    label: string;
    help?: string;
    children: ReactNode;
}) {
    return (
        <div className="flex flex-col gap-2">
            <Label htmlFor={id}>{label}</Label>
            {children}
            {help ? (
                <p
                    id={`${id}-help`}
                    className="text-xs text-muted-foreground"
                >
                    {help}
                </p>
            ) : null}
        </div>
    );
}

function toForm(agent: IAssistAgentEntity): IPutAssistAgentBodyRequest {
    return {
        name: agent.name,
        provider: agent.provider,
        model: agent.model,
        effort: agent.effort,
        timeoutSeconds: agent.timeoutSeconds,
        minConfidence: agent.minConfidence,
        sessionMessageLimit: agent.sessionMessageLimit,
        extraInstructions: agent.extraInstructions,
    };
}
