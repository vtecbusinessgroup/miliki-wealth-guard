import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  Outlet,
  Link,
  createRootRouteWithContext,
  useRouter,
  HeadContent,
  Scripts,
} from "@tanstack/react-router";
import { useEffect, type ReactNode } from "react";

import { Toaster } from "sonner";

import appCss from "../styles.css?url";
import { ThemeProvider } from "@/hooks/useTheme";
import { SupportChatButton } from "@/components/SupportChat/SupportChatButton";

// ─── Global error capture ────────────────────────────────────────
// Writes unhandled errors to localStorage so you can inspect them
// even on mobile without DevTools. Check:
//   JSON.parse(localStorage.getItem('miliki_last_error'))
function useGlobalErrorCapture() {
  useEffect(() => {
    const onError = (e: ErrorEvent) => {
      console.error("[MILIKI] Global error:", e.error ?? e.message);
      try {
        localStorage.setItem(
          "miliki_last_error",
          JSON.stringify({
            type: "error",
            message: e.error?.message ?? e.message,
            stack: e.error?.stack ?? null,
            at: new Date().toISOString(),
          })
        );
      } catch {}
    };
    const onUnhandled = (e: PromiseRejectionEvent) => {
      console.error("[MILIKI] Unhandled rejection:", e.reason);
      try {
        localStorage.setItem(
          "miliki_last_error",
          JSON.stringify({
            type: "unhandledrejection",
            message: String(e.reason?.message ?? e.reason),
            stack: e.reason?.stack ?? null,
            at: new Date().toISOString(),
          })
        );
      } catch {}
    };
    window.addEventListener("error", onError);
    window.addEventListener("unhandledrejection", onUnhandled);
    return () => {
      window.removeEventListener("error", onError);
      window.removeEventListener("unhandledrejection", onUnhandled);
    };
  }, []);
}

// ─── 404 ─────────────────────────────────────────────────────────
function NotFoundComponent() {
  return (
    <div
      style={{
        display: "flex",
        minHeight: "100vh",
        alignItems: "center",
        justifyContent: "center",
        background: "#F5EDD7",
        padding: "0 16px",
      }}
    >
      <div style={{ maxWidth: 400, textAlign: "center" }}>
        <h1 style={{ fontSize: 72, fontWeight: 700, color: "#1A1400", fontFamily: "Inter, sans-serif" }}>404</h1>
        <h2 style={{ marginTop: 16, fontSize: 20, fontWeight: 600, color: "#1A1400", fontFamily: "Inter, sans-serif" }}>
          Page not found
        </h2>
        <p style={{ marginTop: 8, fontSize: 14, color: "#6B5A2A", fontFamily: "Inter, sans-serif" }}>
          The page you're looking for doesn't exist or has been moved.
        </p>
        <div style={{ marginTop: 24 }}>
          <Link
            to="/"
            style={{
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "center",
              borderRadius: 8,
              background: "linear-gradient(135deg, #D4AF37, #A8860C)",
              padding: "10px 20px",
              fontSize: 14,
              fontWeight: 600,
              color: "#0A0A0A",
              textDecoration: "none",
              fontFamily: "Inter, sans-serif",
            }}
          >
            Go home
          </Link>
        </div>
      </div>
    </div>
  );
}

