// Standalone Vite config — replaces @lovable.dev/vite-tanstack-config.
// This manually wires the plugins for your stack:
//   - @tanstack/router-plugin (file-based routing + TanStack Start)
//   - @vitejs/plugin-react (React fast refresh)
//   - @tailwindcss/vite (Tailwind v4 plugin)
//   - vite-tsconfig-paths (so "@/..." imports resolve)

import { defineConfig } from "vite";
import viteReact from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import tsConfigPaths from "vite-tsconfig-paths";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";

export default defineConfig({
  plugins: [
    tsConfigPaths({
      projects: ["./tsconfig.json"],
    }),
    tailwindcss(),
    tanstackStart({
      target: "cloudflare-module",
    }),
    viteReact(),
  ],
  resolve: {
    alias: {
      "@": "/src",
    },
    dedupe: ["react", "react-dom", "@tanstack/react-router", "@tanstack/react-query"],
  },
  server: {
    host: true,
    strictPort: false,
  },
});
