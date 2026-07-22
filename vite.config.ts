import { defineConfig } from "vite";
import viteReact from "@vitejs/plugin-react"; // Fixed typo (was viteRfrom)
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
  // 👇 CRITICAL FIX: Added this block to prevent Cloudflare from stripping these dependencies
  ssr: {
    noExternal: [
      '@supabase/supabase-js',
      '@tanstack/react-query',
      '@tanstack/react-router',
      '@tanstack/history',
      'lucide-react'
    ],
  },
});