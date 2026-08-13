import { useEffect } from "react";
import { useNavigate } from "@tanstack/react-router";
import { Crown } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useTheme } from "@/hooks/useTheme";

export function LoadingScreen() {
  const navigate = useNavigate();
  const theme = useTheme();
  const isDay = theme.mode === "day";

  useEffect(() => {
    const t = setTimeout(async () => {
      const { data } = await supabase.auth.getSession();
      navigate({ to: data.session ? "/home" : "/onboarding" });
    }, 1500);
    return () => clearTimeout(t);
  }, [navigate]);

  return (
    <div
      className="flex flex-col items-center justify-center min-h-screen"
      style={{ background: theme.pageBg }}
    >
      {/* ── Branded Crown mark ── */}
      <div
        className="relative flex items-center justify-center mb-8"
        style={{
          width: 72,
          height: 72,
          borderRadius: "50%",
          background: isDay ? "rgba(139,105,20,0.06)" : "rgba(212,175,55,0.06)",
          border: `1px solid ${theme.goldDim}`,
          boxShadow: `0 0 40px ${theme.goldGlow}`,
        }}
      >
        <div
          className="absolute inset-0 blur-2xl rounded-full"
          style={{
            background: `radial-gradient(circle, ${theme.goldGlow}, transparent 70%)`,
          }}
        />
        <Crown
          className="relative"
          style={{ width: 32, height: 32, color: theme.gold }}
          strokeWidth={1.5}
        />
      </div>

      {/* ── Shimmer bar ── */}
      <div
        style={{
          width: 120,
          height: 6,
          borderRadius: 999,
          overflow: "hidden",
          background: isDay ? "rgba(139,105,20,0.15)" : "#1A1A1A",
          position: "relative",
        }}
      >
        <div
          className="miliki-shimmer-bar"
          style={{
            position: "absolute",
            inset: 0,
            background: `linear-gradient(90deg, transparent 0%, ${theme.gold} 50%, transparent 100%)`,
            backgroundSize: "200% 100%",
          }}
        />
      </div>

      {/* ── Label ── */}
      <p
        style={{
          fontFamily: "Inter",
          fontSize: 12,
          color: theme.textMuted,
          marginTop: 16,
        }}
      >
        Loading your wealth data...
      </p>
    </div>
  );
}
