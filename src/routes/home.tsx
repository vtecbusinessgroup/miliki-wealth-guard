import React, { Component, type ReactNode } from "react";
import { createFileRoute, lazyRouteComponent } from "@tanstack/react-router";
import { MobileFrame } from "../components/MobileFrame";

// ─── Localized Error Boundary ─────────────────────────────────────────────────
interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

class HomeBoundary extends Component<
  { children: ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: ReactNode }) {
    super(props);
    this.state = { hasError: false, message: "" };
  }

  static getDerivedStateFromError(error: unknown): ErrorBoundaryState {
    const message = error instanceof Error ? error.message : "Unknown error";
    return { hasError: true, message };
  }

  componentDidCatch(error: unknown, info: React.ErrorInfo) {
    console.error("[HomeBoundary] Caught error:", error, info.componentStack);
  }

  reset = () => {
    this.setState({ hasError: false, message: "" });
  };

  render() {
    if (!this.state.hasError) return this.props.children;
    return (
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", height: "100%", padding: "40px 28px", background: "#F5EDD7", textAlign: "center", gap: 16 }}>
        <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="#8B6914" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
          <path d="M2 20h20M4 20l2-8 6 4 6-4 2 8" />
        </svg>
        <p style={{ fontFamily: "Inter, sans-serif", fontSize: 17, fontWeight: 700, color: "#1A1A1A", margin: 0 }}>
          We couldn't load your dashboard.
        </p>
        <p style={{ fontFamily: "Inter, sans-serif", fontSize: 13, color: "#6B5A2A", lineHeight: 1.6, margin: 0, maxWidth: 280 }}>
          Please refresh or contact support if this keeps happening.
        </p>
        {process.env.NODE_ENV !== "production" && this.state.message && (
          <code style={{ fontSize: 11, color: "#EF4444", background: "rgba(239,68,68,0.08)", padding: "8px 12px", borderRadius: 8, maxWidth: "100%", wordBreak: "break-word", textAlign: "left" }}>
            {this.state.message}
          </code>
        )}
        <button onClick={this.reset} style={{ marginTop: 8, height: 46, paddingInline: 32, borderRadius: 14, background: "linear-gradient(135deg, #D4AF37, #A8860C)", border: "none", color: "#0A0A0A", fontFamily: "Inter, sans-serif", fontSize: 14, fontWeight: 700, cursor: "pointer" }}>
          Try Again
        </button>
      </div>
    );
  }
}

// ─── Lazy Load the Dashboard Component ─────────────────────────────────────────
// This prevents the server from evaluating "HomePlaceholder" / "useAuth"
// during the route module building phase, eliminating the Supabase tree-shaking error.
const LazyHomePlaceholder = lazyRouteComponent(
  () => import("../components/HomePlaceholder"),
  "HomePlaceholder"
);

// ─── Route ────────────────────────────────────────────────────────────────────
export const Route = createFileRoute("/home")({
  // CRITICAL FIX: Tells TanStack Router to NEVER match or execute this route on the server.
  ssr: false,
  component: () => (
    <MobileFrame>
      <HomeBoundary>
        <LazyHomePlaceholder title="Home" />
      </HomeBoundary>
    </MobileFrame>
  ),
});