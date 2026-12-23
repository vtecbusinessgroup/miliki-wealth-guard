import { useEffect } from "react";
import { useNavigate } from "@tanstack/react-router";
import { Crown } from "lucide-react";

/* ─────────────────────────────────────────────────────────────────────────────
   KEYFRAMES
   Energetic and mechanical; mirrors the uncoiling metallic ribbons
───────────────────────────────────────────────────────────────────────────── */
const KEYFRAMES = `
  @keyframes day-bg-zoom {
    from { transform: scale(1.10); }
    to   { transform: scale(1.00); }
  }

  @keyframes day-crown-drop {
    0%   { opacity: 0; transform: translateY(-24px) scale(0.80); }
    62%  { transform: translateY(5px)  scale(1.05); }
    100% { opacity: 1; transform: translateY(0)    scale(1.00); }
  }

  /* The letter-spacing animation mirrors the ribbons unfurling outward */
  @keyframes day-title-rise {
    0%   { opacity: 0; transform: translateY(28px); letter-spacing: 1px; }
    100% { opacity: 1; transform: translateY(0px);  letter-spacing: 8px; }
  }

  @keyframes day-tag-rise {
    0%   { opacity: 0; transform: translateY(10px); }
    100% { opacity: 1; transform: translateY(0); }
  }

  @keyframes day-line-expand {
    from { transform: scaleX(0); opacity: 0; }
    to   { transform: scaleX(1); opacity: 0.65; }
  }

  @keyframes day-glow-halo {
    0%, 100% { opacity: 0.40; transform: scale(1.00); }
    50%       { opacity: 0.90; transform: scale(1.18); }
  }

  @keyframes day-dot-burst {
    0%, 100% { transform: scale(1.0); opacity: 1.0; }
    50%       { transform: scale(2.4); opacity: 0.15; }
  }

  /* Respect prefers-reduced-motion */
  @media (prefers-reduced-motion: reduce) {
    * { animation-duration: 0.01ms !important; animation-iteration-count: 1 !important; }
  }
`;

export function SplashScreen() {
  const navigate = useNavigate();

  useEffect(() => {
    const t = setTimeout(() => navigate({ to: "/loading" }), 2500);
    return () => clearTimeout(t);
  }, [navigate]);

  return (
    <>
      <style>{KEYFRAMES}</style>

      <div className="relative flex flex-col items-center justify-center min-h-screen px-6 overflow-hidden">

        {/* ── Background image (the same golden-ribbons image at every hour) ── */}
        <img
          src="/miliki-day-bg.jpg"
          alt=""
          className="absolute inset-0 w-full h-full object-cover z-0"
          style={{ animation: "day-bg-zoom 2.0s cubic-bezier(0.25, 0.46, 0.45, 0.94) forwards" }}
        />

        {/* Vertical gradient keeps the upper canvas dark for legibility while the
            lower ribbon-gold shows through as atmosphere */}
        <div
          className="absolute inset-0 z-0"
          style={{
            background:
              "linear-gradient(to bottom, rgba(0,0,0,0.72) 0%, rgba(6,4,0,0.28) 48%, rgba(0,0,0,0.68) 100%)",
          }}
        />

        {/* ── Foreground content ────────────────────────────────────────── */}
        <div className="relative z-10 flex flex-col items-center">

          {/* Crown icon with ambient glow */}
          <div className="relative mb-5">
            <div
              className="absolute inset-0 rounded-full"
              style={{
                background: "radial-gradient(circle, rgba(212,175,55,0.50), transparent 68%)",
                filter: "blur(20px)",
                animation: "day-glow-halo 2.0s ease-in-out infinite",
              }}
            />
            <Crown
              style={{
                width: 72,
                height: 72,
                color: "#D4AF37",
                strokeWidth: 1.8,
                animation: "day-crown-drop 0.88s cubic-bezier(0.34, 1.56, 0.64, 1) 0.08s both",
              }}
            />
          </div>

          {/* MILIKI wordmark — ultra-bold ivory with a warm gold glow */}
          <h1
            className="font-display"
            style={{
              fontWeight: 900,
              fontSize: 54,
              color: "#FFFAF0",
              letterSpacing: "8px",
              textShadow: "0 2px 14px rgba(212,175,55,0.60), 0 0 48px rgba(212,175,55,0.12)",
              animation: "day-title-rise 0.95s cubic-bezier(0.22, 1, 0.36, 1) 0.28s both",
            }}
          >
            MILIKI
          </h1>

          {/* Tagline */}
          <p
            style={{
              marginTop: 8,
              fontSize: 11,
              fontWeight: 600,
              letterSpacing: "5px",
              color: "#D4AF37",
              animation: "day-tag-rise 0.70s ease 0.90s both",
            }}
          >
            FINANCIAL CO-PILOT
          </p>

          {/* Divider line */}
          <div
            style={{
              marginTop: 20,
              height: 1,
              width: 60,
              background: "#D4AF37",
              transformOrigin: "center",
              animation: "day-line-expand  0.60s ease 1.10s both",
            }}
          />
        </div>

        {/* ── Bottom indicator ─────────────────────────────────────────── */}
        <div className="absolute bottom-[15%] flex justify-center w-full z-10">
          <div
            style={{
              width: 6,
              height: 6,
              borderRadius: "50%",
              background: "#D4AF37",
              animation: "day-dot-burst 1.25s ease-in-out infinite",
            }}
          />
        </div>

      </div>
    </>
  );
}
