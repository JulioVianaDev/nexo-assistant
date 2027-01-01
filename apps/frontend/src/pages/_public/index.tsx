import { createFileRoute, redirect } from "@tanstack/react-router";

/** The site opens on the login; `_public` already sends signed-in users home. */
export const Route = createFileRoute("/_public/")({
    beforeLoad: () => {
        throw redirect({ to: "/login", replace: true });
    },
});
