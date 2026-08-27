import { useState, useEffect, useRef, useMemo } from "react";
import { useNavigate } from "@tanstack/react-router";
import { toast } from "sonner";
import {
  ChevronLeft, Crown, Check, X, Shield, Lock,
  RefreshCw, AlertCircle, Smartphone, Phone, CreditCard,
  Building2, Hexagon, Zap, PartyPopper, Gift, Loader2,
} from "lucide-react";
import { useProfile } from "@/hooks/useMilikiData";
import { supabase } from "@/integrations/supabase/client";
import { notify } from "@/lib/notify";
import { useTheme } from "@/hooks/useTheme";

type Billing = "monthly" | "annually";
type PaymentMethod = "mpesa" | "airtel" | "visa" | "bank" | "binance";

// ── Brand gold ──────────────────────────────────────────────────
export const BRAND_GOLD = "#D4AF37";

// ── Plan → Rank mapping ────────────────────────────────────────
export const PLAN_RANK_MAP: Record<string, string> = {
  starter:        "Starter",
  wealth_builder: "Wealth Builder",
  financial_free: "Financial Free",
};

export const PLAN_MAX_RANK: Record<string, string> = {
  starter:        "Starter",
  wealth_builder: "Wealth Builder",
  financial_free: "Financial Free",
};

// ── MILIKI AI per-plan limits ──────────────────────────────────
export const PLAN_AI_LIMITS: Record<string, {
  milikiAiMessages: number | null;
  goalLimit:        number | null;
  txLimit:          number | null;
  forecastYears:    number;
  emailReports:     boolean;
  portfolioTracking: boolean;
}> = {
  starter: {
    milikiAiMessages:  10,
    goalLimit:          2,
    txLimit:           20,
    forecastYears:      1,
    emailReports:      false,
    portfolioTracking: false,
  },
  wealth_builder: {
    milikiAiMessages:  50,
    goalLimit:          5,
    txLimit:           50,
    forecastYears:      5,
    emailReports:      false,
    portfolioTracking: false,
  },
  financial_free: {
    milikiAiMessages:  null,
    goalLimit:         null,
    txLimit:           null,
    forecastYears:     10,
    emailReports:      true,
    portfolioTracking: true,
  },
};

// ── Tier accent colours ────────────────────────────────────────
const TIER_COLORS: Record<string, string> = {
  starter:        "#888888",
  wealth_builder: "#C09040",
  financial_free: "#D4AF37",
};

// ── Tier celebration copy ──────────────────────────────────────
export const TIER_META: Record<string, {
  statusLabel: string; headline: string; sub: string;
  icon: typeof Crown; confettiColors: string[];
}> = {
  wealth_builder: {
    statusLabel: "Wealth Builder Member",
    headline: "You're Building Real Wealth.",
    sub: "Welcome to the inner circle of disciplined wealth builders. Your MILIKI Rank just leveled up.",
    icon: Zap,
    confettiColors: ["#C09040", "#D4AF37", "#F4D06F", "#FFFFFF"],
  },
  financial_free: {
    statusLabel: "Financial Free — Elite Member",
    headline: "Welcome to Financial Freedom.",
    sub: "You now hold MILIKI's highest rank. AI-powered insights, family accounts, priority everything — this is Elite status.",
    icon: Crown,
    confettiColors: ["#D4AF37", "#F4D06F", "#FFFFFF", "#A8860C"],
  },
};

// ── Celebration handoff between screens ───────────────────────
const CELEBRATION_KEY = "miliki_celebrate_plan";

export function queueUpgradeCelebration(planKey: string) {
  try { sessionStorage.setItem(CELEBRATION_KEY, planKey); } catch { /* noop */ }
}

export function consumePendingCelebration(): string | null {
  try {
    const plan = sessionStorage.getItem(CELEBRATION_KEY);
    if (plan) sessionStorage.removeItem(CELEBRATION_KEY);
    return plan;
  } catch { return null; }
}

// ── Pricing constants ──────────────────────────────────────────
const MONTHLY_PRICES = { wealth_builder: 249, financial_free: 499 };
const ANNUAL_PRICES  = {
  wealth_builder: MONTHLY_PRICES.wealth_builder * 10,
  financial_free: MONTHLY_PRICES.financial_free * 10,
};

// ── Custom animations ───────────────────────────────────────────
const SUB_ANIMATIONS = `
  @keyframes sub-bubble-rise {
    0%   { transform: translateY(0) scale(1);    opacity: 0; }
    15%  { opacity: 1; }
    75%  { opacity: 0.7; }
    100% { transform: translateY(-140px) scale(0.5); opacity: 0; }
  }
  @keyframes sub-bubble-sway {
    0%   { margin-left: 0px; }
    33%  { margin-left: 6px; }
    66%  { margin-left: -4px; }
    100% { margin-left: 0px; }
  }
  @keyframes sub-shimmer {
    0% { transform: translateX(-150%) skewX(-15deg); }
    100% { transform: translateX(250%) skewX(-15deg); }
  }
  @keyframes sub-status-pop {
    0% { transform: scale(0.7); opacity: 0; }
    60% { transform: scale(1.06); opacity: 1; }
    100% { transform: scale(1); opacity: 1; }
  }
  @keyframes sub-glow-pulse {
    0%, 100% { box-shadow: 0 0 20px rgba(212,175,55,0.3); }
    50% { box-shadow: 0 0 40px rgba(212,175,55,0.6); }
  }
`;

// ── Bubbles for the Checkout Card ───────────────────────────────
const SUB_BUBBLES = [
  { left: "8%",  size: 10, delay: "0s",    dur: "4s",   color: "rgba(212,175,55,0.22)" },
  { left: "18%", size: 6,  delay: "0.7s",  dur: "3.2s", color: "rgba(34,197,94,0.18)"  },
  { left: "30%", size: 14, delay: "1.2s",  dur: "5s",   color: "rgba(212,175,55,0.14)" },
  { left: "42%", size: 8,  delay: "0.3s",  dur: "3.8s", color: "rgba(168,132,255,0.16)"},
  { left: "55%", size: 5,  delay: "1.8s",  dur: "4.2s", color: "rgba(34,197,94,0.14)"  },
  { left: "65%", size: 12, delay: "0.5s",  dur: "3.5s", color: "rgba(212,175,55,0.18)" },
  { left: "75%", size: 7,  delay: "2.1s",  dur: "4.8s", color: "rgba(240,192,64,0.20)" },
  { left: "85%", size: 9,  delay: "1.0s",  dur: "3.9s", color: "rgba(168,132,255,0.14)"},
];

