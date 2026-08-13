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

      {/* ── MILIKI Crown mark ── */}
      <div
        className="relative flex items-center justify-center mb-8"
        style={{
          width: 72,
          height: 72,
          borderRadius: "50%",
          background: "rgba(212,175,55,0.06)",
          border: "1px solid rgba(212,175,55,0.15)",
          boxShadow: "0 0 40px rgba(212,175,55,0.15)",
        }}
      >
        <div
          className="absolute inset-0 blur-2xl rounded-full"
          style={{ background: "radial-gradient(circle, rgba(212,175,55,0.18), transparent 70%)" }}
        />
        <Crown
          className="relative text-gold"
          style={{ width: 32, height: 32 }}
          strokeWidth={1.5}
        />
      </div>

      {/* ── Existing shimmer bar (unchanged) ── */}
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
            background: "linear-gradient(90deg, #1A1A1A 0%, #D4AF37 50%, #1A1A1A 100%)",
            backgroundSize: "200% 100%",
          }}
        />
      </div>

      {/* ── Existing label (unchanged) ── */}
      <p style={{ fontFamily: "Inter", fontSize: 12, color: "#555555", marginTop: 16 }}>
        Loading your wealth data...
      </p>

    </div>
  );
}
