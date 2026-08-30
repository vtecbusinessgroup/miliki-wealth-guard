/**
 * PlanUpgradeCelebration.tsx
 * ─────────────────────────────────────────────────────────────────
 * Full-screen animated celebration modal that fires whenever a user's
 * plan upgrades (poll detects plan change OR app resumes with new plan).
 *
 * USAGE — drop into __root.tsx inside AppInner:
 *   import { PlanUpgradeCelebration } from "@/components/PlanUpgradeCelebration";
 *   <PlanUpgradeCelebration />
 *
 * It watches `useProfile()` and when plan changes from a lower tier to a
 * higher one (and subscription_active flips to true), it fires the modal.
 * Uses localStorage to ensure it only fires ONCE per upgrade event.
 */

import { useEffect, useRef, useState } from "react";
import { Crown, Star, Zap, CheckCircle2, ArrowRight, Sparkles, X } from "lucide-react";
import { useProfile } from "@/hooks/useMilikiData";
import { useNavigate } from "@tanstack/react-router";

// ── Plan display config ──────────────────────────────────────────
const PLAN_CONFIG: Record<string, {
  label:    string;
  subtitle: string;
  color:    string;
  glow:     string;
  features: string[];
  emoji:    string;
}> = {
  wealth_builder: {
    label:    "Wealth Builder",
    subtitle: "You're now a serious wealth builder.",
    color:    "#D4AF37",
    glow:     "rgba(212,175,55,0.25)",
    emoji:    "⚡",
    features: [
      "5 active savings goals",
      "200 transactions/month",
      "5-year Wealth Projector",
      "MILIKI AI — 50 messages/month",
      "Full Wealth Score breakdown",
      "Full monthly PDF report",
    ],
  },
  financial_free: {
    label:    "Financial Free",
    subtitle: "You've reached the highest level.",
    color:    "#A78BFA",
    glow:     "rgba(167,139,250,0.25)",
    emoji:    "👑",
    features: [
      "Unlimited goals & transactions",
      "10-year Wealth Projector",
      "MILIKI AI — unlimited messages",
      "AI-powered email wealth reports",
      "Portfolio tracking & NSE planning",
      "Full Wealth Score + AI roadmap",
    ],
  },
};

const PLAN_RANK: Record<string, number> = {
  starter: 0, trial: 0, wealth_builder: 1, financial_free: 2,
};

// ── Particle component ───────────────────────────────────────────
function Particle({ color, delay, x }: { color: string; delay: number; x: number }) {
  return (
    <div
      style={{
        position:  "absolute",
        top:        "-10px",
        left:       `${x}%`,
        width:       8,
        height:      8,
        borderRadius: "50%",
        background:  color,
        animation:  `confetti-fall 2.5s ease-in ${delay}s forwards`,
        opacity:     0,
      }}
    />
  );
}