function CheckoutBubbles({ isDay }: { isDay: boolean }) {
  const bubbleColor = isDay ? "rgba(139,105,20,0.2)" : "rgba(212,175,55,0.2)";
  return (
    <div style={{ position: "absolute", inset: 0, overflow: "hidden", borderRadius: 24, pointerEvents: "none", zIndex: 0 }}>
      {SUB_BUBBLES.map((b, i) => (
        <div
          key={i}
          style={{
            position: "absolute",
            bottom: -16,
            left: b.left,
            width: b.size,
            height: b.size,
            borderRadius: "50%",
            background: isDay ? bubbleColor : b.color,
            boxShadow: `0 0 ${b.size * 1.5}px ${isDay ? bubbleColor : b.color}`,
            animation: `sub-bubble-rise ${b.dur} ${b.delay} ease-in-out infinite, sub-bubble-sway ${parseFloat(b.dur) * 1.3}s ${b.delay} ease-in-out infinite`,
          }}
        />
      ))}
    </div>
  );
}

// ── Headers and Hero ────────────────────────────────────────────
function Header() {
  const navigate = useNavigate();
  const th = useTheme();
  const isDay = th.mode === "day";

  const headerBg    = isDay ? "#FFFFFF" : "#0A0A0A";
  const borderColor = isDay ? "rgba(139,105,20,0.20)" : "rgba(212,175,55,0.10)";
  const titleColor  = isDay ? "#0A0A00" : "#FFFFFF";

  return (
    <div style={{
      padding: "16px 20px", position: "relative",
      borderBottom: `1px solid ${borderColor}`,
      display: "flex", alignItems: "center",
      background: headerBg,
    }}>
      <button onClick={() => navigate({ to: "/profile" })} style={{ background: "transparent", padding: 0, display: "flex", alignItems: "center", border: "none", cursor: "pointer" }} aria-label="Back">
        <ChevronLeft size={20} color={th.gold} />
      </button>
      <h1 className="font-display" style={{
        position: "absolute", left: 0, right: 0, textAlign: "center",
        fontFamily: "'Georgia', serif",
        fontSize: 22, fontWeight: 700, pointerEvents: "none", color: titleColor,
      }}>
        Choose Your Plan
      </h1>
    </div>
  );
}

function Hero({ currentPlan }: { currentPlan: string }) {
  const th = useTheme();
  const planLabel = ({
    starter: "Starter",
    wealth_builder: "Wealth Builder",
    financial_free: "Financial Free",
  } as Record<string, string>)[currentPlan] ?? "Starter";

  // Keeps the dark gradient hero even in light mode (matches Home Tab)
  const heroBg = th.heroGradient;

  return (
    <div style={{
      background: heroBg,
      borderBottom: `1px solid ${th.cardBorder}`,
      padding: "28px 20px",
      position: "relative",
      overflow: "hidden",
      boxShadow: th.heroGlow,
    }} className="flex flex-col items-center text-center">
      <CheckoutBubbles isDay={th.mode === "day"} />
      <div style={{ position: "relative", zIndex: 1 }}>
        <Crown size={34} color="#D4AF37" />
        <h2 className="font-display" style={{ fontFamily: "'Georgia', serif", fontSize: 26, fontWeight: 700, marginTop: 14, color: "#FFFFFF", lineHeight: 1.2 }}>
          The Financial Copilot<br />Serious Wealth Builders Trust
        </h2>
        <p style={{ fontFamily: "Inter", fontSize: 13, color: "#B8B8B8", maxWidth: 290, marginTop: 10, lineHeight: 1.65 }}>
          Take complete control of your financial future. Every plan is a step toward the life you're building.
        </p>
        <div style={{
          background: "rgba(212,175,55,0.12)", border: "1px solid rgba(212,175,55,0.4)",
          borderRadius: 999, padding: "6px 18px", marginTop: 16,
          fontFamily: "Inter", fontSize: 12, color: "#D4AF37", fontWeight: 600,
        }}>
          Current Plan: {planLabel}
        </div>
      </div>
    </div>
  );
}

function BillingToggle({ value, onChange }: { value: Billing; onChange: (v: Billing) => void }) {
  const th = useTheme();
  const isDay = th.mode === "day";

  const pill = (label: string, key: Billing) => {
    const active = value === key;
    return (
      <button onClick={() => onChange(key)} style={{
        padding: "8px 22px", borderRadius: 999,
        fontFamily: "Inter", fontSize: 13, fontWeight: active ? 700 : 600,
        color: active ? "#000000" : (isDay ? "#5C4A1E" : "#888888"),
        background: active ? `linear-gradient(135deg, ${BRAND_GOLD}, #A8860C)` : "transparent",
        border: "none", cursor: "pointer", transition: "all 0.2s ease",
      }}>
        {label}
      </button>
    );
  };

  return (
    <div className="flex flex-col items-center" style={{ marginTop: 20, marginBottom: 4 }}>
      <div className="flex" style={{ background: isDay ? "rgba(139,105,20,0.10)" : "#1A1A1A", borderRadius: 999, padding: 4, border: `1px solid ${isDay ? "rgba(139,105,20,0.30)" : "transparent"}` }}>
        {pill("Monthly", "monthly")}
        {pill("Annually", "annually")}
      </div>
      <div className="flex items-center" style={{ gap: 6, marginTop: 8 }}>
        <Gift size={13} color="#22C55E" />
        <p style={{ fontFamily: "Inter", fontSize: 11.5, color: "#22C55E", fontWeight: 700 }}>
          {value === "annually" ? "✓ 2 Months FREE applied" : "Switch to Annual — Get 2 Months FREE"}
        </p>
      </div>
    </div>
  );
}

