import { useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
    ArrowRight,
    Eye,
    EyeOff,
    LoaderCircle,
    LockKeyhole,
    Mail,
} from "lucide-react";
import { isAxiosError } from "axios";
import { toast } from "sonner";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import {
    Form,
    FormControl,
    FormField,
    FormItem,
    FormLabel,
    FormMessage,
} from "@/components/ui/form";
import { useTranslation } from "@/contexts/TranslationsContext";
import { useLoginMutation } from "@/hooks/query/auth/auth.query";
import { getAuthApiErrorMessage } from "@/utils/auth-api-error";
import { setKeepSignedIn } from "@/zustand/user.store";

const FIELD =
    "flex h-11 items-center gap-2.5 rounded-lg border border-nx-ink/12 bg-nx-paper px-3 nx-shadow-xs focus-within:border-nx-brand focus-within:ring-3 focus-within:ring-nx-brand/15";
const FIELD_INPUT =
    "h-full min-w-0 flex-1 bg-transparent text-[14.5px] outline-none placeholder:text-nx-ink-3";

export function LoginForm() {
    const { t } = useTranslation();
    const loginMutation = useLoginMutation();
    const [showPassword, setShowPassword] = useState(false);
    const [keepSignedIn, setKeep] = useState(true);

    const loginSchema = useMemo(
        () =>
            z.object({
                email: z
                    .string()
                    .trim()
                    .email(t("auth.login.validation.emailInvalid")),
                password: z
                    .string()
                    .min(1, t("assist.login.passwordRequired")),
            }),
        [t],
    );

    const form = useForm<z.infer<typeof loginSchema>>({
        resolver: zodResolver(loginSchema),
        defaultValues: { email: "", password: "" },
    });

    const onSubmit = (data: z.infer<typeof loginSchema>) => {
        setKeepSignedIn(keepSignedIn);
        loginMutation.mutate(data, {
            onError: (error: unknown) => {
                form.setError("password", {
                    message:
                        isAxiosError(error) &&
                        error.response?.status === 404
                            ? t("assist.login.unknownEmail")
                            : getAuthApiErrorMessage(
                                  error,
                                  t("auth.login.errorFallback"),
                              ),
                });
            },
        });
    };

    return (
        <Form {...form}>
            <form
                noValidate
                onSubmit={form.handleSubmit(onSubmit)}
                className="flex w-full max-w-[380px] flex-col gap-8"
            >
                <div className="flex flex-col gap-2.5">
                    <h1 className="nx-display text-[40px] font-normal leading-[1.1] tracking-[-0.8px]">
                        {t("assist.login.title")}
                    </h1>
                    <p className="text-[15.5px] leading-normal text-nx-ink-3">
                        {t("assist.login.subtitle")}
                    </p>
                </div>
                <div className="flex flex-col gap-5">
                    <FormField
                        control={form.control}
                        name="email"
                        render={({ field }) => (
                            <FormItem>
                                <FormLabel className="text-[13.5px] font-medium">
                                    {t("assist.login.email")}
                                </FormLabel>
                                <div className={FIELD}>
                                    <Mail className="size-4 text-nx-ink-3" />
                                    <FormControl>
                                        <input
                                            type="email"
                                            autoComplete="username"
                                            autoFocus
                                            placeholder="nome@nexo.com.br"
                                            className={FIELD_INPUT}
                                            {...field}
                                        />
                                    </FormControl>
                                </div>
                                <FormMessage />
                            </FormItem>
                        )}
                    />
                    <FormField
                        control={form.control}
                        name="password"
                        render={({ field }) => (
                            <FormItem>
                                <div className="flex items-center justify-between">
                                    <FormLabel className="text-[13.5px] font-medium">
                                        {t("assist.login.password")}
                                    </FormLabel>
                                    <button
                                        type="button"
                                        onClick={() =>
                                            toast.info(
                                                t(
                                                    "assist.login.forgotHelp",
                                                ),
                                            )
                                        }
                                        className="cursor-pointer text-[13.5px] font-medium text-nx-brand-text hover:underline"
                                    >
                                        {t("assist.login.forgot")}
                                    </button>
                                </div>
                                <div className={FIELD}>
                                    <LockKeyhole className="size-4 text-nx-ink-3" />
                                    <FormControl>
                                        <input
                                            type={
                                                showPassword
                                                    ? "text"
                                                    : "password"
                                            }
                                            autoComplete="current-password"
                                            className={FIELD_INPUT}
                                            {...field}
                                        />
                                    </FormControl>
                                    <button
                                        type="button"
                                        aria-label={t(
                                            showPassword
                                                ? "assist.login.hidePassword"
                                                : "assist.login.showPassword",
                                        )}
                                        onClick={() =>
                                            setShowPassword(
                                                (value) => !value,
                                            )
                                        }
                                        className="cursor-pointer text-nx-ink-3 hover:text-nx-ink"
                                    >
                                        {showPassword ? (
                                            <EyeOff className="size-4" />
                                        ) : (
                                            <Eye className="size-4" />
                                        )}
                                    </button>
                                </div>
                                <FormMessage />
                            </FormItem>
                        )}
                    />
                    <label className="flex cursor-pointer items-center gap-2.5 text-[13.5px] text-nx-ink-2">
                        <input
                            type="checkbox"
                            checked={keepSignedIn}
                            onChange={(event) =>
                                setKeep(event.target.checked)
                            }
                            className="size-[18px] accent-nx-cta"
                        />
                        {t("assist.login.keep")}
                    </label>
                </div>
                <Button
                    type="submit"
                    className="h-11 w-full text-[15.5px] tracking-normal shadow-xs hover:shadow-xs"
                    disabled={loginMutation.isPending}
                >
                    {loginMutation.isPending
                        ? t("auth.login.submitting")
                        : t("assist.login.submit")}
                    {loginMutation.isPending ? (
                        <LoaderCircle className="animate-spin" />
                    ) : (
                        <ArrowRight />
                    )}
                </Button>
            </form>
        </Form>
    );
}
