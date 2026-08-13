import { useEffect } from "react";
import { useNavigate } from "@tanstack/react-router";
import { Crown } from "lucide-react";
import { useTheme } from "@/hooks/useTheme";

export function SplashScreen() {
  const navigate = useNavigate();
  const theme = useTheme();
  const isDay = theme.mode === "day";

  useEffect(() => {
    const t = setTimeout(() => {
      navigate({ to: "/loading" });
    }, 2500);
    return () => clearTimeout(t);
  }, [navigate]);

  return (
    <div className="relative flex flex-col items-center justify-center min-h-screen px-6 overflow-hidden">

      {/* ── Static image background with subtle cinematic zoom ── */}
      <img
        key={isDay ? "day" : "night"}
        src={isDay ? "/miliki-day-bg.jpg" : "/miliki-night-bg.jpg"}
        alt=""
        className="absolute inset-0 w-full h-full object-cover z-0 animate-subtle-zoom"
      />

      {/* ── Radial vignette overlay — dark centre in night, cream centre in day ── */}
      <div
        className="absolute inset-0 z-0"
        style={{
          background: isDay
            ? "radial-gradient(ellipse at center, rgba(237,224,196,0.40) 0%, rgba(237,224,196,0.85) 80%)"
            : "radial-gradient(ellipse at center, rgba(0,0,0,0.20) 0%, rgba(0,0,0,0.75) 80%)",
        }}
      />

      {/* ── Foreground: Crown, wordmark, tagline ── */}
      <div className="relative z-10 flex flex-col items-center animate-soft-fade-in">
        <div className="relative mb-6">
          <div
            className="absolute inset-0 blur-3xl rounded-full animate-gold-glow"
            style={{ background: "radial-gradient(circle, rgba(212,175,55,0.35), transparent 70%)" }}
          />
          <Crown className="relative w-16 h-16 text-gold" strokeWidth={1.5} />
        </div>

        <h1
          className="font-display font-black"
          style={{ fontSize: 38, letterSpacing: "6px", color: "#D4AF37" }}
        >
          MILIKI
        </h1>
        <p
          className="text-text-secondary mt-2"
          style={{ fontSize: 11, letterSpacing: "4px" }}
        >
          FINANCIAL CO-PILOT
        </p>

        <div
          className="mt-6 h-px"
          style={{ width: 60, background: "#D4AF37", opacity: 0.5 }}
        />
      </div>

      {/* ── Bottom pulse dot ── */}
      <div className="absolute bottom-[15%] flex justify-center w-full z-10">
        <div
          className="rounded-full bg-gold animate-pulse"
          style={{ width: 6, height: 6 }}
        />
      </div>

    </div>
  );
}
