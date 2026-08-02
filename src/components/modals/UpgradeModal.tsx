/**
 * UpgradeModal.tsx
 * ─────────────────────────────────────────────────────────────────
 * Generic upgrade prompt triggered when a user hits a plan limit.
 * Psychology: frame as "you've earned the next tier" not "you're blocked".
 *
 * Props:
 *   open         — controls visibility
 *   onClose      — dismiss handler
 *   onUpgrade    — navigate to /subscription
 *   reason       — "goal_limit" | "tx_limit"  (drives copy)
 *   currentPlan  — "starter" | "wealth_builder"
 *   usedCount    — e.g. 2 (goals used) or 20 (tx used)
 * ─────────────────────────────────────────────────────────────────
 */

import { X, Target, Crown, Sparkles, ChevronRight } from "lucide-react";

type UpgradeReason = "goal_limit" | "tx_limit";

interface UpgradeModalProps {
  open: boolean;
  onClose: () => void;
  onUpgrade: () => void;
  reason: UpgradeReason;
  currentPlan: string;
  usedCount?: number;
}

interface TierInfo {
  name: string;
  goals: string;
  tx: string;
  color: string;
}

const TIERS: TierInfo[] = [
  { name: "Starter",        goals: "2 goals",       tx: "20/mo",  color: "#888888" },
  { name: "Wealth Builder", goals: "5 goals",       tx: "50/mo",  color: "#C09040" },
  { name: "Financial Free", goals: "Unlimited",     tx: "Unlimited", color: "#D4AF37" },
];

const COPY: Record<UpgradeReason, {
  title: (nextTier: string) => string;
  body: (used: number, nextGoals: string) => string;
}> = {
  goal_limit: {
    title: (next) => `You've earned ${next}.`,
    body: (used, nextGoals) =>
      `You've maxed out your active goal slots — a sign you're serious about building wealth. Unlock ${nextGoals} active goals and keep your momentum going.`,
  },
  tx_limit: {
    title: (next) => `You've earned ${next}.`,
    body: (used, next) =>
      `You've logged ${used} transactions this month — your spending visibility is maxed out at your current plan. Unlock more and never lose sight of a shilling.`,
  },
};

