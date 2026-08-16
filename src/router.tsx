import { QueryClient } from "@tanstack/react-query";
import { createRouter } from "@tanstack/react-router";
import { routeTree } from "./routeTree.gen";

export const getRouter = () => {
  const queryClient = new QueryClient();

  const router = createRouter({
    routeTree,
    context: { queryClient },
    scrollRestoration: true,
    defaultPreloadStaleTime: 0,
    // Disable SSR for all routes by default.
    // Protected routes (home, profile, goals, etc.) need the Supabase session
    // which only exists in the browser's localStorage — never on the server.
    // Without this, TanStack Start tries to SSR every page and crashes because
    // auth.getUser() returns null, causing useRequireAuth to throw or redirect.
    defaultSsr: false,
  });

  return router;
};
