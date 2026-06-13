import { useEffect } from "react";
import { useNavigate } from "@tanstack/react-router";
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
      <p style={{ fontFamily: "Inter", fontSize: 12, color: "#555555", marginTop: 16 }}>
        Loading your wealth data...
      </p>
    </div>
  );
}
