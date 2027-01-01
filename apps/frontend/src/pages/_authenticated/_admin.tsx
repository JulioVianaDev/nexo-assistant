import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";

/**
 * Administrators only: every page under this folder is protected here. The
 * role comes from the API (see `_authenticated`), not from the localStorage.
 */
export const Route = createFileRoute("/_authenticated/_admin")({
    component: Outlet,
    beforeLoad: ({ context }) => {
        if (context.user?.role !== "ADMIN") {
            throw redirect({ to: "/sem-acesso", replace: true });
        }
    },
});
