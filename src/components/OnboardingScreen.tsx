import { useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { TrendingUp, LayoutDashboard, Landmark, type LucideIcon } from "lucide-react";

type Slide = {
  icon: LucideIcon;
  title: string;
  body: string;
};

const slides: Slide[] = [
  {
    icon: TrendingUp,
    title: "Own Your Wealth",
    body: "Track every shilling. Set goals that matter. Watch your wealth grow — one decision at a time.",
  },
  {
    icon: LayoutDashboard,
    title: "Your Money. Your Map.",
    body: "Get a complete picture of your income, expenses, savings goals, and investments — all in one place built for Kenyans.",
  },
  {
    icon: Landmark,
    title: "Start Small. Build Big.",
    body: "Whether you earn a salary, run a hustle, or own a business — MILIKI helps you turn today's income into tomorrow's wealth.",
  },
];

export function OnboardingScreen() {
  const [index, setIndex] = useState(0);
  const navigate = useNavigate();
  const slide = slides[index];
  const Icon = slide.icon;
  const isLast = index === slides.length - 1;

  const next = () => {
    if (isLast) navigate({ to: "/auth" });
    else setIndex((i) => i + 1);
  };

  const skip = () => navigate({ to: "/auth" });

  return (
    <div className="flex flex-col min-h-screen bg-background px-6 pt-14 pb-10">
      <div className="flex justify-end">
        <button
          onClick={skip}
          className="text-sm font-medium"
          style={{ color: "rgba(212,175,55,0.55)" }}
        >
          Skip
        </button>
      </div>

      <div className="flex-1 flex flex-col items-center justify-center text-center">
        <div key={index} className="animate-soft-fade-in flex flex-col items-center">
          <div className="relative mb-10">
            <div
              className="absolute inset-0 blur-3xl rounded-full"
              style={{
                background: "radial-gradient(circle, rgba(212,175,55,0.35), transparent 70%)",
                transform: "scale(1.6)",
              }}
            />
            <Icon className="relative text-gold" style={{ width: 80, height: 80 }} strokeWidth={1.5} />
          </div>

          <h2 className="font-display font-bold text-white" style={{ fontSize: 30 }}>
            {slide.title}
          </h2>
          <p
            className="mt-4 text-text-secondary"
            style={{ fontSize: 14, lineHeight: 1.6, maxWidth: 280 }}
          >
            {slide.body}
          </p>
        </div>
      </div>

      <div className="flex justify-center gap-2 mb-8">
        {slides.map((_, i) => (
          <span
            key={i}
            className="h-1.5 rounded-full transition-all duration-300"
            style={{
              width: i === index ? 24 : 8,
              background: i === index ? "#D4AF37" : "#2A2A2A",
            }}
          />
        ))}
      </div>

      <button onClick={next} className="btn-gold btn-gold-hover">
        {isLast ? "Get Started" : "Next"}
      </button>
    </div>
  );
}