function Feature({ ok, text, accent, onDark }: { ok: boolean; text: string; accent?: string; onDark?: boolean }) {
  const th = useTheme();
  const isDay = th.mode === "day";

  const activeText   = onDark ? "#FFFFFF" : (isDay ? "#1A1200" : "#FFFFFF");
  const inactiveText = onDark ? "#555555" : (isDay ? "#8A7040" : "#444444");
  const crossColor   = onDark ? "#3A3A3A"  : (isDay ? "rgba(90,60,0,0.25)" : "#2A2A2A");

  return (
    <div className="flex items-start" style={{ gap: 12, marginBottom: 11 }}>
      {ok ? <Check size={14} color={accent ?? "#22C55E"} style={{ marginTop: 1, flexShrink: 0 }} /> : <X size={14} color={crossColor} style={{ marginTop: 1, flexShrink: 0 }} />}
      <span style={{ fontFamily: "Inter", fontSize: 13, lineHeight: 1.5, color: ok ? activeText : inactiveText, fontWeight: ok ? 600 : 400 }}>{text}</span>
    </div>
  );
}

// ── Plan Cards (Fully Themed for Light & Dark) ──────────────────
function StarterCard({ currentPlan }: { currentPlan: string }) {
  const th = useTheme();
  const isDay = th.mode === "day";
  const isCurrent = currentPlan === "starter";

  const cardBg     = isDay ? "#FFFFFF" : "#111111";
  const cardBorder = isDay ? "rgba(139,105,20,0.30)" : "#2A2A2A";
  const titleColor = isDay ? "#0A0A00" : "#FFFFFF";

  return (
    <div style={{ background: cardBg, border: `1px solid ${cardBorder}`, borderRadius: 20, padding: 24, marginBottom: 16, boxShadow: isDay ? "0 2px 12px rgba(139,105,20,0.10)" : "none" }}>
      <div className="flex items-center justify-between">
        <h3 className="font-display" style={{ fontFamily: "'Georgia', serif", fontSize: 20, fontWeight: 700, color: titleColor }}>Starter</h3>
        {isCurrent && (
          <span style={{ background: "rgba(212,175,55,0.12)", border: "0.5px solid #D4AF37", color: isDay ? "#8B6914" : "#D4AF37", fontFamily: "Inter", fontSize: 10, borderRadius: 999, padding: "3px 10px", fontWeight: 700 }}>CURRENT PLAN</span>
        )}
      </div>
      <div className="flex items-baseline" style={{ marginTop: 12 }}>
        <span className="font-display" style={{ fontFamily: "'Georgia', serif", fontSize: 32, fontWeight: 700, color: titleColor }}>Free</span>
        <span style={{ fontFamily: "Inter", fontSize: 13, color: isDay ? "#A0865A" : "#A0A0A0", marginLeft: 8 }}>Forever</span>
      </div>
      <div style={{ height: 1, background: isDay ? "rgba(139,105,20,0.20)" : "#1A1A1A", margin: "16px 0" }} />

      <Feature ok text="Track up to 20 transactions/month" />
      <Feature ok text="2 active savings goals" />
      <Feature ok text="Monthly budget tracker (Food, Transport, etc.)" />
      <Feature ok text="MILIKI Wealth Score — view only (no breakdown)" />
      <Feature ok text="7-day cash flow chart" />
      <Feature ok text="Wealth Projector — 1-year horizon only" />
      <Feature ok text="Basic monthly PDF report" />
      <Feature ok text="MILIKI Rank: Starter" />
      <Feature ok text="MILIKI AI — 10 messages/month (preview)" />
      <Feature ok={false} text="MILIKI AI unlimited chat advisor" />
      <Feature ok={false} text="Full Wealth Score breakdown (all 6 axes)" />
      <Feature ok={false} text="5-year & 10-year wealth projections" />
      <Feature ok={false} text="Budget category spending alerts" />
      <Feature ok={false} text="AI-powered email wealth reports" />
      <Feature ok={false} text="Unlimited goals & transactions" />

      <button disabled style={{ width: "100%", height: 48, background: isDay ? "rgba(139,105,20,0.10)" : "#1A1A1A", border: `1px solid ${isDay ? "rgba(139,105,20,0.30)" : "#2A2A2A"}`, color: isDay ? "#7A6030" : "#555555", fontFamily: "Inter", fontSize: 13, fontWeight: 700, borderRadius: 12, cursor: "default", marginTop: 8 }}>
        {isCurrent ? "Your Current Plan" : "Start Free"}
      </button>
    </div>
  );
}

