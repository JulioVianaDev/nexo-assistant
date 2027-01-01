import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";
import { getHomePath } from "@/lib/home-path";
import { useUserStore } from "@/zustand/user.store";

export const Route = createFileRoute("/_public")({
    component: PublicLayout,
    beforeLoad: ({ location }) => {
        const { userAuth } = useUserStore.getState();
        
        const redirectPaths = ["/", "/login"];
        if (userAuth && redirectPaths.some((path) => location.pathname === path)) {
            throw redirect({
                to: getHomePath(userAuth.role),
            });
        }
    },
});

function PublicLayout() {
    return <Outlet />;
}
