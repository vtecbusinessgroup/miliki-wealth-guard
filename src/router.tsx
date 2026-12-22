import { QueryClient } from "@tanstack/react-query";
import { createRouter } from "@tanstack/react-router";
import { routeTree } from "./routeTree.gen";
import { setupOfflineCache } from "./lib/offlineCache";

export const getRouter = () => {
  // Keep loaded data in memory for 24h (default is 5 min) so a tab never goes blank offline
  const queryClient = new QueryClient({
    defaultOptions: { queries: { gcTime: 1000 * 60 * 60 * 24 } },
  });
  // Show the user's saved account data instantly, even with no internet
  setupOfflineCache(queryClient);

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