function WealthBuilderCard({ billing, onSelect, currentPlan }: { billing: Billing; onSelect: (price: number) => void; currentPlan: string }) {
  const th = useTheme();
  const isDay = th.mode === "day";
  const price = billing === "monthly" ? MONTHLY_PRICES.wealth_builder : ANNUAL_PRICES.wealth_builder;
  const accent = TIER_COLORS.wealth_builder;
  const isCurrent = currentPlan === "wealth_builder";

  return (
    <div style={{ background: isDay ? "#FFFFFF" : "#111111", border: `1.5px solid ${accent}${isDay ? "99" : "66"}`, borderRadius: 20, padding: 24, marginBottom: 16, boxShadow: isDay ? `0 2px 16px ${accent}18` : "none" }}>
      <div className="flex items-center justify-between">
        <h3 className="font-display" style={{ fontFamily: "'Georgia', serif", fontSize: 20, fontWeight: 700, color: isDay ? "#0A0A00" : "#FFFFFF" }}>Wealth Builder</h3>
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          {isCurrent && <span style={{ background: `${accent}18`, border: `0.5px solid ${accent}`, color: accent, fontFamily: "Inter", fontSize: 10, borderRadius: 999, padding: "3px 10px", fontWeight: 700 }}>CURRENT PLAN</span>}
          <Zap size={16} color={accent} />
        </div>
      </div>
      <div className="flex items-baseline" style={{ marginTop: 12 }}>
        <span className="font-display" style={{ fontFamily: "'Georgia', serif", fontSize: 32, fontWeight: 700, color: accent }}>KES {price.toLocaleString()}</span>
        <span style={{ fontFamily: "Inter", fontSize: 13, color: isDay ? "#5C4A1E" : "#A0A0A0", marginLeft: 6 }}>/{billing === "monthly" ? "month" : "year"}</span>
      </div>
      {billing === "annually" && <p style={{ fontFamily: "Inter", fontSize: 11, color: "#16A34A", marginTop: 4, fontWeight: 700 }}>2 months FREE — saving KES {(MONTHLY_PRICES.wealth_builder * 2).toLocaleString()}</p>}
      <div style={{ height: 1, background: isDay ? `${accent}40` : `${accent}25`, margin: "16px 0" }} />

      <Feature ok text="Everything in Starter" accent={accent} />
      <Feature ok text="Track up to 50 transactions/month" accent={accent} />
      <Feature ok text="5 active savings goals" accent={accent} />
      <Feature ok text="Wealth Projector — 5-year horizon" accent={accent} />
      <Feature ok text="Full Wealth Score breakdown (all 6 axes)" accent={accent} />
      <Feature ok text="Full monthly PDF report (all sections)" accent={accent} />
      <Feature ok text="MILIKI AI — 50 messages/month + wealth context" accent={accent} />
      <Feature ok text="MILIKI AI transaction limit warnings & nudges" accent={accent} />
      <Feature ok text="Budget category over-spend alerts" accent={accent} />
      <Feature ok text="MILIKI Rank: Wealth Builder" accent={accent} />
      <Feature ok={false} text="Unlimited goals & transactions" />
      <Feature ok={false} text="10-year wealth projections" />
      <Feature ok={false} text="MILIKI AI unlimited messages" />
      <Feature ok={false} text="AI-powered email wealth reports" />
      <Feature ok={false} text="Portfolio tracking via MILIKI AI" />

      <button onClick={() => !isCurrent && onSelect(price)} disabled={isCurrent} style={{ width: "100%", height: 52, background: isCurrent ? (isDay ? `${accent}22` : `${accent}33`) : `linear-gradient(135deg, ${accent}, #8B6010)`, color: isCurrent ? accent : "#000000", border: isCurrent ? `1px solid ${accent}` : "none", fontFamily: "Inter", fontSize: 14, fontWeight: 700, borderRadius: 12, marginTop: 10, cursor: isCurrent ? "default" : "pointer" }}>
        {isCurrent ? "Your Current Plan" : "Unlock Wealth Builder"}
      </button>
    </div>
  );
}

function FinancialFreeCard({ billing, onSelect, currentPlan }: { billing: Billing; onSelect: (price: number) => void; currentPlan: string }) {
  const th = useTheme();
  const isDay = th.mode === "day";
  const price = billing === "monthly" ? MONTHLY_PRICES.financial_free : ANNUAL_PRICES.financial_free;
  const accent = TIER_COLORS.financial_free;
  const isCurrent = currentPlan === "financial_free";

  const cardBg = isDay ? "linear-gradient(150deg, #FFFDF5, #FFF8E0, #FFFFFF)" : "linear-gradient(150deg, #201C02, #111111, #0A0A00)";
  const borderColor = isDay ? `${accent}99` : `${accent}`;
  const textColor = isDay ? "#1A1400" : "#FFFFFF";
  const subTextColor = isDay ? "#6B5A2A" : "#B0B0B0";

  return (
    <>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "center", marginBottom: -14, zIndex: 2, position: "relative" }}>
        <div style={{ background: `linear-gradient(135deg, ${accent}, #A8860C)`, borderRadius: 999, padding: "5px 18px", fontFamily: "Inter", fontSize: 11, fontWeight: 800, color: "#000000", letterSpacing: 1, boxShadow: `0 4px 20px ${accent}66` }}>MOST POPULAR · BEST VALUE</div>
      </div>
      <div style={{ background: cardBg, border: `2px solid ${borderColor}`, borderRadius: 22, padding: "28px 24px 24px", marginBottom: 16, position: "relative", boxShadow: isDay ? `0 0 40px ${accent}18, 0 8px 32px rgba(0,0,0,0.05)` : `0 0 40px ${accent}30, 0 8px 32px rgba(0,0,0,0.7)` }}>
        <style>{`@keyframes ff-shimmer { 0% { transform: translateX(-130%) skewX(-12deg); } 100% { transform: translateX(230%) skewX(-12deg); } }`}</style>
        <div style={{ position: "absolute", inset: 0, overflow: "hidden", pointerEvents: "none", borderRadius: 22 }}>
          <div style={{ position: "absolute", top: 0, bottom: 0, width: "35%", background: `linear-gradient(90deg, transparent, ${accent}${isDay ? "15" : "18"}, transparent)`, animation: "ff-shimmer 3.5s ease-in-out infinite" }} />
        </div>
        <div className="flex items-center justify-between">
          <h3 className="font-display" style={{ fontFamily: "'Georgia', serif", fontSize: 22, fontWeight: 700, color: textColor }}>Financial Free</h3>
          <Crown size={20} color={accent} />
        </div>
        <div className="flex items-baseline" style={{ marginTop: 14 }}>
          <span className="font-display" style={{ fontFamily: "'Georgia', serif", fontSize: 34, fontWeight: 700, color: accent }}>KES {price.toLocaleString()}</span>
          <span style={{ fontFamily: "Inter", fontSize: 13, color: subTextColor, marginLeft: 6 }}>/{billing === "monthly" ? "month" : "year"}</span>
        </div>
        {billing === "annually" && <p style={{ fontFamily: "Inter", fontSize: 11, color: "#16A34A", marginTop: 4, fontWeight: 700 }}>2 months FREE — saving KES {(MONTHLY_PRICES.financial_free * 2).toLocaleString()}</p>}
        <div style={{ background: `${accent}18`, border: `1px solid ${accent}44`, borderRadius: 10, padding: "10px 14px", marginTop: 14 }}>
          <p style={{ fontFamily: "Inter", fontSize: 12, color: isDay ? "#8B6914" : "#E8C96A", lineHeight: 1.6, fontWeight: 500 }}>Only KES {(MONTHLY_PRICES.financial_free - MONTHLY_PRICES.wealth_builder).toLocaleString()} more than Wealth Builder — unlocks unlimited MILIKI AI, 10-year projections, AI email reports, and zero caps on goals or transactions.</p>
        </div>
        <div style={{ height: 1, background: `${accent}35`, margin: "18px 0" }} />
        <Feature ok text="Everything in Wealth Builder" accent={accent} onDark={!isDay} />
        <Feature ok text="Unlimited active goals — no caps, ever" accent={accent} onDark={!isDay} />
        <Feature ok text="Unlimited transactions — full financial clarity" accent={accent} onDark={!isDay} />
        <Feature ok text="Wealth Projector — full 10-year horizon" accent={accent} onDark={!isDay} />
        <Feature ok text="MILIKI AI — unlimited messages, always on" accent={accent} onDark={!isDay} />
        <Feature ok text="MILIKI AI knows your plan, goals, budgets & wealth score" accent={accent} onDark={!isDay} />
        <Feature ok text="MILIKI AI portfolio tracking & NSE scenario planning" accent={accent} onDark={!isDay} />
        <Feature ok text="AI-powered email wealth reports (reports@vtecgroup.co.ke)" accent={accent} onDark={!isDay} />
        <Feature ok text="Full Wealth Score breakdown + AI improvement roadmap" accent={accent} onDark={!isDay} />
        <Feature ok text="Full monthly PDF report (all 5 sections)" accent={accent} onDark={!isDay} />
        <Feature ok text="MILIKI AI proactive alerts — over-budget, low savings, goal drift" accent={accent} onDark={!isDay} />
        <Feature ok text="MILIKI Rank: Financial Free (Elite)" accent={accent} onDark={!isDay} />

        <button onClick={() => !isCurrent && onSelect(price)} disabled={isCurrent} style={{ width: "100%", height: 54, marginTop: 12, background: isCurrent ? `${accent}33` : `linear-gradient(135deg, ${accent}, #A8860C)`, color: isCurrent ? accent : "#000000", border: isCurrent ? `1px solid ${accent}` : "none", fontFamily: "Inter", fontSize: 15, fontWeight: 800, borderRadius: 14, cursor: isCurrent ? "default" : "pointer", letterSpacing: 0.3 }}>
          {isCurrent ? "Your Current Plan" : "Become Financial Free"}
        </button>
      </div>
    </>
  );
}

