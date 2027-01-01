import { useId, useState, type FormEvent } from "react";
import { KeyRound, PlugZap, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useTranslation } from "@/contexts/TranslationsContext";
import {
    useDeleteAssistProviderKeyMutation,
    useSaveAssistProviderKeyMutation,
    useTestAssistProviderMutation,
} from "@/hooks/query/assist-settings/assist-settings.query";
import type { IAssistProviderStatus } from "@global-types/entities/assist-settings.entity-type";
import { PROVIDER_LABELS } from "./provider-labels";

/** Key of one provider. The saved key is never sent back to the browser. */
export function ProviderCard({ status }: { status: IAssistProviderStatus }) {
    const { t } = useTranslation();
    const { provider, keySource, keyHint } = status;
    const inputId = useId();
    const [apiKey, setApiKey] = useState("");
    const saveKey = useSaveAssistProviderKeyMutation();
    const deleteKey = useDeleteAssistProviderKeyMutation();
    const testKey = useTestAssistProviderMutation();

    const submit = (event: FormEvent) => {
        event.preventDefault();
        saveKey.mutate(
            { provider, apiKey: apiKey.trim() },
            { onSuccess: () => setApiKey("") },
        );
    };
    const statusText =
        keySource === "PANEL"
            ? t("assistSettings.keyPanel", { hint: keyHint ?? "" })
            : keySource === "ENV"
              ? t("assistSettings.keyEnv")
              : t("assistSettings.keyNone");

    return (
        <section
            aria-label={PROVIDER_LABELS[provider]}
            className="flex flex-col gap-4 rounded-xl border bg-card p-5"
        >
            <div>
                <h3 className="font-semibold">{PROVIDER_LABELS[provider]}</h3>
                <p className="mt-1 flex items-center gap-1.5 text-sm text-muted-foreground">
                    <KeyRound className="size-3.5" />
                    {statusText}
                </p>
            </div>
            <form onSubmit={submit} className="flex flex-col gap-2">
                <Label htmlFor={inputId}>{t("assistSettings.keyLabel")}</Label>
                <div className="flex gap-2">
                    <Input
                        id={inputId}
                        type="password"
                        autoComplete="new-password"
                        minLength={20}
                        maxLength={400}
                        required
                        value={apiKey}
                        placeholder={t("assistSettings.keyPlaceholder")}
                        aria-describedby={`${inputId}-help`}
                        onChange={(event) => setApiKey(event.target.value)}
                    />
                    <Button
                        type="submit"
                        disabled={!apiKey.trim() || saveKey.isPending}
                    >
                        {t("assistSettings.saveKey")}
                    </Button>
                </div>
                <p
                    id={`${inputId}-help`}
                    className="text-xs text-muted-foreground"
                >
                    {t("assistSettings.keyHelp")}
                </p>
            </form>
            {keySource ? (
                <div className="flex flex-wrap gap-2">
                    <Button
                        size="sm"
                        variant="outline"
                        disabled={testKey.isPending}
                        onClick={() => testKey.mutate(provider)}
                    >
                        <PlugZap />
                        {testKey.isPending
                            ? t("assistSettings.testing")
                            : t("assistSettings.testKey")}
                    </Button>
                    {keySource === "PANEL" ? (
                        <Button
                            size="sm"
                            variant="ghost"
                            disabled={deleteKey.isPending}
                            onClick={() => deleteKey.mutate(provider)}
                        >
                            <Trash2 />
                            {t("assistSettings.removeKey")}
                        </Button>
                    ) : null}
                </div>
            ) : null}
        </section>
    );
}
