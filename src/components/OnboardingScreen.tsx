import { useNavigate } from "@tanstack/react-router";
import { Crown, BarChart2, Target, BrainCircuit } from "lucide-react";
import { BrandedBackground } from "./BrandedBackground";
import { useTheme } from "@/hooks/useTheme";

const features = [
  {
    Icon: BarChart2,
    title: "Wealth Snapshot",
    body: "Live income, spending & savings.",
  },
  {
    Icon: Target,
    title: "Goal Intelligence",
    body: "Track milestones, progress & wins.",
  },
  {
    Icon: BrainCircuit,
    title: "MILIKI AI",
    body: "Tailored insights that learn with you.",
  },
];

export function OnboardingScreen() {
  const navigate = useNavigate();
  const theme = useTheme();
  const isDay = theme.mode === "day";

  const textPrimary = isDay ? "#1A1400" : "#FFFFFF";
  const textSecondary = isDay ? "#2A2000" : "rgba(255,255,255,0.65)";
  const cardBg = isDay ? "rgba(237,224,196,0.55)" : "rgba(255,255,255,0.06)";
  const cardBorder = isDay ? "rgba(139,105,20,0.25)" : "rgba(212,175,55,0.18)";

  return (
    <div
      className="relative flex flex-col min-h-screen px-6 pt-14 pb-10 overflow-hidden"
      style={{ color: textPrimary }}
    >
      {/* ── Shared cinematic background ── */}
      <BrandedBackground />

      {/* ── Main content ── */}
      <div className="flex-1 flex flex-col items-center justify-center animate-soft-fade-in">

        {/* Crown */}
        <div className="relative mb-6">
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

        {/* Headline */}
        <h1
          className="font-display font-bold text-center"
          style={{ fontSize: 28, letterSpacing: "0.5px", color: "#D4AF37", marginBottom: 6 }}
        >
          Financial Freedom
        </h1>
        <h1
          className="font-display font-bold text-center"
          style={{ fontSize: 28, letterSpacing: "0.5px", color: "#D4AF37", marginBottom: 32 }}
        >
          Starts Here.
        </h1>

        {/* Feature cards */}
        <div className="w-full flex flex-col gap-3" style={{ maxWidth: 340 }}>
          {features.map(({ Icon, title, body }) => (
            <div
              key={title}
              className="flex items-center gap-4 rounded-2xl px-5 py-4"
              style={{
                background: cardBg,
                border: `1px solid ${cardBorder}`,
                backdropFilter: "blur(12px)",
                WebkitBackdropFilter: "blur(12px)",
              }}
            >
              {/* Icon bubble */}
              <div
                className="flex items-center justify-center rounded-xl flex-shrink-0"
                style={{
                  width: 44,
                  height: 44,
                  background: "rgba(212,175,55,0.12)",
                  border: "1px solid rgba(212,175,55,0.25)",
                }}
              >
                <Icon
                  style={{ width: 22, height: 22, color: "#D4AF37" }}
                  strokeWidth={1.6}
                />
              </div>

              {/* Text */}
              <div className="flex flex-col">
                <span
                  className="font-semibold"
                  style={{ fontSize: 15, color: textPrimary, lineHeight: 1.2 }}
                >
                  {title}
                </span>
                <span
                  style={{ fontSize: 13, color: textSecondary, marginTop: 2, lineHeight: 1.4 }}
                >
                  {body}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* ── CTA ── */}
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