export function UpgradeModal({
  open, onClose, onUpgrade, reason, currentPlan, usedCount = 0,
}: UpgradeModalProps) {
  if (!open) return null;

  const currentIdx  = currentPlan === "wealth_builder" ? 1 : 0;
  const nextTier    = TIERS[currentIdx + 1] ?? TIERS[2];
  const copy        = COPY[reason];
  const title       = copy.title(nextTier.name);
  const body        = copy.body(usedCount, nextTier.goals);

  return (
    <div
      style={{
        position: "fixed", inset: 0, zIndex: 9999,
        background: "rgba(0,0,0,0.88)", backdropFilter: "blur(6px)",
        display: "flex", alignItems: "flex-end", justifyContent: "center",
        padding: "0 0 env(safe-area-inset-bottom, 0)",
      }}
      onClick={onClose}
    >
      <div
        style={{
          width: "100%", maxWidth: 480,
          background: "linear-gradient(160deg, #1C1A00, #0A0A0A)",
          border: "1.5px solid rgba(212,175,55,0.5)",
          borderRadius: "24px 24px 0 0",
          padding: "24px 20px 32px",
          boxShadow: "0 -16px 48px rgba(212,175,55,0.12)",
          position: "relative",
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Close */}
        <button
          onClick={onClose}
          style={{
            position: "absolute", top: 16, right: 16,
            background: "rgba(255,255,255,0.06)", border: "none",
            borderRadius: "50%", width: 32, height: 32,
            display: "flex", alignItems: "center", justifyContent: "center",
            cursor: "pointer",
          }}
        >
          <X size={16} color="#777" />
        </button>

        {/* Icon */}
        <div style={{
          width: 52, height: 52, borderRadius: "50%",
          background: "linear-gradient(135deg, #D4AF37, #A8860C)",
          display: "flex", alignItems: "center", justifyContent: "center",
          marginBottom: 16,
          boxShadow: "0 4px 20px rgba(212,175,55,0.3)",
        }}>
          <Sparkles size={22} color="#0A0A0A" />
        </div>

        {/* Title */}
        <h2 style={{
          fontFamily: "'Georgia', serif", fontSize: 22, fontWeight: 700,
          color: "#FFFFFF", lineHeight: 1.2, marginBottom: 10,
        }}>
          {title}
        </h2>
        <p style={{
          fontFamily: "Inter", fontSize: 13, color: "#A0A0A0",
          lineHeight: 1.7, marginBottom: 20,
        }}>
          {body}
        </p>

        {/* Tier comparison strip */}
        <div style={{
          display: "grid", gridTemplateColumns: "1fr 1fr 1fr",
          gap: 8, marginBottom: 20,
        }}>
          {TIERS.map((tier, i) => {
            const isCurrent  = i === currentIdx;
            const isNext     = i === currentIdx + 1;
            const isLocked   = i > currentIdx + 1;
            return (
              <div
                key={tier.name}
                style={{
                  borderRadius: 12, padding: "10px 8px",
                  background: isNext
                    ? "rgba(212,175,55,0.12)"
                    : isCurrent
                    ? "rgba(255,255,255,0.04)"
                    : "rgba(255,255,255,0.02)",
                  border: isNext
                    ? "1px solid rgba(212,175,55,0.4)"
                    : `1px solid rgba(255,255,255,0.06)`,
                  opacity: isLocked ? 0.35 : 1,
                }}
              >
                <p style={{
                  fontFamily: "Inter", fontSize: 9, fontWeight: 800,
                  letterSpacing: 1, color: tier.color, marginBottom: 4,
                }}>
                  {tier.name.toUpperCase().split(" ")[0]}
                </p>
                <p style={{
                  fontFamily: "Inter", fontSize: 11, fontWeight: 700,
                  color: isNext ? "#D4AF37" : "#FFFFFF", marginBottom: 2,
                }}>
                  {reason === "goal_limit" ? tier.goals : tier.tx}
                </p>
                {isCurrent && (
                  <span style={{
                    fontFamily: "Inter", fontSize: 8, color: "#555",
                    background: "rgba(255,255,255,0.04)",
                    borderRadius: 999, padding: "1px 6px",
                  }}>YOU</span>
                )}
                {isNext && (
                  <span style={{
                    fontFamily: "Inter", fontSize: 8, color: "#D4AF37",
                    background: "rgba(212,175,55,0.12)",
                    borderRadius: 999, padding: "1px 6px",
                  }}>NEXT</span>
                )}
              </div>
            );
          })}
        </div>

        {/* Primary CTA */}
        <button
          onClick={onUpgrade}
          style={{
            width: "100%", height: 50,
            background: "linear-gradient(135deg, #D4AF37, #A8860C)",
            border: "none", borderRadius: 14,
            color: "#0A0A0A", fontFamily: "Inter",
            fontSize: 14, fontWeight: 800, cursor: "pointer",
            display: "flex", alignItems: "center", justifyContent: "center", gap: 8,
            marginBottom: 10,
          }}
        >
          <Crown size={16} color="#0A0A0A" />
          Upgrade to {nextTier.name}
          <ChevronRight size={14} color="#0A0A0A" />
        </button>

        {/* Secondary dismiss */}
        <button
          onClick={onClose}
          style={{
            width: "100%", height: 40,
            background: "transparent",
            border: "1px solid rgba(255,255,255,0.08)",
            borderRadius: 12, color: "#555",
            fontFamily: "Inter", fontSize: 12, cursor: "pointer",
          }}
        >
          Maybe later
        </button>
      </div>
    </div>
  );
}
