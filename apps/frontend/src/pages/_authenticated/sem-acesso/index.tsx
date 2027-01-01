import { createFileRoute, Link } from "@tanstack/react-router";
import { ShieldX } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useTranslation } from "@/contexts/TranslationsContext";
import { getHomePath } from "@/lib/home-path";
import { useUserStore } from "@/zustand/user.store";

/** Where the `_admin` guard sends whoever is not an administrator. */
export const Route = createFileRoute("/_authenticated/sem-acesso/")({
    component: NoAccessPage,
});

function NoAccessPage() {
    const { t } = useTranslation();
    const role = useUserStore((state) => state.userAuth?.role);

    return (
        <div className="mx-auto flex max-w-md flex-col items-center gap-4 px-4 py-24 text-center">
            <ShieldX
                aria-hidden
                className="size-12 text-muted-foreground"
            />
            <h1 className="text-2xl font-bold">{t("noAccess.title")}</h1>
            <p className="text-muted-foreground">{t("noAccess.text")}</p>
            <Button asChild className="mt-2">
                <Link to={getHomePath(role)}>{t("noAccess.back")}</Link>
            </Button>
        </div>
    );
}
