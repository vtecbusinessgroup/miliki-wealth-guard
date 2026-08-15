import { createFileRoute, lazyRouteComponent } from "@tanstack/react-router";
import { MobileFrame } from "../components/MobileFrame";

// CRITICAL FIX: Lazy load AuthScreen to prevent server-side evaluation
// of @supabase/supabase-js, which gets tree-shaken by Wrangler.
const LazyAuthScreen = lazyRouteComponent(
  () => import("../components/AuthScreen"),
  "AuthScreen"
);

export const Route = createFileRoute("/auth")({
  // Disable SSR entirely. Auth handles redirects, cookies, and biometrics 
  // entirely on the client side.
  ssr: false,
  component: () => (
    <MobileFrame>
      <LazyAuthScreen />
    </MobileFrame>
  ),
});