function TrustSection() {
  const th = useTheme();
  const isDay = th.mode === "day";

  return (
    <div className="flex flex-col items-center text-center" style={{ marginTop: 8, padding: "0 20px 48px" }}>
      <div className="flex items-center justify-center" style={{ gap: 24 }}>
        {[{ Icon: Shield, label: "Secure" }, { Icon: Lock, label: "Private" }, { Icon: RefreshCw, label: "Cancel Anytime" }].map((p) => (
          <div key={p.label} className="flex items-center" style={{ gap: 6 }}>
            <p.Icon size={15} color={th.gold} />
            <span style={{ fontFamily: "Inter", fontSize: 11, fontWeight: 600, color: isDay ? "#5C4A1E" : "#888888" }}>{p.label}</span>
          </div>
        ))}
      </div>
      <p style={{ fontFamily: "Inter", fontSize: 11, color: isDay ? "#7A6030" : "#444444", lineHeight: 1.6, marginTop: 12, maxWidth: 280 }}>Payments processed securely via M-Pesa. Cancel any time. MILIKI AI features activate the moment your plan is confirmed.</p>
    </div>
  );
}

type ConfettiPiece = { id: number; left: number; delay: number; duration: number; color: string; size: number; rotate: number };
type FireworkBurst = { id: number; left: number; top: number; delay: number; color: string };

function useCelebrationParticles(colors: string[], active: boolean) {
  return useMemo(() => {
    if (!active) return { confetti: [] as ConfettiPiece[], fireworks: [] as FireworkBurst[] };
    const confetti: ConfettiPiece[] = Array.from({ length: 46 }).map((_, i) => ({
      id: i, left: Math.random() * 100, delay: Math.random() * 0.6,
      duration: 2.4 + Math.random() * 1.6, color: colors[i % colors.length],
      size: 6 + Math.random() * 6, rotate: Math.random() * 360,
    }));
    const fireworks: FireworkBurst[] = Array.from({ length: 5 }).map((_, i) => ({
      id: i, left: 15 + Math.random() * 70, top: 10 + Math.random() * 45,
      delay: i * 0.35 + Math.random() * 0.2, color: colors[i % colors.length],
    }));
    return { confetti, fireworks };
  }, [colors, active]);
}

