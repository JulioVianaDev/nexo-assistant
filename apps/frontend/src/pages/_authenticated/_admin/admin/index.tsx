import { createFileRoute, redirect } from "@tanstack/react-router";

/** `/admin` opens the first page of the panel. */
export const Route = createFileRoute("/_authenticated/_admin/admin/")({
    beforeLoad: () => {
        throw redirect({ to: "/admin/agents", replace: true });
    },
});
