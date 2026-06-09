import { useEffect } from "react";
import { useNavigate } from "@tanstack/react-router";
import { Crown } from "lucide-react";

export function SplashScreen() {
  const navigate = useNavigate();

  useEffect(() => {
    const t = setTimeout(() => {
      navigate({ to: "/onboarding" });
    }, 2500);
    return () => clearTimeout(t);
  }, [navigate]);

  return (
    <div className="relative flex flex-col items-center justify-center min-h-screen bg-background px-6">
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

      <div className="absolute bottom-[15%] flex justify-center w-full">
        <div
          className="rounded-full bg-gold animate-pulse"
          style={{ width: 6, height: 6 }}
        />
      </div>
    </div>
  );
}