// ── Main component ───────────────────────────────────────────────
export function PlanUpgradeCelebration() {
  const { data: profile } = useProfile();
  const navigate          = useNavigate();
  const [visible, setVisible]     = useState(false);
  const [animIn, setAnimIn]       = useState(false);
  const [planKey, setPlanKey]     = useState<string>("wealth_builder");
  const prevPlanRef               = useRef<string | null>(null);

  useEffect(() => {
    if (!profile) return;

    const currentPlan  = profile.plan ?? "starter";
    const isActive     = (profile as any).subscription_active === true;
    const storageKey   = `miliki_celebrated_${currentPlan}`;
    const alreadyShown = localStorage.getItem(storageKey) === "1";

    const prevPlan = prevPlanRef.current;
    prevPlanRef.current = currentPlan;

    // Only fire if:
    //   1. Plan is a paid plan
    //   2. subscription_active is true
    //   3. We haven't celebrated this plan yet
    //   4. Plan actually changed upward (or first load where it's already paid)
    const isPaid   = currentPlan === "wealth_builder" || currentPlan === "financial_free";
    const upgraded = prevPlan !== null && PLAN_RANK[currentPlan] > PLAN_RANK[prevPlan ?? "starter"];

    if (isPaid && isActive && !alreadyShown && (upgraded || prevPlan === null)) {
      // Mark as shown immediately to prevent double-fire
      localStorage.setItem(storageKey, "1");
      setPlanKey(currentPlan);
      setVisible(true);
      // Slight delay so the mount animation triggers
      setTimeout(() => setAnimIn(true), 50);
    }
  }, [profile?.plan, (profile as any)?.subscription_active]);

  const close = () => {
    setAnimIn(false);
    setTimeout(() => setVisible(false), 400);
  };

  if (!visible) return null;

  const cfg = PLAN_CONFIG[planKey] ?? PLAN_CONFIG.wealth_builder;

  // Generate particles
  const particles = Array.from({ length: 30 }, (_, i) => ({
    color: ["#D4AF37","#A78BFA","#22C55E","#F59E0B","#EC4899","#60A5FA"][i % 6],
    delay: (i * 0.08),
    x:     (i * 7) % 100,
  }));

  return (
    <>
      <style>{`
        @keyframes confetti-fall {
          0%   { transform: translateY(0) rotate(0deg); opacity: 1; }
          100% { transform: translateY(100vh) rotate(720deg); opacity: 0; }
        }
        @keyframes celebrate-scale-in {
          0%   { transform: scale(0.7) translateY(40px); opacity: 0; }
          60%  { transform: scale(1.04) translateY(-4px); opacity: 1; }
          100% { transform: scale(1) translateY(0); opacity: 1; }
        }
        @keyframes celebrate-scale-out {
          0%   { transform: scale(1); opacity: 1; }
          100% { transform: scale(0.85); opacity: 0; }
        }
        @keyframes crown-bounce {
          0%, 100% { transform: translateY(0) scale(1); }
          40%       { transform: translateY(-12px) scale(1.15); }
          70%       { transform: translateY(-4px) scale(1.05); }
        }
        @keyframes glow-pulse {
          0%, 100% { box-shadow: 0 0 30px ${cfg.glow}, 0 0 60px ${cfg.glow}; }
          50%       { box-shadow: 0 0 60px ${cfg.glow}, 0 0 100px ${cfg.glow}; }
        }
        @keyframes feature-slide-in {
          0%   { transform: translateX(-16px); opacity: 0; }
          100% { transform: translateX(0); opacity: 1; }
        }
      `}</style>

      {/* Overlay */}
      <div
        onClick={close}
        style={{
          position:        "fixed",
          inset:            0,
          zIndex:           99998,
          background:       "rgba(0,0,0,0.85)",
          backdropFilter:   "blur(6px)",
          transition:       "opacity 0.4s ease",
          opacity:           animIn ? 1 : 0,
        }}
      />

      {/* Particles */}
      <div style={{ position:"fixed", inset:0, zIndex:99999, pointerEvents:"none", overflow:"hidden" }}>
        {animIn && particles.map((p, i) => <Particle key={i} {...p} />)}
      </div>

      {/* Modal */}
      <div
        style={{
          position:       "fixed",
          inset:           0,
          zIndex:          99999,
          display:         "flex",
          alignItems:      "center",
          justifyContent:  "center",
          padding:         "20px",
          pointerEvents:   "none",
        }}
      >
        <div
          style={{
            width:            "100%",
            maxWidth:          360,
            background:        "linear-gradient(160deg, #141414, #0A0A0A)",
            borderRadius:       24,
            border:            `1.5px solid ${cfg.color}55`,
            padding:            "32px 28px 28px",
            pointerEvents:      "auto",
            animation:          animIn
              ? "celebrate-scale-in 0.5s cubic-bezier(0.34,1.56,0.64,1) forwards"
              : "celebrate-scale-out 0.35s ease forwards",
            boxShadow:         `0 0 40px ${cfg.glow}, 0 24px 60px rgba(0,0,0,0.6)`,
          }}
        >
          {/* Close */}
          <button
            onClick={close}
            style={{
              position:  "absolute",
              top:         16,
              right:       16,
              background: "rgba(255,255,255,0.06)",
              border:      "none",
              borderRadius: "50%",
              width:        30,
              height:       30,
              display:      "flex",
              alignItems:   "center",
              justifyContent:"center",
              cursor:       "pointer",
            }}
          >
            <X size={14} color="#888" />
          </button>

          {/* Crown Icon */}
          <div style={{ textAlign:"center", marginBottom: 20 }}>
            <div
              style={{
                display:         "inline-flex",
                alignItems:      "center",
                justifyContent:  "center",
                width:            72,
                height:           72,
                borderRadius:     "50%",
                background:      `radial-gradient(circle, ${cfg.glow} 0%, transparent 70%)`,
                animation:        "crown-bounce 1.2s ease 0.3s 3, glow-pulse 2s ease 1.9s infinite",
                marginBottom:      4,
              }}
            >
              <Crown size={36} color={cfg.color} fill={cfg.color} />
            </div>
            <div style={{ fontSize: 28, marginTop: 4 }}>{cfg.emoji}</div>
          </div>

          {/* Heading */}
          <div style={{ textAlign:"center", marginBottom: 20 }}>
            <p style={{
              fontFamily:   "Inter",
              fontSize:      10,
              letterSpacing: 2.5,
              color:         cfg.color,
              fontWeight:    700,
              textTransform: "uppercase",
              margin:        "0 0 8px",
            }}>
              🎉 Plan Activated
            </p>
            <h2 style={{
              fontFamily: "Georgia, serif",
              fontSize:    24,
              fontWeight:  700,
              color:       "#FFFFFF",
              margin:      "0 0 8px",
              lineHeight:  1.2,
            }}>
              Welcome to<br />
              <span style={{ color: cfg.color }}>{cfg.label}</span>!
            </h2>
            <p style={{
              fontFamily: "Inter",
              fontSize:    13,
              color:       "#888888",
              margin:       0,
            }}>
              {cfg.subtitle}
            </p>
          </div>

          {/* Features */}
          <div style={{
            background:   "rgba(255,255,255,0.04)",
            border:        `1px solid ${cfg.color}22`,
            borderRadius:   14,
            padding:        "16px 16px",
            marginBottom:   20,
          }}>
            <p style={{
              fontFamily:   "Inter",
              fontSize:      9,
              letterSpacing: 2,
              color:         "#666",
              textTransform: "uppercase",
              margin:        "0 0 12px",
              fontWeight:    700,
            }}>
              What's now unlocked
            </p>
            {cfg.features.map((f, i) => (
              <div
                key={f}
                style={{
                  display:      "flex",
                  alignItems:   "center",
                  gap:           8,
                  marginBottom:  i < cfg.features.length - 1 ? 9 : 0,
                  animation:    `feature-slide-in 0.35s ease ${0.4 + i * 0.07}s both`,
                }}
              >
                <CheckCircle2 size={13} color={cfg.color} style={{ flexShrink:0 }} />
                <span style={{ fontFamily:"Inter", fontSize:12, color:"#CCCCCC", lineHeight:1.4 }}>{f}</span>
              </div>
            ))}
          </div>

          {/* CTA buttons */}
          <button
            onClick={() => { close(); navigate({ to: "/" }); }}
            style={{
              width:          "100%",
              height:          46,
              borderRadius:    12,
              background:     `linear-gradient(135deg, ${cfg.color}, ${cfg.color}CC)`,
              border:          "none",
              color:           "#0A0A0A",
              fontFamily:      "Inter",
              fontSize:         13,
              fontWeight:       700,
              cursor:           "pointer",
              display:          "flex",
              alignItems:       "center",
              justifyContent:   "center",
              gap:               6,
              marginBottom:      10,
              letterSpacing:    0.3,
            }}
          >
            <Sparkles size={14} />
            Start Exploring Your Features
            <ArrowRight size={14} />
          </button>

          <button
            onClick={close}
            style={{
              width:          "100%",
              height:          38,
              borderRadius:    10,
              background:      "transparent",
              border:         `1px solid ${cfg.color}33`,
              color:           "#666",
              fontFamily:      "Inter",
              fontSize:         12,
              cursor:           "pointer",
            }}
          >
            Close
          </button>

          {/* Bottom note */}
          <p style={{
            fontFamily: "Inter",
            fontSize:    10,
            color:       "#444",
            textAlign:   "center",
            margin:      "12px 0 0",
          }}>
            A confirmation has been sent to your email 📧
          </p>
        </div>
      </div>
    </>
  );
}
