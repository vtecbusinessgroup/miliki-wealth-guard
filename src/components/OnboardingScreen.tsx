import { useNavigate } from "@tanstack/react-router";
import { useTheme } from "@/hooks/useTheme";
import { BrandedBackground } from "./BrandedBackground";

export function OnboardingScreen() {
  const navigate = useNavigate();
  const theme = useTheme();
  const isDay = theme.mode === "day";

  const bodyColor = isDay ? "rgba(26,20,0,0.72)" : "rgba(255,255,255,0.65)";

  return (
    <div className="relative flex flex-col min-h-screen px-8 overflow-hidden">

      {/* ── Shared cinematic background ── */}
      <BrandedBackground />

      {/* ── Emotional content — centred vertically ── */}
      <div className="flex-1 flex flex-col items-center justify-center animate-soft-fade-in">

        {/* Headline */}
        <h1
          className="font-display font-black text-center leading-none"
          style={{ fontSize: 64, color: "#D4AF37", letterSpacing: "-1px" }}
        >
          Start Small.
        </h1>

        {/* Sub-headline */}
        <h1
          className="font-display font-black text-center leading-none mt-1"
          style={{ fontSize: 64, color: "#D4AF37", letterSpacing: "-1px" }}
        >
          Build Big.
        </h1>

        {/* Gold rule */}
        <div
          className="my-8"
          style={{ width: 48, height: 2, background: "#D4AF37", opacity: 0.5, borderRadius: 999 }}
        />

        {/* Mission body */}
        <p
          className="text-center font-medium"
          style={{
            fontSize: 16,
            lineHeight: 1.65,
            color: bodyColor,
            maxWidth: 300,
          }}
        >
          MILIKI turns today's daily choices into lasting generational wealth.
        </p>

      </div>

      {/* ── CTA ── */}
      <div className="pb-10">
        <button
          onClick={() => navigate({ to: "/auth" })}
          className="btn-gold btn-gold-hover w-full"
        >
          Get Started
        </button>
      </div>

    </div>
  );
}
