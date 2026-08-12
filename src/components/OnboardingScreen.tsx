import { useNavigate } from "@tanstack/react-router";
import { Crown } from "lucide-react";
import { BrandedBackground } from "./BrandedBackground";

export function OnboardingScreen() {
  const navigate = useNavigate();

  return (
    <div className="relative flex flex-col min-h-screen px-6 pt-14 pb-10 overflow-hidden">

      {/* ── Shared cinematic background (same as Splash) ── */}
      <BrandedBackground />

      {/* ── Main content: emotional mission statement ── */}
      <div className="flex-1 flex flex-col items-center justify-center animate-soft-fade-in">

        {/* Crown */}
        <div className="relative mb-8">
          <div
            className="absolute inset-0 blur-3xl rounded-full animate-gold-glow"
            style={{
              background: "radial-gradient(circle, rgba(212,175,55,0.35), transparent 70%)",
              transform: "scale(1.8)",
            }}
          />
          <Crown
            className="relative text-gold"
            style={{ width: 52, height: 52 }}
            strokeWidth={1.5}
          />
        </div>

        {/* Headline — massive, emotional */}
        <h1
          className="font-display font-black text-center"
          style={{ fontSize: 52, lineHeight: 1.05, color: "#D4AF37", marginBottom: 0 }}
        >
          Start Small.
        </h1>
        <h1
          className="font-display font-black text-center"
          style={{ fontSize: 52, lineHeight: 1.05, color: "#D4AF37", marginBottom: 32 }}
        >
          Build Big.
        </h1>

        {/* Body — mission statement */}
        <p
          className="text-center"
          style={{
            fontSize: 16,
            lineHeight: 1.65,
            color: "rgba(255,255,255,0.82)",
            maxWidth: 300,
            fontWeight: 400,
          }}
        >
          MILIKI turns today's daily choices into lasting generational wealth.
        </p>
      </div>

      {/* ── CTA — unchanged ── */}
      <button
        onClick={() => navigate({ to: "/auth" })}
        className="btn-gold btn-gold-hover"
        style={{ marginTop: 32 }}
      >
        Get Started
      </button>
    </div>
  );
}
