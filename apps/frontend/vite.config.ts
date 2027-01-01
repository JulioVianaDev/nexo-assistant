import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react-swc";
import { resolve } from "path";
import commonjs from "vite-plugin-commonjs";
import checker from "vite-plugin-checker";
import tailwindcss from "@tailwindcss/vite";
import { tanstackRouter } from "@tanstack/router-plugin/vite";

/** Monorepo root — Vite loads `.env*` here so `import.meta.env.VITE_*` matches root `.env`. */
const monorepoRoot = resolve(__dirname, "../../");

export default defineConfig(({ command, mode }) => {
    const { FRONTEND_PORT } = loadEnv(mode, monorepoRoot, "FRONTEND_");
    const isDevServer = command === "serve";

    return {
        plugins: [
            tanstackRouter({
                target: "react",
                autoCodeSplitting: true,
                routesDirectory: "./src/pages",
                generatedRouteTree: "./src/route-tree.gen.ts",
                routeFileIgnorePrefix: "-",
                spa: {
                    enabled: true,
                },
                routeToken: "layout",
            }),
            react(),
            // packages/types is built as CommonJS
            commonjs(),
            ...(isDevServer
                ? [
                      checker({
                          typescript: {
                              tsconfigPath: "tsconfig.app.json",
                              buildMode: false,
                          },
                          terminal: true,
                          overlay: {
                              initialIsOpen: "error",
                          },
                      }),
                  ]
                : []),
            tailwindcss(),
        ],
        envDir: monorepoRoot,
        server: { port: Number(FRONTEND_PORT) || 5173 },
        optimizeDeps: {
            include: [
                "react",
                "react-dom",
                "react/jsx-runtime",
            ],
        },
        build: {
            outDir: "build",
            sourcemap: false,
            chunkSizeWarningLimit: 1000,
        },
        resolve: {
            dedupe: ["react", "react-dom"],
            alias: {
                react: resolve(monorepoRoot, "node_modules/react"),
                "react-dom": resolve(monorepoRoot, "node_modules/react-dom"),
                "@": resolve(__dirname, "./src"),
                "@global-types": resolve(
                    __dirname,
                    "../../packages/types/dist",
                ),
            },
        },
    };
});
