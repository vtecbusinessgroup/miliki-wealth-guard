import { useEffect } from "react";
import { useNavigate } from "@tanstack/react-router";
import { Crown } from "lucide-react";
import { useTheme } from "@/hooks/useTheme";

/* ─────────────────────────────────────────────────────────────────────────────
   KEYFRAMES
   Day   → energetic, mechanical; mirrors the uncoiling metallic ribbons
   Night → dreamy, luminous; mirrors the bokeh fairy-light quality
───────────────────────────────────────────────────────────────────────────── */
const KEYFRAMES = `
  /* ── DAY ── */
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

  /* ── NIGHT ── */
  @keyframes night-bg-zoom {
    from { transform: scale(1.07); }
    to   { transform: scale(1.00); }
  }

  @keyframes night-crown-emerge {
    0%   { opacity: 0; transform: scale(0.72); filter: blur(5px); }
    100% { opacity: 1; transform: scale(1.00); filter: blur(0px); }
  }

  @keyframes night-drift-up {
    0%   { opacity: 0; transform: translateY(20px); }
    100% { opacity: 1; transform: translateY(0px); }
  }

  /* Ongoing shimmer mimics the bokeh lights flickering */
  @keyframes night-shimmer {
    0%, 100% {
      text-shadow:
        0 0  8px rgba(255, 218, 70, 0.50),
        0 0 22px rgba(255, 190,  0, 0.22);
    }
    50% {
      text-shadow:
        0 0 18px rgba(255, 225, 85, 1.00),
        0 0 48px rgba(255, 198,  0, 0.62),
        0 0 80px rgba(255, 210, 55, 0.20);
    }
  }

  @keyframes night-tag-fade {
    0%   { opacity: 0; }
    100% { opacity: 0.76; }
  }

  @keyframes night-line-glow {
    from { transform: scaleX(0); opacity: 0; }
    to   { transform: scaleX(1); opacity: 0.50; }
  }

  /* Bottom dot glows like one of the bokeh orbs */
  @keyframes night-orb-pulse {
    0%, 100% {
      box-shadow:
        0 0  6px 3px  rgba(255, 218, 70, 0.75),
        0 0 20px 8px  rgba(255, 190,  0, 0.30);
      transform: scale(1.00);
    }
    50% {
      box-shadow:
        0 0 14px 6px  rgba(255, 225, 85, 1.00),
        0 0 38px 14px rgba(255, 200,  0, 0.60);
      transform: scale(1.15);
    }
  }

  /* Respect prefers-reduced-motion */
  @media (prefers-reduced-motion: reduce) {
    * { animation-duration: 0.01ms !important; animation-iteration-count: 1 !important; }
  }
`;