export function CelebrationModal({ planKey, onDone }: { planKey: string | null; onDone: () => void }) {
  const meta = planKey ? TIER_META[planKey] : null;
  const { confetti, fireworks } = useCelebrationParticles(meta?.confettiColors ?? [], !!meta);
  const th = useTheme();
  const isDay = th.mode === "day";

  if (!meta) return null;
  const Icon = meta.icon;

  const modalBg = isDay ? "linear-gradient(160deg, #FFFDF5, #FFF8E0)" : "linear-gradient(160deg, #1C1A00, #0A0A0A)";
  const modalBorder = isDay ? `${meta.confettiColors[0]}99` : `${meta.confettiColors[0]}`;
  const textColor = isDay ? "#1A1400" : "#FFFFFF";
  const subColor = isDay ? "#6B5A2A" : "#B0B0B0";

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center px-5" style={{ background: "rgba(0,0,0,0.88)", backdropFilter: "blur(6px)" }}>
      <style>{`
        @keyframes miliki-confetti-fall { 0% { transform: translateY(-10vh) rotate(0deg); opacity: 0; } 8% { opacity: 1; } 100% { transform: translateY(110vh) rotate(540deg); opacity: 0.9; } }
        @keyframes miliki-firework-burst { 0% { transform: scale(0); opacity: 0; } 25% { transform: scale(1); opacity: 1; } 100% { transform: scale(2.6); opacity: 0; } }
      `}</style>
      <div className="fixed inset-0 pointer-events-none overflow-hidden">
        {confetti.map((c) => <span key={c.id} style={{ position: "absolute", top: 0, left: `${c.left}%`, width: c.size, height: c.size * 0.4, background: c.color, borderRadius: 2, opacity: 0, animation: `miliki-confetti-fall ${c.duration}s ease-in ${c.delay}s forwards`, transform: `rotate(${c.rotate}deg)` }} />)}
        {fireworks.map((f) => <span key={f.id} style={{ position: "absolute", left: `${f.left}%`, top: `${f.top}%`, width: 90, height: 90, borderRadius: "50%", background: `radial-gradient(circle, ${f.color}AA 0%, ${f.color}00 70%)`, opacity: 0, animation: `miliki-firework-burst 1.1s ease-out ${f.delay}s forwards` }} />)}
      </div>
      <div style={{ position: "relative", width: "100%", maxWidth: 340, background: modalBg, border: `1.5px solid ${modalBorder}`, borderRadius: 24, padding: "32px 24px 24px", boxShadow: `0 0 60px ${meta.confettiColors[0]}33`, animation: "sub-status-pop 0.5s cubic-bezier(0.34,1.56,0.64,1) forwards", overflow: "hidden", textAlign: "center" }}>
        <div style={{ position: "absolute", inset: 0, overflow: "hidden", pointerEvents: "none" }}><div style={{ position: "absolute", top: 0, bottom: 0, width: "40%", background: "linear-gradient(90deg, transparent, rgba(255,255,255,0.08), transparent)", animation: "sub-shimmer 2.6s ease-in-out infinite" }} /></div>
        <div className="flex items-center justify-center" style={{ width: 64, height: 64, borderRadius: "50%", margin: "0 auto", background: `linear-gradient(135deg, ${meta.confettiColors[0]}, #0A0A0A)`, border: `1px solid ${meta.confettiColors[0]}` }}><Icon size={28} color="#FFFFFF" /></div>
        <p style={{ fontFamily: "Inter", fontSize: 10, letterSpacing: 3, color: meta.confettiColors[0], marginTop: 16 }}>STATUS UNLOCKED</p>
        <h2 className="font-display" style={{ fontFamily: "'Georgia', serif", fontSize: 24, fontWeight: 700, marginTop: 6, lineHeight: 1.25, color: textColor }}>{meta.headline}</h2>
        <p style={{ fontFamily: "Inter", fontSize: 13, color: subColor, lineHeight: 1.6, marginTop: 10 }}>{meta.sub}</p>
        <span style={{ display: "inline-flex", alignItems: "center", gap: 6, marginTop: 18, background: `${meta.confettiColors[0]}18`, border: `1px solid ${meta.confettiColors[0]}55`, color: meta.confettiColors[0], fontFamily: "Inter", fontSize: 11, fontWeight: 700, borderRadius: 999, padding: "6px 14px", letterSpacing: 0.5 }}><PartyPopper size={13} /> {meta.statusLabel}</span>
        <button onClick={onDone} style={{ width: "100%", height: 50, marginTop: 24, background: `linear-gradient(135deg, ${meta.confettiColors[0]}, #8B6010)`, color: "#000000", border: "none", borderRadius: 12, fontFamily: "Inter", fontSize: 14, fontWeight: 700, cursor: "pointer" }}>Enter MILIKI as {meta.statusLabel.split(" ")[0]}</button>
      </div>
    </div>
  );
}

// ── Poll Supabase until the profile plan matches expected ──────
const POLL_INTERVAL_MS = 3000;
const POLL_MAX_ATTEMPTS = 20; // 60 seconds total

async function pollForPlanUpgrade(
  expectedPlan: string,
  onSuccess: (plan: string) => void,
  onTimeout: () => void,
): Promise<() => void> {
  let attempts = 0;
  let stopped = false;

  const tick = async () => {
    if (stopped) return;
    attempts++;

    const { data: { user } } = await supabase.auth.getUser();
    if (!user || stopped) return;

    const { data: profile } = await supabase
      .from("profiles")
      .select("plan")
      .eq("id", user.id)
      .single();

    if (profile?.plan === expectedPlan) {
      if (!stopped) onSuccess(expectedPlan);
      return;
    }

    if (attempts >= POLL_MAX_ATTEMPTS) {
      if (!stopped) onTimeout();
      return;
    }

    setTimeout(tick, POLL_INTERVAL_MS);
  };

  setTimeout(tick, POLL_INTERVAL_MS);
  return () => { stopped = true; };
}

