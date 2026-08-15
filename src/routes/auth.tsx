import { createFileRoute } from "@tanstack/react-router";
import { MobileFrame } from "../components/MobileFrame";
import { lazy, Suspense } from "react";

// CRITICAL FIX: React.lazy dynamically imports AuthScreen ONLY on the client.
// This ensures the server NEVER imports this module, completely bypassing Wrangler's Supabase tree-shaking crash.
const LazyAuthScreen = lazy(() =>
  import("../components/AuthScreen").then((m) => ({ default: m.AuthScreen }))
);

export const Route = createFileRoute("/auth")({
  // Disable SSR. Auth handles redirects, cookies, and biometrics entirely on the client.
  ssr: false,
  component: () => (
    <MobileFrame>
      <Suspense fallback={<div style={{ textAlign: 'center', paddingTop: 40, fontFamily: 'Inter, sans-serif', color: '#6B5A2A' }}>Loading MILIKI...</div>}>
        <LazyAuthScreen />
      </Suspense>
    </MobileFrame>
  ),
});