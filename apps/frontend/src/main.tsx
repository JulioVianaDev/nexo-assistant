import { StrictMode } from "react";
import ReactDOM from "react-dom/client";
import { RouterProvider, createRouter } from "@tanstack/react-router";
import { routeTree } from "./route-tree.gen";
import { QueryClientProvider } from "@tanstack/react-query";
import { ThemeProvider } from "next-themes";
import { Toaster } from "@/components/ui/sonner";
import { queryClient } from "@/lib/query-client";
import "./index.css";
import { TranslationProvider } from "./contexts/TranslationsContext";
import { SocketInitializer } from "./components/SocketInitializer";


const router = createRouter({
    routeTree,
    context: {
        queryClient,
    },
});

declare module "@tanstack/react-router" {
    interface Register {
        router: typeof router;
    }
}

const rootElement = document.getElementById("root")!;

if (!rootElement.innerHTML) {
    const root = ReactDOM.createRoot(rootElement);
    root.render(
        <StrictMode>
            <ThemeProvider
                defaultTheme="dark"
                attribute="class"
                storageKey="vite-ui-theme" enableSystem
            >
                <TranslationProvider>
                    <QueryClientProvider client={queryClient}>
                        <SocketInitializer />
                        <RouterProvider router={router} />
                        <Toaster />
                    </QueryClientProvider>
                </TranslationProvider>
            </ThemeProvider>
        </StrictMode>,
    );
}
