import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  Outlet,
  Link,
  createRootRouteWithContext,
  useRouter,
  HeadContent,
  Scripts,
} from "@tanstack/react-router";
import { useEffect, useState, type ReactNode } from "react";
import { Capacitor } from "@capacitor/core";
import { Geolocation } from '@capacitor/geolocation';
import { Toaster } from "sonner";

import appCss from "../styles.css?url";
import { ThemeProvider } from "@/hooks/useTheme";
import { SupportChatButton } from "@/components/SupportChat/SupportChatButton";
import { UpdatePromptModal } from "@/components/modals/UpdatePromptModal";
import { WebAccessBlocker } from "@/components/WebAccessBlocker";

function NotFoundComponent() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-7xl font-bold text-foreground">404</h1>
        <h2 className="mt-4 text-xl font-semibold text-foreground">Page not found</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          The page you're looking for doesn't exist or has been moved.
        </p>
        <div className="mt-6">
          <Link
            to="/"
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Go home
          </Link>
        </div>
      </div>
    </div>
  );
}

function ErrorComponent({ error, reset }: { error: Error; reset: () => void }) {
  console.error(error);
  const router = useRouter();
  useEffect(() => {
    console.error("Root error boundary caught:", error);
  }, [error]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-xl font-semibold tracking-tight text-foreground">
          This page didn't load
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Something went wrong on our end. You can try refreshing or head back home.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <button
            onClick={() => {
              router.invalidate();
              reset();
            }}
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Try again
          </button>
          <a
            href="/"
            className="inline-flex items-center justify-center rounded-md border border-input bg-background px-4 py-2 text-sm font-medium text-foreground transition-colors hover:bg-accent"
          >
            Go home
          </a>
        </div>
      </div>
    </div>
  );
}

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1, viewport-fit=cover" },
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

function RootComponent() {
  const { queryClient } = Route.useRouteContext();
  const [mounted, setMounted] = useState(false);
  const [isNative, setIsNative] = useState<boolean | null>(null);

  useEffect(() => {
    // ── Global Offline Resilience & Persistence Configuration ──
    queryClient.setDefaultOptions({
      queries: {
        gcTime: 1000 * 60 * 60 * 24 * 7, // Retain cache for 7 days
        staleTime: 1000 * 60 * 10,       // Data remains fresh for 10 minutes
        networkMode: "offlineFirst",     // Read immediately from cache when offline
        refetchOnWindowFocus: false,     // Do not flash UI on app focus
        refetchOnReconnect: "always",    // Silently re-sync when network returns
        retry: 1,
      },
      mutations: {
        networkMode: "offlineFirst",
      },
    });

    setMounted(true);
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(() => {});
    }
    
    const checkNative = Capacitor.isNativePlatform();
    setIsNative(checkNative);

    if (checkNative) {
      // Trigger Location prompt on app launch. SMS prompt is now handled purely natively in MainActivity.java!
      setTimeout(async () => {
        try { await Geolocation.requestPermissions(); } catch (e) {}
      }, 1500);
    }
  }, [queryClient]);

  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
        
        {/* OUTER CONTAINER: Centers the app and provides a dark background on tablets/desktop */}
        <div 
          className="flex justify-center w-full min-h-[100dvh]" 
          style={{ 
            display: mounted && isNative === false ? "none" : "flex",
            backgroundColor: "#0A0A0A" 
          }}
        >
          {/* INNER CONTAINER: Locks width for foldables/tablets and respects hardware safe areas */}
          <div 
            className="w-full max-w-[480px] relative bg-background shadow-2xl flex flex-col"
            style={{ 
              minHeight: "100dvh",
              overflowX: "hidden",
              paddingTop: "env(safe-area-inset-top, 0px)",
              paddingBottom: "env(safe-area-inset-bottom, 0px)",
              paddingLeft: "env(safe-area-inset-left, 0px)",
              paddingRight: "env(safe-area-inset-right, 0px)",
            }}
          >
            <Outlet />
            <UpdatePromptModal />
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
          </div>
        </div>

        {/* WEB ACCESS BLOCKER */}
        {mounted && isNative === false && (
          <div style={{ position: "fixed", inset: 0, zIndex: 99999, backgroundColor: "#0A0A0A", overflowY: "auto", overflowX: "hidden", height: "100dvh", width: "100%" }}>
            <WebAccessBlocker />
          </div>
        )}

        {/* LOADING SHIELD */}
        {!mounted && (
          <div style={{ backgroundColor: "#0A0A0A", position: "fixed", inset: 0, zIndex: 99999 }} />
        )}

      </ThemeProvider>
    </QueryClientProvider>
  );
}