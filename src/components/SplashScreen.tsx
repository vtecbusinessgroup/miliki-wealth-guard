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
    <div
      style={{
        position: "relative",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        minHeight: "100vh",
        overflow: "hidden",
      }}
      className="px-6"
    >
      {/* ── Cinematic video background ── */}
      <div style={{ position: "fixed", inset: 0, zIndex: 0 }}>
        {isDay ? (
          <video
            autoPlay
            loop
            muted
            playsInline
            style={{
              position: "absolute",
              inset: 0,
              width: "100%",
              height: "100%",
              objectFit: "cover",
              filter: "sepia(0.2) contrast(1.1) brightness(1.1)",
            }}
          >
            <source src="/miliki_day.mp4" type="video/mp4" />
          </video>
        ) : (
          <video
            autoPlay
            loop
            muted
            playsInline
            style={{
              position: "absolute",
              inset: 0,
              width: "100%",
              height: "100%",
              objectFit: "cover",
              filter: "hue-rotate(-40deg) sepia(1) saturate(3) contrast(1.2) brightness(0.6)",
            }}
          >
            <source src="/miliki_night.mp4" type="video/mp4" />
          </video>
        )}

        {/* Readability overlay */}
        <div
          style={{
            position: "absolute",
            inset: 0,
            background: isDay ? "rgba(237,224,196,0.4)" : "rgba(0,0,0,0.65)",
          }}
        />
      </div>

      {/* ── Foreground content (unchanged) ── */}
      <div style={{ position: "relative", zIndex: 1, display: "flex", flexDirection: "column", alignItems: "center", width: "100%" }}>
        <div className="flex flex-col items-center animate-soft-fade-in">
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

        <div className="absolute bottom-[15%] flex justify-center w-full" style={{ position: "absolute", bottom: "15%", display: "flex", justifyContent: "center", width: "100%" }}>
          <div
            className="rounded-full bg-gold animate-pulse"
            style={{ width: 6, height: 6 }}
          />
        </div>
      </div>{/* end foreground zIndex wrapper */}
    </div>
  );
}