// ─── Root Error Boundary ─────────────────────────────────────────
// IMPORTANT: This renders OUTSIDE ThemeProvider and QueryClientProvider,
// so it must not use any Tailwind CSS variable classes (bg-background etc.)
// — those are undefined at this level. Use inline styles only.
function ErrorComponent({ error, reset }: { error: Error; reset: () => void }) {
  const router = useRouter();

  useEffect(() => {
    console.error("[MILIKI] Root error boundary caught:", error);
    // Also write to localStorage for mobile debugging
    try {
      localStorage.setItem(
        "miliki_last_error",
        JSON.stringify({
          type: "root_boundary",
          message: error?.message ?? "Unknown error",
          stack: error?.stack ?? null,
          at: new Date().toISOString(),
        })
      );
    } catch {}
  }, [error]);

  // Try to read any previously captured error for extra context
  let storedError: string | null = null;
  try {
    const raw = localStorage.getItem("miliki_last_error");
    if (raw) {
      const parsed = JSON.parse(raw);
      storedError = parsed.message ?? null;
    }
  } catch {}

  const displayMessage = error?.message || storedError;
  const isDev = typeof process !== "undefined" && process.env?.NODE_ENV !== "production";

  return (
    <div
      style={{
        display: "flex",
        minHeight: "100vh",
        alignItems: "center",
        justifyContent: "center",
        background: "#F5EDD7",
        padding: "0 24px",
        flexDirection: "column",
        gap: 0,
      }}
    >
      <div
        style={{
          width: "100%",
          maxWidth: 360,
          textAlign: "center",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          gap: 12,
        }}
      >
        {/* MILIKI wordmark */}
        <div
          style={{
            fontFamily: "Inter, sans-serif",
            fontSize: 11,
            fontWeight: 900,
            letterSpacing: 4,
            color: "#D4AF37",
            marginBottom: 8,
          }}
        >
          MILIKI
        </div>

        <h1
          style={{
            fontFamily: "Inter, sans-serif",
            fontSize: 20,
            fontWeight: 700,
            color: "#1A1400",
            lineHeight: 1.3,
            margin: 0,
          }}
        >
          Something went wrong
        </h1>

        <p
          style={{
            fontFamily: "Inter, sans-serif",
            fontSize: 14,
            color: "#6B5A2A",
            lineHeight: 1.6,
            maxWidth: 300,
            margin: 0,
          }}
        >
          We hit an unexpected error. Your data is safe — tap Try Again to reload.
        </p>

        {/* Dev-mode error detail — shows in development OR when an error
            message is available (so you can debug on mobile in prod too) */}
        {isDev && displayMessage && (
          <div
            style={{
              width: "100%",
              background: "rgba(239,68,68,0.08)",
              border: "1px solid rgba(239,68,68,0.25)",
              borderRadius: 10,
              padding: "10px 14px",
              textAlign: "left",
            }}
          >
            <p
              style={{
                fontFamily: "monospace",
                fontSize: 11,
                color: "#EF4444",
                wordBreak: "break-word",
                whiteSpace: "pre-wrap",
                margin: 0,
              }}
            >
              {displayMessage}
            </p>
          </div>
        )}

        <div style={{ display: "flex", gap: 10, marginTop: 4, flexWrap: "wrap", justifyContent: "center" }}>
          <button
            onClick={() => {
              // Reset the error boundary FIRST, then try to invalidate the router
              // If router.invalidate() throws, at least reset() restores the UI
              reset();
              try { 
                router.invalidate(); 
              } catch (e) {
                console.warn("[MILIKI] Router invalidate failed after reset:", e);
              }
            }}
            style={{
              height: 46,
              paddingInline: 28,
              borderRadius: 12,
              background: "linear-gradient(135deg, #D4AF37, #A8860C)",
              border: "none",
              color: "#0A0A0A",
              fontFamily: "Inter, sans-serif",
              fontSize: 14,
              fontWeight: 700,
              cursor: "pointer",
            }}
          >
            Try Again
          </button>
          <a
            href="/"
            style={{
              height: 46,
              paddingInline: 24,
              borderRadius: 12,
              background: "transparent",
              border: "1px solid rgba(139,105,20,0.4)",
              color: "#6B5A2A",
              fontFamily: "Inter, sans-serif",
              fontSize: 14,
              fontWeight: 600,
              cursor: "pointer",
              display: "inline-flex",
              alignItems: "center",
              textDecoration: "none",
            }}
          >
            Go Home
          </a>
        </div>
      </div>
    </div>
  );
}

// ─── Route ───────────────────────────────────────────────────────
export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { title: "MILIKI — Financial Co-Pilot" },
      { name: "description", content: "Premium personal finance and wealth management for Kenyans." },
      { name: "theme-color", content: "#0A0A0A" },
      { property: "og:title", content: "MILIKI — Financial Co-Pilot" },
      { property: "og:description", content: "Premium personal finance and wealth management for Kenyans." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "apple-mobile-web-app-capable", content: "yes" },
      { name: "apple-mobile-web-app-status-bar-style", content: "black-translucent" },
      { name: "apple-mobile-web-app-title", content: "MILIKI" },
    ],
    links: [
      { rel: "stylesheet", href: appCss },
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
      {
        rel: "stylesheet",
        href: "https://fonts.googleapis.com/css2?family=Playfair+Display:wght@700;900&family=Inter:wght@400;500;600;700&display=swap",
      },
      { rel: "manifest", href: "/manifest.json" },
      { rel: "apple-touch-icon", href: "/apple-touch-icon.png" },
      { rel: "icon", href: "/favicon-48.png" },
    ],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});

function RootShell({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <head>
        <HeadContent />
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  );
}

// ─── Root Component ─────────────────────────────────────────────
// The `isReady` state has been completely removed. It was causing a
// severe hydration mismatch: the server rendered an empty `<div />`,
// but the client swapped it for the full app tree immediately upon
// mount. During that brief reconciliation gap, the ThemeProvider
// context wasn't ready, causing `useTheme()` to crash.
// Now we render providers unconditionally.
function RootComponent() {
  // Capture global JS errors and unhandled promise rejections into
  // localStorage so they're readable on mobile without DevTools.
  useGlobalErrorCapture();

  // Safely access queryClient
  const context = Route.useRouteContext();
  const queryClient = context?.queryClient;

  // Service Worker Registration
  useEffect(() => {
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(() => {});
    }
  }, []);

  // If queryClient is completely missing (extreme SSR case), render an identical
  // minimal fallback for both server and client to avoid mismatches.
  if (!queryClient) {
    return (
      <div
        style={{
          minHeight: "100vh",
          background: "#F5EDD7",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <div style={{ textAlign: "center" }}>
          <div
            style={{
              fontFamily: "Inter, sans-serif",
              fontSize: 11,
              fontWeight: 900,
              letterSpacing: 4,
              color: "#D4AF37",
              marginBottom: 16,
            }}
          >
            MILIKI
          </div>
          <p
            style={{
              fontFamily: "Inter, sans-serif",
              fontSize: 14,
              color: "#6B5A2A",
            }}
          >
            Initializing wealth vault...
          </p>
        </div>
      </div>
    );
  }

  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
        <Outlet />
        <SupportChatButton />
        <Toaster
          position="bottom-center"
          offset={90}
          gap={8}
          toastOptions={{
            unstyled: false,
            className: "miliki-toast",
          }}
        />
      </ThemeProvider>
    </QueryClientProvider>
  );
}