import { useNavigate } from "@tanstack/react-router";
import { useTheme } from "@/hooks/useTheme";
import { BrandedBackground } from "./BrandedBackground";
import { LegalTrustBar } from "./LegalTrustBar";

/* ── Pulse-glow keyframes (mirrors AuthScreen's cta-primary) ── */
const ONBOARDING_CSS = `
@keyframes onboarding-pulse-glow {
  0%   { box-shadow: 0 4px 20px rgba(212,175,55,0.20), 0 0 10px rgba(212,175,55,0.15); }
  100% { box-shadow: 0 4px 36px rgba(212,175,55,0.55), 0 0 28px rgba(212,175,55,0.40); }
}
@keyframes onboarding-pulse-glow-day {
  0%   { box-shadow: 0 4px 16px rgba(139,105,20,0.25); }
  100% { box-shadow: 0 4px 28px rgba(139,105,20,0.50); }
}
.onboarding-cta {
  animation: onboarding-pulse-glow 2.5s infinite alternate ease-in-out;
}
.onboarding-cta:hover  { animation: none; opacity: 0.9; }
.onboarding-cta-day {
  animation: onboarding-pulse-glow-day 2.5s infinite alternate ease-in-out;
}
.onboarding-cta-day:hover { animation: none; opacity: 0.9; }
`;

export function OnboardingScreen() {
  const navigate = useNavigate();
  const theme = useTheme();
  const isDay = theme.mode === "day";

  const btnBackground = isDay
    ? "linear-gradient(135deg, #A8860C, #8B6914)"
    : "linear-gradient(135deg, #D4AF37, #A8860C)";
  const btnColor = isDay ? "#FFFFFF" : "#0A0A05";

  return (
    <>
      <style>{ONBOARDING_CSS}</style>

      {/*
        ⚠️  overflow: hidden REMOVED intentionally.
        The BrandedBackground uses position:fixed so it never overflows.
        Removing overflow:hidden lets the portal-rendered modals (position:fixed)
        cover the full viewport without being clipped by this container.
      */}
      <div
        className="relative flex flex-col min-h-screen px-8"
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

          {/* Gold rule — my-10 for more breathing room */}
          <div
            className="my-10"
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

          {/* ── Legal Trust Bar (portals modals to document.body) ── */}
          <LegalTrustBar />

        </div>

        {/* ── CTA with pulse-glow animation ── */}
        <div className="pb-10">
          <button
            className={isDay ? "onboarding-cta-day" : "onboarding-cta"}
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
              transition: "opacity 0.2s ease, transform 0.15s ease",
            }}
            onMouseDown={e => {
              (e.currentTarget as HTMLButtonElement).style.animation = "none";
              (e.currentTarget as HTMLButtonElement).style.opacity = "0.88";
              (e.currentTarget as HTMLButtonElement).style.transform = "scale(0.98)";
            }}
            onMouseUp={e => {
              (e.currentTarget as HTMLButtonElement).style.opacity = "1";
              (e.currentTarget as HTMLButtonElement).style.transform = "scale(1)";
            }}
            onTouchStart={e => {
              (e.currentTarget as HTMLButtonElement).style.animation = "none";
              (e.currentTarget as HTMLButtonElement).style.opacity = "0.88";
              (e.currentTarget as HTMLButtonElement).style.transform = "scale(0.98)";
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
    </>
  );
}