// ── PREMIUM CHECKOUT MODAL (Fully themed Light & Dark) ─────────
function PremiumCheckoutModal({
  plan,
  billing,
  onClose,
  onUpgradeConfirmed,
}: {
  plan: { name: string; price: number } | null;
  billing: Billing;
  onClose: () => void;
  onUpgradeConfirmed: (planKey: string) => void;
}) {
  const [phone, setPhone]             = useState("");
  const [isProcessing, setIsProcessing] = useState(false);
  const [stkSent, setStkSent]         = useState(false);
  const stopPollRef                   = useRef<(() => void) | null>(null);
  const th = useTheme();
  const isDay = th.mode === "day";

  useEffect(() => {
    return () => { stopPollRef.current?.(); };
  }, []);

  if (!plan) return null;

  const planKey = plan.name.toLowerCase().replace(/\s+/g, "_");

  const handlePay = async () => {
    let cleanedPhone = phone.replace(/[^0-9]/g, "");
    if (cleanedPhone.startsWith("0")) {
      cleanedPhone = "254" + cleanedPhone.slice(1);
    } else if (cleanedPhone.startsWith("7") || cleanedPhone.startsWith("1")) {
      cleanedPhone = "254" + cleanedPhone;
    }

    if (cleanedPhone.length !== 12) {
      notify.warning("Please enter a valid Kenyan phone number (e.g., 0712... or 2547...)");
      return;
    }

    setIsProcessing(true);

    try {
      const { data: sessionData, error: sessionError } = await supabase.auth.getSession();
      if (sessionError || !sessionData.session) {
        notify.warning("Session expired. Please sign in again.");
        setIsProcessing(false);
        return;
      }

      const res = await fetch(`${import.meta.env.VITE_SUPABASE_URL}/functions/v1/mpesa-stk`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${sessionData.session.access_token}`,
          "apikey": import.meta.env.VITE_SUPABASE_ANON_KEY 
        },
        body: JSON.stringify({ phone: cleanedPhone, amount: plan.price, planKey }),
      });

      let data;
      try {
        data = await res.json();
      } catch (e) {
        throw new Error("Invalid response from payment gateway. Please try again.");
      }

      if (!res.ok || !data?.success) {
        notify.warning(data?.message || data?.error || "Could not initiate payment. Please try again.");
        setIsProcessing(false);
        return;
      }

      notify.success("STK Push sent! Enter your M-Pesa PIN to confirm.");
      setStkSent(true);
      setIsProcessing(false);

      const stopPoll = await pollForPlanUpgrade(
        planKey,
        (upgradedPlan) => {
          onUpgradeConfirmed(upgradedPlan);
        },
        () => {
          notify.info("Payment pending. Your plan will upgrade automatically once confirmed.");
          setStkSent(false);
        },
      );
      stopPollRef.current = stopPoll;

    } catch (err: any) {
      console.error("Payment Error:", err);
      notify.warning("Network error. Please check your connection and try again.");
      setIsProcessing(false);
    }
  };

  // THEME ADAPTIVE STYLES
  const modalBg = isDay
    ? "linear-gradient(145deg, #FFFDF5 0%, #FDF6E0 60%, #FFFFFF 100%)"
    : "linear-gradient(145deg, #1C1A00 0%, #1A1200 40%, #0D0C00 100%)";
  
  const modalBorder = isDay ? "rgba(139,105,20,0.4)" : "rgba(212,175,55,0.4)";
  
  const modalShadow = isDay
    ? "0 16px 40px -8px rgba(139,105,20,0.25), inset 0 1px 0 rgba(139,105,20,0.2)"
    : "0 16px 40px -8px rgba(212,175,55,0.25), inset 0 1px 0 rgba(212,175,55,0.2)";

  const titleColor = isDay ? "#1A1400" : "#FFFFFF";
  const bodyColor = isDay ? "#6B5A2A" : "#A0A0A0";
  const inputBg = isDay ? "#FFFFFF" : "#161616";
  const inputBorder = isDay ? "rgba(139,105,20,0.2)" : "rgba(255,255,255,0.05)";
  const buttonBg = isDay ? "linear-gradient(135deg, #D4AF37, #A8860C)" : "linear-gradient(135deg, #D4AF37, #A8860C)"; // Gold stays golden
  const goldAccent = isDay ? "#8B6914" : "#D4AF37";

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-md px-4">
      <style>{SUB_ANIMATIONS}</style>
      <div
        className="w-full max-w-[380px] rounded-2xl p-5 relative border shadow-2xl overflow-hidden flex flex-col"
        style={{ 
          background: modalBg,
          borderColor: modalBorder,
          boxShadow: modalShadow,
          animation: "sub-status-pop 0.4s cubic-bezier(0.34,1.56,0.64,1) forwards"
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <CheckoutBubbles isDay={isDay} />

        <button onClick={onClose} className="absolute top-4 right-4 cursor-pointer z-20" style={{ background: "none", border: "none", color: bodyColor }}>
          <X size={18} />
        </button>

        <div className="flex items-center justify-between mb-4 pr-6" style={{ position: "relative", zIndex: 1 }}>
          <span className="text-xs font-bold tracking-wider uppercase" style={{ color: bodyColor }}>Secure Checkout</span>
          <span className="text-[10px] font-bold tracking-widest" style={{ color: goldAccent }}>secures your data</span>
        </div>

        <div className="rounded-xl p-3.5 mb-5 border flex items-center justify-between relative" style={{ zIndex: 1, background: isDay ? "rgba(212,175,55,0.06)" : "rgba(255,255,255,0.04)", borderColor: isDay ? "rgba(139,105,20,0.2)" : "rgba(212,175,55,0.2)" }}>
          <div>
            <h4 className="text-base font-bold" style={{ fontFamily: "'Georgia', serif", color: titleColor }}>{plan.name}</h4>
            <p className="text-[11px]" style={{ color: bodyColor }}>Billed {billing === "monthly" ? "monthly" : "annually"}</p>
          </div>
          <span className="text-xl font-extrabold" style={{ fontFamily: "'Georgia', serif", color: goldAccent }}>KES {plan.price.toLocaleString()}</span>
        </div>

        {/* Premium Trust Banner */}
        <div className="flex flex-col gap-2 mb-5 relative" style={{ zIndex: 1 }}>
          <span className="text-[10px] font-bold uppercase tracking-widest px-1" style={{ color: bodyColor }}>Secured payment rail</span>
          <div className="flex items-center gap-3 p-3 rounded-xl border" style={{ background: isDay ? "rgba(255,255,255,0.4)" : "rgba(255,255,255,0.02)", borderColor: isDay ? "rgba(139,105,20,0.15)" : "rgba(212,175,55,0.15)" }}>
            {/* Safaricom */}
            <div className="w-9 h-9 rounded-full overflow-hidden bg-white flex-shrink-0">
               <img src="/safaricom-logo.jpg" alt="Safaricom" className="w-full h-full object-cover" />
            </div>
            {/* M-Pesa */}
            <div className="w-9 h-9 rounded-full overflow-hidden bg-white flex-shrink-0">
               <img src="/mpesa-logo.jpg" alt="M-Pesa" className="w-full h-full object-cover" />
            </div>
            {/* Divider */}
            <div className="h-5 w-[1px] mx-0.5" style={{ background: isDay ? "rgba(0,0,0,0.1)" : "rgba(255,255,255,0.1)" }}></div>
            {/* SmartPay Pesa */}
            <div className="w-9 h-9 rounded-xl overflow-hidden bg-[#5E42F5] flex-shrink-0 flex items-center justify-center">
               <img src="/smartpay-logo.jpg" alt="SmartPay Pesa" className="w-full h-full object-cover" />
            </div>
            <div className="flex flex-col ml-1">
              <span className="text-xs font-bold leading-tight" style={{ color: titleColor }}>SmartPay</span>
              <span className="text-[9px] tracking-wider uppercase font-bold" style={{ color: goldAccent }}>Gateway</span>
            </div>
          </div>
        </div>

        {!stkSent ? (
          <div className="flex flex-col gap-2.5 my-1 relative" style={{ zIndex: 1 }}>
            <div>
              <label className="text-[11px] block mb-1" style={{ color: bodyColor }}>M-Pesa Phone Number</label>
              <div className="flex items-center rounded-xl overflow-hidden">
                <div className="h-12 px-3.5 flex items-center justify-center text-gray-400 font-bold text-xs border border-r-0" style={{ background: inputBg, borderColor: inputBorder }}>+254</div>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="712345678"
                  className="w-full h-12 border px-3.5 text-sm font-mono focus:outline-none focus:ring-1 transition-all"
                  style={{ background: inputBg, borderColor: inputBorder, color: titleColor, focusBorderColor: goldAccent }}
                />
              </div>
            </div>
            <button
              onClick={handlePay}
              disabled={isProcessing}
              className="w-full text-black font-extrabold py-3.5 rounded-xl mt-1 flex items-center justify-center gap-2 transition-all"
              style={{ background: isProcessing ? "rgba(212,175,55,0.5)" : buttonBg, cursor: isProcessing ? "not-allowed" : "pointer", border: "none", boxShadow: isProcessing ? "none" : "0 4px 20px rgba(212,175,55,0.4)", animation: isProcessing ? "none" : "sub-glow-pulse 3s ease-in-out infinite" }}
            >
              {isProcessing
                ? <><Loader2 size={16} className="animate-spin" /> Processing...</>
                : <><Lock size={14} className="text-black flex-shrink-0" /> Pay KES {plan.price.toLocaleString()}</>}
            </button>
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center gap-3 py-5 my-1 relative" style={{ zIndex: 1 }}>
            <Loader2 size={28} color={goldAccent} className="animate-spin" style={{ animation: "sub-glow-pulse 3s ease-in-out infinite" }} />
            <p className="text-sm font-bold text-center" style={{ color: titleColor }}>Waiting for your M-Pesa PIN…</p>
            <p className="text-[11px] text-center leading-relaxed" style={{ color: bodyColor }}>
              Check your phone and enter your PIN.<br />Your plan upgrades the moment payment clears.
            </p>
            <button
              onClick={() => setStkSent(false)}
              className="text-[11px] underline mt-1"
              style={{ background: "none", border: "none", cursor: "pointer", color: bodyColor }}
            >
              Didn't receive it? Try again
            </button>
          </div>
        )}

        <div className="mt-5 p-3 rounded-xl flex items-start gap-2.5 relative" style={{ zIndex: 1, background: isDay ? "rgba(212,175,55,0.08)" : "rgba(212,175,55,0.05)", border: `1px solid ${isDay ? "rgba(139,105,20,0.2)" : "rgba(212,175,55,0.2)"}` }}>
          <AlertCircle size={15} className="flex-shrink-0 mt-0.5" style={{ color: goldAccent }} />
          <p className="text-[11px] leading-relaxed" style={{ color: bodyColor }}>
            You'll receive an M-Pesa STK Push prompt on your phone. Enter your PIN to confirm the upgrade instantly.
          </p>
        </div>
      </div>
    </div>
  );
}

// ── Root screen ────────────────────────────────────────────────
export function SubscriptionScreen() {
  const navigate = useNavigate();
  const th = useTheme();
  const [billing, setBilling]             = useState<Billing>("monthly");
  const [selectedPlan, setSelectedPlan]   = useState<{ name: string; price: number } | null>(null);
  const [celebratingPlan, setCelebratingPlan] = useState<string | null>(null);
  const { data: profile }                 = useProfile();
  const currentPlan                       = profile?.plan ?? "starter";

  // Check for a celebration queued by another screen (e.g. deep-link redirect)
  useEffect(() => {
    const pending = consumePendingCelebration();
    if (pending) setCelebratingPlan(pending);
  }, []);

  function handleUpgradeConfirmed(planKey: string) {
    setSelectedPlan(null);
    setCelebratingPlan(planKey);
  }

  return (
    <div
      className="flex flex-col h-[100dvh] overflow-y-auto animate-fade-in relative"
      style={{ background: th.pageBg, transition: "background 0.3s ease" }}
    >
      <Header />
      <Hero currentPlan={currentPlan} />
      <BillingToggle value={billing} onChange={setBilling} />
      <div style={{ padding: "20px 20px 0" }}>
        <StarterCard currentPlan={currentPlan} />
        <WealthBuilderCard
          billing={billing}
          onSelect={(price) => setSelectedPlan({ name: "Wealth Builder", price })}
          currentPlan={currentPlan}
        />
        <FinancialFreeCard
          billing={billing}
          onSelect={(price) => setSelectedPlan({ name: "Financial Free", price })}
          currentPlan={currentPlan}
        />
      </div>
      <TrustSection />

      <PremiumCheckoutModal
        plan={selectedPlan}
        billing={billing}
        onClose={() => setSelectedPlan(null)}
        onUpgradeConfirmed={handleUpgradeConfirmed}
      />

      <CelebrationModal
        planKey={celebratingPlan}
        onDone={() => { setCelebratingPlan(null); navigate({ to: "/profile" }); }}
      />
    </div>
  );
}