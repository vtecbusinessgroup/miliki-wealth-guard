import { useEffect } from "react";
import { useNavigate } from "@tanstack/react-router";
import { Crown } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";

export function LoadingScreen() {
  const navigate = useNavigate();
  useEffect(() => {
    const t = setTimeout(async () => {
      const { data } = await supabase.auth.getSession();
      navigate({ to: data.session ? "/home" : "/onboarding" });
    }, 1500);
    return () => clearTimeout(t);
  }, [navigate]);

  return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-background">

      {/* ── MILIKI Crown — vault identity ── */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          width: 72,
          height: 72,
          borderRadius: "50%",
          marginBottom: 32,
          boxShadow: "0 0 40px rgba(212,175,55,0.15)",
        }}
      >
        <Crown
          style={{ width: 40, height: 40, color: "#D4AF37" }}
          strokeWidth={1.5}
        />
      </div>

      {/* ── Shimmer bar (unchanged) ── */}
      <div
        style={{
          width: 120,
          height: 6,
          borderRadius: 999,
          overflow: "hidden",
          background: "#1A1A1A",
          position: "relative",
        }}
      >
        <div
          className="miliki-shimmer-bar"
          style={{
            position: "absolute",
            inset: 0,
            background:
              "linear-gradient(90deg, #1A1A1A 0%, #D4AF37 50%, #1A1A1A 100%)",
            backgroundSize: "200% 100%",
          }}
        />
      </div>

      {/* ── Label (unchanged) ── */}
      <p style={{ fontFamily: "Inter", fontSize: 12, color: "#555555", marginTop: 16 }}>
        Loading your wealth data...
      </p>
    </div>
  );
}
