import { useNavigate } from "@tanstack/react-router";
import { useTheme } from "@/hooks/useTheme";
import { BrandedBackground } from "./BrandedBackground";
import { LegalTrustBar } from "./LegalTrustBar";

export function OnboardingScreen() {
  const navigate = useNavigate();
  const theme = useTheme();
  const isDay = theme.mode === "day";

  const btnBackground = isDay
    ? "linear-gradient(135deg, #A8860C, #8B6914)"
    : "linear-gradient(135deg, #D4AF37, #A8860C)";
  const btnColor = isDay ? "#FFFFFF" : "#0A0A05";
  const btnShadow = isDay
    ? "0 4px 20px rgba(139,105,20,0.35), 0 1px 0 rgba(255,255,255,0.08) inset"
    : "0 4px 20px rgba(212,175,55,0.30), 0 1px 0 rgba(255,255,255,0.08) inset";

  return (
    <div
      className="relative flex flex-col min-h-screen px-8 overflow-hidden"
      style={{ background: theme.pageBg }}
    >
      {/* ── Shared cinematic background ── */}
      <BrandedBackground />

      {/* ── Emotional content — centred vertically ── */}
      <div className="flex-1 flex flex-col items-center justify-center animate-soft-fade-in">

        {/* Headline */}
        <h1
          className="font-display font-black text-center leading-none"
          style={{ fontSize: 64, color: theme.gold, letterSpacing: "-1px" }}
        >
          Start Small.
        </h1>

        {/* Sub-headline */}
        <h1
          className="font-display font-black text-center leading-none mt-1"
          style={{ fontSize: 64, color: theme.gold, letterSpacing: "-1px" }}
        >
          Build Big.
        </h1>

        {/* Gold rule */}
        <div
          className="my-8"
          style={{
            width: 48,
            height: 2,
            background: theme.gold,
            opacity: 0.5,
            borderRadius: 999,
          }}
        />

        {/* Mission body */}
        <p
          className="text-center font-medium"
          style={{
            fontSize: 16,
            lineHeight: 1.65,
            color: theme.textSecondary,
            maxWidth: 300,
          }}
        >
          MILIKI turns today's daily choices into lasting generational wealth.
        </p>

        {/* ── Legal Trust Bar (moved from Auth landing) ── */}
        <LegalTrustBar />

      </div>

      {/* ── CTA ── */}
      <div className="pb-10">
        <button
          onClick={() => navigate({ to: "/auth" })}
          style={{
            width: "100%",
            padding: "16px 0",
            borderRadius: 16,
            border: "none",
            background: btnBackground,
            color: btnColor,
            fontFamily: "Inter",
            fontSize: 16,
            fontWeight: 700,
            letterSpacing: "0.3px",
            cursor: "pointer",
            boxShadow: btnShadow,
            transition: "opacity 0.2s ease, transform 0.15s ease",
          }}
          onMouseDown={e => {
            (e.currentTarget as HTMLButtonElement).style.opacity = "0.88";
            (e.currentTarget as HTMLButtonElement).style.transform = "scale(0.985)";
          }}
          onMouseUp={e => {
            (e.currentTarget as HTMLButtonElement).style.opacity = "1";
            (e.currentTarget as HTMLButtonElement).style.transform = "scale(1)";
          }}
          onTouchStart={e => {
            (e.currentTarget as HTMLButtonElement).style.opacity = "0.88";
            (e.currentTarget as HTMLButtonElement).style.transform = "scale(0.985)";
          }}
          onTouchEnd={e => {
            (e.currentTarget as HTMLButtonElement).style.opacity = "1";
            (e.currentTarget as HTMLButtonElement).style.transform = "scale(1)";
          }}
        >
          Get Started
        </button>
      </div>

    </div>
  );
}