export function SplashScreen() {
  const navigate = useNavigate();
  const theme = useTheme();
  const isDay = theme.mode === "day";

  useEffect(() => {
    const t = setTimeout(() => navigate({ to: "/loading" }), 2500);
    return () => clearTimeout(t);
  }, [navigate]);

  return (
    <>
      <style>{KEYFRAMES}</style>

      <div className="relative flex flex-col items-center justify-center min-h-screen px-6 overflow-hidden">

        {/* ── Background image ─────────────────────────────────────────── */}
        <img
          key={isDay ? "day" : "night"}
          src={isDay ? "/miliki-day-bg.jpg" : "/miliki-night-bg.jpg"}
          alt=""
          className="absolute inset-0 w-full h-full object-cover z-0"
          style={{
            animation: isDay
              ? "day-bg-zoom 2.0s cubic-bezier(0.25, 0.46, 0.45, 0.94) forwards"
              : "night-bg-zoom 2.4s cubic-bezier(0.25, 0.46, 0.45, 0.94) forwards",
          }}
        />

        {/* ── Overlay
              Day   → vertical gradient keeps upper canvas dark for legibility
                       while the lower ribbon-gold shows through as atmosphere
              Night → radial darkens the busy edge-tree silhouettes and lets
                       the luminous bokeh field anchor the centred text
        ─────────────────────────────────────────────────────────────────── */}
        <div
          className="absolute inset-0 z-0"
          style={{
            background: isDay
              ? "linear-gradient(to bottom, rgba(0,0,0,0.72) 0%, rgba(6,4,0,0.28) 48%, rgba(0,0,0,0.68) 100%)"
              : "radial-gradient(ellipse at center, rgba(4,8,30,0.28) 0%, rgba(4,8,30,0.80) 88%)",
          }}
        />

        {/* ── Foreground content ────────────────────────────────────────── */}
        <div className="relative z-10 flex flex-col items-center">

          {/* Crown icon */}
          <div className="relative mb-5">
            {/* ambient glow halo behind crown */}
            <div
              className="absolute inset-0 rounded-full"
              style={{
                background: isDay
                  ? "radial-gradient(circle, rgba(212,175,55,0.50), transparent 68%)"
                  : "radial-gradient(circle, rgba(255,218,70,0.28), transparent 68%)",
                filter: "blur(20px)",
                animation: isDay
                  ? "day-glow-halo 2.0s ease-in-out infinite"
                  : "day-glow-halo 3.2s ease-in-out infinite",
              }}
            />
            <Crown
              style={{
                width:       isDay ? 72 : 62,
                height:      isDay ? 72 : 62,
                color:       isDay ? "#D4AF37" : "#FFD84D",
                strokeWidth: isDay ? 1.8  : 1.2,
                animation:   isDay
                  ? "day-crown-drop 0.88s cubic-bezier(0.34, 1.56, 0.64, 1) 0.08s both"
                  : "night-crown-emerge 1.30s ease-out 0.15s both",
              }}
            />
          </div>

          {/* ── MILIKI wordmark ─────────────────────────────────────────── */}
          {isDay ? (
            /*
              DAY TREATMENT
              - Ultra-bold (900) — heavyweight matches the dense coiled ribbons
              - Ivory (#FFFAF0) — warm white reads clearly against the black canvas
              - Rising letter-spacing animation mirrors the ribbons unfurling outward
              - Subtle warm text-shadow grounds the letters in the gold palette
            */
            <h1
              className="font-display"
              style={{
                fontWeight:  900,
                fontSize:    54,
                color:       "#FFFAF0",
                letterSpacing: "8px",
                textShadow:
                  "0 2px 14px rgba(212,175,55,0.60), 0 0 48px rgba(212,175,55,0.12)",
                animation:
                  "day-title-rise 0.95s cubic-bezier(0.22, 1, 0.36, 1) 0.28s both",
              }}
            >
              MILIKI
            </h1>
          ) : (
            /*
              NIGHT TREATMENT
              - Ultra-light (200) — delicate weight echoes the fine bokeh filaments
              - Warm cornsilk (#FFF8DC) — soft luminosity rather than stark white
              - Wide tracking (14px) — text breathes like the open night sky
              - Continuous shimmer animation pulses like the bokeh lights themselves
            */
            <h1
              className="font-display"
              style={{
                fontWeight:    200,
                fontSize:      48,
                color:         "#FFF8DC",
                letterSpacing: "14px",
                animation:
                  "night-drift-up 1.05s ease-out 0.32s both, night-shimmer 3.0s ease-in-out 1.6s infinite",
              }}
            >
              MILIKI
            </h1>
          )}

          {/* ── Tagline ─────────────────────────────────────────────────── */}
          {isDay ? (
            /*
              DAY TAGLINE
              - Gold (#D4AF37) — direct callback to the metallic ribbon colour
              - Semibold (600), tight 11px, wide 5px tracking
              - Sharp, confident — authority to match the bold wordmark above
            */
            <p
              style={{
                marginTop:     8,
                fontSize:      11,
                fontWeight:    600,
                letterSpacing: "5px",
                color:         "#D4AF37",
                animation:     "day-tag-rise 0.70s ease 0.90s both",
              }}
            >
              FINANCIAL CO-PILOT
            </p>
          ) : (
            /*
              NIGHT TAGLINE
              - Pale blue-white (rgba 190,215,255) — reflected moonlight quality
              - Light (300) italic — gossamer, poetic, dreamy
              - Wider 7px tracking — airy, spacious like the bokeh field
            */
            <p
              style={{
                marginTop:     9,
                fontSize:      10,
                fontWeight:    300,
                fontStyle:     "italic",
                letterSpacing: "7px",
                color:         "rgba(190, 215, 255, 0.76)",
                animation:     "night-tag-fade 1.20s ease 1.05s both",
              }}
            >
              FINANCIAL CO-PILOT
            </p>
          )}

          {/* ── Divider line ─────────────────────────────────────────────── */}
          <div
            style={{
              marginTop:      20,
              height:         1,
              width:          60,
              background:     isDay
                ? "#D4AF37"
                : "linear-gradient(to right, transparent, rgba(255,218,70,0.80), transparent)",
              transformOrigin: "center",
              animation: isDay
                ? "day-line-expand  0.60s ease 1.10s both"
                : "night-line-glow  0.90s ease 1.25s both",
            }}
          />
        </div>

        {/* ── Bottom indicator ─────────────────────────────────────────── */}
        <div className="absolute bottom-[15%] flex justify-center w-full z-10">
          {isDay ? (
            /* Day → sharp metallic pulse dot */
            <div
              style={{
                width:        6,
                height:       6,
                borderRadius: "50%",
                background:   "#D4AF37",
                animation:    "day-dot-burst 1.25s ease-in-out infinite",
              }}
            />
          ) : (
            /* Night → warm bokeh orb that glows like the background lights */
            <div
              style={{
                width:        8,
                height:       8,
                borderRadius: "50%",
                background:   "#FFD84D",
                animation:    "night-orb-pulse 2.20s ease-in-out infinite",
              }}
            />
          )}
        </div>

      </div>
    </>
  );
}
