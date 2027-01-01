import {
    createFileRoute,
    Outlet,
    redirect,
} from "@tanstack/react-router";
import Navbar from "@/components/navbar";
import { useTranslation } from "@/contexts/TranslationsContext";
import {
    ensureUserByIdQueryConfig,
    useGetUserById,
} from "@/hooks/query/user/user.query";
import { useUserStore } from "@/zustand/user.store";

export const Route = createFileRoute("/_authenticated")({
    component: AuthenticatedLayout,
    beforeLoad: async ({ context, location }) => {
        const { userAuth, setUser } = useUserStore.getState();
        if (!userAuth) {
            throw redirect({
                to: "/login",
                search: {
                    redirect: `${location.pathname}${location.searchStr ?? ""}`,
                },
            });
        }
        const user = await context.queryClient.ensureQueryData(
            ensureUserByIdQueryConfig(userAuth.id),
        );
        if (user) setUser(user);
        return { user };
    },
});

function AuthenticatedLayout() {
    const { t } = useTranslation();
    const userAuth = useUserStore((state) => state.userAuth);
    useGetUserById(userAuth?.id);

    if (!userAuth) return null;

    return (
        <div className="flex min-h-dvh flex-col">
            <Navbar />
            <main className="flex-1">
                <Outlet />
            </main>
            <footer className="flex h-14 items-center justify-center border-t text-sm text-muted-foreground">
                {t("layout.footerCopyright")}
            </footer>
        </div>
    );
}
