import { useNavigate } from "@tanstack/react-router";
import { Crown } from "lucide-react";

export function AuthScreen() {
  const navigate = useNavigate();
  const go = () => navigate({ to: "/home" });

  return (
    <div className="flex flex-col min-h-screen bg-background px-6 pt-20 pb-10">
      <div className="flex flex-col items-center animate-soft-fade-in">
        <Crown className="w-10 h-10 text-gold mb-6" strokeWidth={1.5} />
        <h1 className="font-display font-bold text-white text-center" style={{ fontSize: 28 }}>
          Welcome to MILIKI
        </h1>
        <p className="mt-3 text-text-secondary text-center" style={{ fontSize: 14 }}>
          Your financial co-pilot is ready.
        </p>
      </div>

      <div className="flex-1" />

      <div className="flex flex-col gap-3">
        <button onClick={go} className="btn-gold btn-gold-hover">
          Create Account
        </button>
        <button onClick={go} className="btn-outline-gold">
          I Already Have an Account
        </button>
        <p
          className="text-center mt-3 text-text-muted px-4"
          style={{ fontSize: 11, lineHeight: 1.5 }}
        >
          By continuing, you agree to our Terms of Service and Privacy Policy
        </p>
      </div>
    </div>
  );
}
