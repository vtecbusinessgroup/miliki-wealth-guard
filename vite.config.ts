// Standalone Vite config — replaces @lovable.dev/vite-tanstack-config.
// This manually wires the same plugins the wrapper used to provide:
//   - @tanstack/router-plugin (file-based routing + TanStack Start)
//   - @vitejs/plugin-react (React fast refresh)
//   - @tailwindcss/vite (Tailwind v4 plugin)
//   - vite-tsconfig-paths (so "@/..." imports resolve)
//   - nitro (server build, targeting Cloudflare Pages/Workers)
//
// ⚠️ TEST THIS ON A PREVIEW BRANCH FIRST.
// Do not merge to main until `bun run build` succeeds locally or on a
// preview deploy — Nitro's Cloudflare preset is the one piece most
// likely to need adjustment versus the original wrapped config.

import { defineConfig } from "vite";
import viteReact from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import tsConfigPaths from "vite-tsconfig-paths";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import { nitro } from "nitro/vite";

export default defineConfig({
  plugins: [
    tsConfigPaths({
      projects: ["./tsconfig.json"],
    }),
    tailwindcss(),
    tanstackStart({
      // Mirrors the original config's `tanstackStart: { server: { entry: "server" } }`
      target: "cloudflare-module",
    }),
    nitro({
      config: {
        preset: "cloudflare_module",
      },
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
    // Sandbox-friendly defaults; safe to keep for local dev too
    host: true,
    strictPort: false,
  },
});
