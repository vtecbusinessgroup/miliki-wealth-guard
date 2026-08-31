import { useState, useEffect, useRef, useMemo } from "react";
import { useNavigate } from "@tanstack/react-router";
import { toast } from "sonner";
import {
  ChevronLeft, Crown, Check, X, Shield, Lock,
  RefreshCw, AlertCircle, Smartphone, Phone, CreditCard,
  Building2, Hexagon, Zap, PartyPopper, Gift, Loader2,
  KeyRound, CheckCircle2, ChevronDown, ChevronUp,
} from "lucide-react";
import { useProfile } from "@/hooks/useMilikiData";
import { useSubscription } from "@/hooks/useSubscription";
import { supabase } from "@/integrations/supabase/client";
import { notify } from "@/lib/notify";
import { useTheme } from "@/hooks/useTheme";

type Billing = "monthly" | "annually";
type PaymentMethod = "mpesa" | "airtel" | "visa" | "bank" | "binance";
type CheckoutTab = "stk" | "manual";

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
    txLimit:           100,
    forecastYears:      1,
    emailReports:      false,
    portfolioTracking: false,
  },
  wealth_builder: {
    milikiAiMessages:  50,
    goalLimit:          5,
    txLimit:           200,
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

// ────────────────────────────────────────────────────────────────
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
    starter:        "Starter",
    trial:          "Trial Rank (14-Day)",
    wealth_builder: "Wealth Builder",
    financial_free: "Financial Free",
  } as Record<string, string>)[currentPlan] ?? "Starter";

  return (
    <div style={{
      background: "linear-gradient(135deg, #1A1A0A, #0A0A0A)",
      borderBottom: "1px solid rgba(212,175,55,0.2)",
      padding: "28px 20px",
    }} className="flex flex-col items-center text-center">
      <Crown size={34} color="#D4AF37" />
      <h2 className="font-display" style={{ fontSize: 26, fontWeight: 700, marginTop: 14, color: "#FFFFFF", lineHeight: 1.2 }}>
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
        background: active ? "linear-gradient(135deg, #D4AF37, #A8860C)" : "transparent",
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

function StarterCard({ currentPlan }: { currentPlan: string }) {
  const th = useTheme();
  const isDay = th.mode === "day";
  // During trial, storedPlan is 'starter' but we don't mark Starter as "current"
  // because the user is on Trial Rank. Only mark current when genuinely on starter.
  const isCurrent = currentPlan === "starter";

  const cardBg     = isDay ? "#FFFFFF" : "#111111";
  const cardBorder = isDay ? "rgba(139,105,20,0.30)" : "#2A2A2A";
  const titleColor = isDay ? "#0A0A00" : "#FFFFFF";

  return (
    <div style={{ background: cardBg, border: `1px solid ${cardBorder}`, borderRadius: 20, padding: 24, marginBottom: 16, boxShadow: isDay ? "0 2px 12px rgba(139,105,20,0.10)" : "none" }}>
      <div className="flex items-center justify-between">
        <h3 className="font-display" style={{ fontSize: 20, fontWeight: 700, color: titleColor }}>Starter</h3>
        {isCurrent && (
          <span style={{ background: "rgba(212,175,55,0.12)", border: "0.5px solid #D4AF37", color: BRAND_GOLD, fontFamily: "Inter", fontSize: 10, borderRadius: 999, padding: "3px 10px", fontWeight: 700 }}>CURRENT PLAN</span>
        )}
      </div>
      <div className="flex items-baseline" style={{ marginTop: 12 }}>
        <span className="font-display" style={{ fontSize: 32, fontWeight: 700, color: titleColor }}>Free</span>
        <span style={{ fontFamily: "Inter", fontSize: 13, color: "#A0A0A0", marginLeft: 8 }}>Forever</span>
      </div>
      <div style={{ height: 1, background: isDay ? "rgba(139,105,20,0.20)" : "#1A1A1A", margin: "16px 0" }} />

      <Feature ok text="Track up to 100 transactions/month" />
      <Feature ok text="M-Pesa SMS import — up to 100 transactions/month" />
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
        <h3 className="font-display" style={{ fontSize: 20, fontWeight: 700, color: isDay ? "#0A0A00" : "#FFFFFF" }}>Wealth Builder</h3>
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          {isCurrent && <span style={{ background: `${accent}18`, border: `0.5px solid ${accent}`, color: accent, fontFamily: "Inter", fontSize: 10, borderRadius: 999, padding: "3px 10px", fontWeight: 700 }}>CURRENT PLAN</span>}
          <Zap size={16} color={accent} />
        </div>
      </div>
      <div className="flex items-baseline" style={{ marginTop: 12 }}>
        <span className="font-display" style={{ fontSize: 32, fontWeight: 700, color: accent }}>KES {price.toLocaleString()}</span>
        <span style={{ fontFamily: "Inter", fontSize: 13, color: isDay ? "#5C4A1E" : "#A0A0A0", marginLeft: 6 }}>/{billing === "monthly" ? "month" : "year"}</span>
      </div>
      {billing === "annually" && <p style={{ fontFamily: "Inter", fontSize: 11, color: "#16A34A", marginTop: 4, fontWeight: 700 }}>2 months FREE — saving KES {(MONTHLY_PRICES.wealth_builder * 2).toLocaleString()}</p>}
      <div style={{ height: 1, background: isDay ? `${accent}40` : `${accent}25`, margin: "16px 0" }} />

      <Feature ok text="Everything in Starter" accent={accent} />
      <Feature ok text="Track up to 200 transactions/month" accent={accent} />
      <Feature ok text="M-Pesa SMS import — up to 200 transactions/month" accent={accent} />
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
  const price = billing === "monthly" ? MONTHLY_PRICES.financial_free : ANNUAL_PRICES.financial_free;
  const accent = TIER_COLORS.financial_free;
  const isCurrent = currentPlan === "financial_free";

  return (
    <>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "center", marginBottom: -14, zIndex: 2, position: "relative" }}>
        <div style={{ background: `linear-gradient(135deg, ${accent}, #A8860C)`, borderRadius: 999, padding: "5px 18px", fontFamily: "Inter", fontSize: 11, fontWeight: 800, color: "#000000", letterSpacing: 1, boxShadow: `0 4px 20px ${accent}66` }}>MOST POPULAR · BEST VALUE</div>
      </div>
      <div style={{ background: "linear-gradient(150deg, #201C02, #111111, #0A0A00)", border: `2px solid ${accent}`, borderRadius: 22, padding: "28px 24px 24px", marginBottom: 16, position: "relative", boxShadow: `0 0 40px ${accent}30, 0 8px 32px rgba(0,0,0,0.7)` }}>
        <style>{`@keyframes ff-shimmer { 0% { transform: translateX(-130%) skewX(-12deg); } 100% { transform: translateX(230%) skewX(-12deg); } }`}</style>
        <div style={{ position: "absolute", inset: 0, overflow: "hidden", pointerEvents: "none", borderRadius: 22 }}>
          <div style={{ position: "absolute", top: 0, bottom: 0, width: "35%", background: `linear-gradient(90deg, transparent, ${accent}18, transparent)`, animation: "ff-shimmer 3.5s ease-in-out infinite" }} />
        </div>
        <div className="flex items-center justify-between">
          <h3 className="font-display" style={{ fontSize: 22, fontWeight: 700, color: "#FFFFFF" }}>Financial Free</h3>
          <Crown size={20} color={accent} />
        </div>
        <div className="flex items-baseline" style={{ marginTop: 14 }}>
          <span className="font-display" style={{ fontSize: 34, fontWeight: 700, color: accent }}>KES {price.toLocaleString()}</span>
          <span style={{ fontFamily: "Inter", fontSize: 13, color: "#B0B0B0", marginLeft: 6 }}>/{billing === "monthly" ? "month" : "year"}</span>
        </div>
        {billing === "annually" && <p style={{ fontFamily: "Inter", fontSize: 11, color: "#4ADE80", marginTop: 4, fontWeight: 700 }}>2 months FREE — saving KES {(MONTHLY_PRICES.financial_free * 2).toLocaleString()}</p>}
        <div style={{ background: `${accent}18`, border: `1px solid ${accent}44`, borderRadius: 10, padding: "10px 14px", marginTop: 14 }}>
          <p style={{ fontFamily: "Inter", fontSize: 12, color: "#E8C96A", lineHeight: 1.6, fontWeight: 500 }}>Only KES {(MONTHLY_PRICES.financial_free - MONTHLY_PRICES.wealth_builder).toLocaleString()} more than Wealth Builder — unlocks unlimited MILIKI AI, 10-year projections, AI email reports, and zero caps on goals or transactions.</p>
        </div>
        <div style={{ height: 1, background: `${accent}35`, margin: "18px 0" }} />
        <Feature ok text="Everything in Wealth Builder" accent={accent} onDark />
        <Feature ok text="Unlimited active goals — no caps, ever" accent={accent} onDark />
        <Feature ok text="Unlimited transactions — full financial clarity" accent={accent} onDark />
        <Feature ok text="M-Pesa SMS import — unlimited, forever" accent={accent} onDark />
        <Feature ok text="Wealth Projector — full 10-year horizon" accent={accent} onDark />
        <Feature ok text="MILIKI AI — unlimited messages, always on" accent={accent} onDark />
        <Feature ok text="MILIKI AI knows your plan, goals, budgets & wealth score" accent={accent} onDark />
        <Feature ok text="MILIKI AI portfolio tracking & NSE scenario planning" accent={accent} onDark />
        <Feature ok text="AI-powered email wealth reports (reports@vtecgroup.co.ke)" accent={accent} onDark />
        <Feature ok text="Full Wealth Score breakdown + AI improvement roadmap" accent={accent} onDark />
        <Feature ok text="Full monthly PDF report (all 5 sections)" accent={accent} onDark />
        <Feature ok text="MILIKI AI proactive alerts — over-budget, low savings, goal drift" accent={accent} onDark />
        <Feature ok text="MILIKI Rank: Financial Free (Elite)" accent={accent} onDark />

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
  if (!meta) return null;
  const Icon = meta.icon;

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center px-5" style={{ background: "rgba(0,0,0,0.88)", backdropFilter: "blur(6px)" }}>
      <style>{`
        @keyframes miliki-confetti-fall { 0% { transform: translateY(-10vh) rotate(0deg); opacity: 0; } 8% { opacity: 1; } 100% { transform: translateY(110vh) rotate(540deg); opacity: 0.9; } }
        @keyframes miliki-firework-burst { 0% { transform: scale(0); opacity: 0; } 25% { transform: scale(1); opacity: 1; } 100% { transform: scale(2.6); opacity: 0; } }
        @keyframes miliki-status-pop { 0% { transform: scale(0.7); opacity: 0; } 60% { transform: scale(1.06); opacity: 1; } 100% { transform: scale(1); opacity: 1; } }
        @keyframes miliki-shimmer-sweep { 0% { transform: translateX(-120%) skewX(-15deg); } 100% { transform: translateX(220%) skewX(-15deg); } }
      `}</style>
      <div className="fixed inset-0 pointer-events-none overflow-hidden">
        {confetti.map((c) => <span key={c.id} style={{ position: "absolute", top: 0, left: `${c.left}%`, width: c.size, height: c.size * 0.4, background: c.color, borderRadius: 2, opacity: 0, animation: `miliki-confetti-fall ${c.duration}s ease-in ${c.delay}s forwards`, transform: `rotate(${c.rotate}deg)` }} />)}
        {fireworks.map((f) => <span key={f.id} style={{ position: "absolute", left: `${f.left}%`, top: `${f.top}%`, width: 90, height: 90, borderRadius: "50%", background: `radial-gradient(circle, ${f.color}AA 0%, ${f.color}00 70%)`, opacity: 0, animation: `miliki-firework-burst 1.1s ease-out ${f.delay}s forwards` }} />)}
      </div>
      <div style={{ position: "relative", width: "100%", maxWidth: 340, background: "linear-gradient(160deg, #1C1A00, #0A0A0A)", border: `1.5px solid ${meta.confettiColors[0]}`, borderRadius: 24, padding: "32px 24px 24px", boxShadow: `0 0 60px ${meta.confettiColors[0]}33`, animation: "miliki-status-pop 0.5s cubic-bezier(0.34,1.56,0.64,1) forwards", overflow: "hidden", textAlign: "center" }}>
        <div style={{ position: "absolute", inset: 0, overflow: "hidden", pointerEvents: "none" }}><div style={{ position: "absolute", top: 0, bottom: 0, width: "40%", background: "linear-gradient(90deg, transparent, rgba(255,255,255,0.08), transparent)", animation: "miliki-shimmer-sweep 2.6s ease-in-out infinite" }} /></div>
        <div className="flex items-center justify-center" style={{ width: 64, height: 64, borderRadius: "50%", margin: "0 auto", background: `linear-gradient(135deg, ${meta.confettiColors[0]}, #0A0A0A)`, border: `1px solid ${meta.confettiColors[0]}` }}><Icon size={28} color="#FFFFFF" /></div>
        <p style={{ fontFamily: "Inter", fontSize: 10, letterSpacing: 3, color: meta.confettiColors[0], marginTop: 16 }}>STATUS UNLOCKED</p>
        <h2 className="font-display text-white" style={{ fontSize: 24, fontWeight: 700, marginTop: 6, lineHeight: 1.25 }}>{meta.headline}</h2>
        <p style={{ fontFamily: "Inter", fontSize: 13, color: "#B0B0B0", lineHeight: 1.6, marginTop: 10 }}>{meta.sub}</p>
        <span style={{ display: "inline-flex", alignItems: "center", gap: 6, marginTop: 18, background: `${meta.confettiColors[0]}18`, border: `1px solid ${meta.confettiColors[0]}55`, color: meta.confettiColors[0], fontFamily: "Inter", fontSize: 11, fontWeight: 700, borderRadius: 999, padding: "6px 14px", letterSpacing: 0.5 }}><PartyPopper size={13} /> {meta.statusLabel}</span>
        <button onClick={onDone} style={{ width: "100%", height: 50, marginTop: 24, background: `linear-gradient(135deg, ${meta.confettiColors[0]}, #8B6010)`, color: "#000000", border: "none", borderRadius: 12, fontFamily: "Inter", fontSize: 14, fontWeight: 700, cursor: "pointer" }}>Enter MILIKI as {meta.statusLabel.split(" ")[0]}</button>
      </div>
    </div>
  );
}

// ── Poll Supabase until the profile plan matches expected ──────
// FIX: Increased timeout from 60s → 2 min. SmartPay webhook delivery
// can take 60–90s after payment, so the old 20-attempt limit timed out
// before the DB was updated, leaving the user stuck on Starter.
const POLL_INTERVAL_MS  = 4000;  // 4s between checks
const POLL_MAX_ATTEMPTS = 30;    // 30 × 4s = 2 minutes total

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

    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user || stopped) return;

      // FIX: Also select subscription_active so both fields are confirmed
      // before we treat the upgrade as complete.
      const { data: profile } = await supabase
        .from("profiles")
        .select("plan, subscription_active")
        .eq("id", user.id)
        .single();

      console.log(`[poll ${attempts}/${POLL_MAX_ATTEMPTS}] plan=${profile?.plan}, active=${profile?.subscription_active}`);

      if (profile?.plan === expectedPlan && profile?.subscription_active === true) {
        if (!stopped) onSuccess(expectedPlan);
        return;
      }
    } catch (err) {
      // Network hiccup — don't burn an attempt, just retry
      console.warn("[poll] fetch error, will retry:", err);
      attempts--;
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

// ── Checkout modal ─────────────────────────────────────────────
// ── Checkout modal ─────────────────────────────────────────────
// ── Checkout modal ─────────────────────────────────────────────
// ── Checkout modal ─────────────────────────────────────────────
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
  const th                              = useTheme();
  const isDay                           = th.mode === "day";
  const [activeTab, setActiveTab]       = useState<CheckoutTab>("stk");
  const [phone, setPhone]               = useState("");
  const [isProcessing, setIsProcessing] = useState(false);
  const [stkSent, setStkSent]           = useState(false);
  const [phoneFocused, setPhoneFocused] = useState(false);
  const [mpesaCode, setMpesaCode]       = useState("");
  const [codeFocused, setCodeFocused]   = useState(false);
  const [isRedeeming, setIsRedeeming]   = useState(false);
  const [redeemDone, setRedeemDone]     = useState(false);
  const stopPollRef                     = useRef<(() => void) | null>(null);

  useEffect(() => { return () => { stopPollRef.current?.(); }; }, []);
  useEffect(() => {
    setActiveTab("stk"); setStkSent(false); setRedeemDone(false);
    setPhone(""); setMpesaCode("");
  }, [plan?.name]);

  if (!plan) return null;
  const planKey = plan.name.toLowerCase().replace(/\s+/g, "_");

  // ─────────────────────────────────────────────────────────────
  // THEME TOKENS
  // DAY  — mirrors AuthScreen exactly:
  //   Page bg:    #EDE0C4 (warm cream)
  //   Modal bg:   #EDE0C4 (same cream — modal IS the page)
  //   Cards:      #FFFFFF pure white with shadow (key AuthScreen signature)
  //   Text:       #0A0A00 near-black on white cards
  //   Gold:       #7A5C0A (dark olive, readable on white & cream)
  //   CTA:        #6B4F08 solid dark olive → white text (matches AuthScreen primary btn)
  //
  // NIGHT — rich dark gold card, unchanged from previous
  // ─────────────────────────────────────────────────────────────

  // Overlay & modal shell
  const OVERLAY    = isDay ? "rgba(60,40,0,0.45)"  : "rgba(0,0,0,0.82)";
  const MODAL_BG   = isDay ? "#EDE0C4"              : "linear-gradient(158deg,#1C1900 0%,#171400 48%,#0D0C00 100%)";
  const MODAL_BD   = isDay ? "rgba(122,92,10,0.30)" : "rgba(212,175,55,0.30)";
  const MODAL_SH   = isDay
    ? "0 -2px 32px rgba(122,92,10,0.12)"
    : "0 -4px 60px rgba(212,175,55,0.12), 0 0 0 1px rgba(212,175,55,0.18)";

  // Gold tones
  const GOLD       = isDay ? "#7A5C0A"              : "#D4AF37";
  const GOLD_DIM   = isDay ? "rgba(122,92,10,0.65)" : "rgba(212,175,55,0.60)";
  const GOLD_GLOW  = isDay ? "rgba(122,92,10,0.12)" : "rgba(212,175,55,0.14)";

  // Text — on the cream modal bg OR on white cards
  const TEXT_P     = isDay ? "#0A0A00"              : "#FFFFFF";       // primary — near black / white
  const TEXT_S     = isDay ? "#1A1200"              : "#E8E8E8";       // secondary on white cards
  const TEXT_M     = isDay ? "#5C4010"              : "#A0A0A0";       // muted
  const TEXT_H     = isDay ? "#8A6C30"              : "#505050";       // hint / disabled

  // Cards — AuthScreen uses pure white cards on cream bg
  const CARD_BG    = isDay ? "#FFFFFF"              : "rgba(255,255,255,0.05)";
  const CARD_BD    = isDay ? "rgba(0,0,0,0.06)"     : "rgba(255,255,255,0.08)";
  const CARD_SH    = isDay ? "0 2px 12px rgba(0,0,0,0.07)" : "none";

  // Input
  const INPUT_BG   = isDay ? "#FFFFFF"              : "rgba(255,255,255,0.06)";
  const INPUT_BD_I = isDay ? GOLD                   : "#D4AF37";       // focused border
  const INPUT_BD_N = isDay ? "rgba(0,0,0,0.12)"     : "rgba(255,255,255,0.10)"; // normal border
  const INPUT_PFX  = isDay ? "#F5F0E8"              : "rgba(255,255,255,0.04)"; // prefix bg

  // Divider
  const DIVIDER    = isDay ? "rgba(0,0,0,0.07)"     : "rgba(255,255,255,0.06)";

  // Section label
  const LABEL_C    = isDay ? "#8A6C30"              : "#585858";

  // CTA — AuthScreen primary button: solid dark olive, bold, white text
  const CTA_BG     = isDay
    ? "#6B4F08"
    : "linear-gradient(135deg,#D4AF37 0%,#B8920A 60%,#A8860C 100%)";
  const CTA_SH     = isDay
    ? "0 4px 18px rgba(107,79,8,0.28)"
    : "0 6px 28px rgba(212,175,55,0.28)";
  const CTA_CLR    = "#FFFFFF";

  // Tab active
  const TAB_ACT_BG = isDay ? "#6B4F08" : "linear-gradient(135deg,#D4AF37,#A8860C)";
  const TAB_ACT_CL = "#FFFFFF";

  // ── STK handler ──────────────────────────────────────────────
  const handlePay = async () => {
    let cleaned = phone.replace(/[^0-9]/g, "");
    if (cleaned.startsWith("0"))        cleaned = "254" + cleaned.slice(1);
    else if (cleaned.startsWith("7") || cleaned.startsWith("1")) cleaned = "254" + cleaned;
    if (cleaned.length !== 12) {
      notify.warning("Please enter a valid Kenyan phone number (e.g. 0712 345 678)");
      return;
    }
    setIsProcessing(true);
    try {
      const { data: sessionData, error: sessionError } = await supabase.auth.getSession();
      if (sessionError || !sessionData.session) {
        notify.warning("Session expired. Please sign in again."); setIsProcessing(false); return;
      }
      const res = await fetch(`${import.meta.env.VITE_SUPABASE_URL}/functions/v1/mpesa-stk`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${sessionData.session.access_token}`,
          "apikey": import.meta.env.VITE_SUPABASE_ANON_KEY,
        },
        body: JSON.stringify({ phone: cleaned, amount: plan.price, planKey }),
      });
      let data;
      try { data = await res.json(); } catch { throw new Error("Invalid response from gateway."); }
      if (!res.ok || !data?.success) {
        notify.warning(data?.message || data?.error || "Could not initiate payment. Please try again.");
        setIsProcessing(false); return;
      }
      notify.success("STK Push sent! Enter your M-Pesa PIN to confirm.");
      setStkSent(true); setIsProcessing(false);
      const stopPoll = await pollForPlanUpgrade(
        planKey,
        (upgradedPlan) => { onUpgradeConfirmed(upgradedPlan); },
        () => {
          // FIX: Give the user a clear next step instead of a vague "pending" message.
          // If they paid, their plan WILL upgrade once the webhook arrives —
          // they can also use Vault Code with their M-Pesa SMS code as a fallback.
          notify.warning(
            "Taking longer than usual. If M-Pesa confirmed payment, switch to 'Vault Code' and enter your transaction code for instant activation.",
            { duration: 8000 }
          );
          setStkSent(false);
        },
      );
      stopPollRef.current = stopPoll;
    } catch (err: any) {
      console.error("Payment Error:", err);
      notify.warning("Network error. Please check your connection.");
      setIsProcessing(false);
    }
  };

  // ── Vault Code handler ───────────────────────────────────────
  // When a user submits a Vault Code:
  //   1. Log it to manual_redemptions in Supabase
  //   2. Send an urgent email to support@vtecgroup.co.ke via Resend
  //      containing: MILIKI ID, first name, email, plan, amount, code
  const handleRedeem = async () => {
    const code = mpesaCode.trim().toUpperCase();
    if (code.length < 8) {
      notify.warning("Enter a valid M-Pesa transaction code (e.g. QJK7LM2N1P)"); return;
    }
    setIsRedeeming(true);
    try {
      const { data: { user }, error: userErr } = await supabase.auth.getUser();
      if (userErr || !user) {
        notify.warning("Session expired. Please sign in again."); setIsRedeeming(false); return;
      }

      // Fetch profile for MILIKI ID, first name, email
      const { data: profile } = await supabase
        .from("profiles")
        .select("miliki_id, full_name, email")
        .eq("id", user.id)
        .single();

      const milikiId  = profile?.miliki_id ?? "Unknown";
      const firstName = (profile?.full_name ?? "").split(" ")[0] || "User";
      const userEmail = profile?.email ?? user.email ?? "Unknown";

      // Step 1: Log to manual_redemptions
      const { error } = await supabase.from("manual_redemptions").insert({
        user_id: user.id, mpesa_code: code, plan_key: planKey, amount_paid: plan.price,
      });
      if (error) {
        if (error.code === "23505") notify.warning("This code was already submitted. Our team is reviewing it.");
        else { notify.warning("Could not submit. Please try again or contact support@vtecgroup.co.ke"); console.error(error); }
        setIsRedeeming(false); return;
      }

      // Step 2: Send urgent support email via backend
      // We call vault-notify edge function so the API key stays server-side
      try {
        const { data: sessionData } = await supabase.auth.getSession();
        await fetch(`${import.meta.env.VITE_SUPABASE_URL}/functions/v1/vault-notify`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${sessionData?.session?.access_token ?? ""}`,
            "apikey": import.meta.env.VITE_SUPABASE_ANON_KEY,
          },
          body: JSON.stringify({
            miliki_id:  milikiId,
            first_name: firstName,
            email:      userEmail,
            plan_name:  plan.name,
            amount:     plan.price,
            mpesa_code: code,
          }),
        });
      } catch {
        // Email failure is non-fatal — redemption is already logged
        console.warn("[vault] Could not send support notification email");
      }

      setRedeemDone(true); setIsRedeeming(false);
    } catch { notify.warning("Network error. Please check your connection."); setIsRedeeming(false); }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center sm:items-center"
      style={{ background: OVERLAY, backdropFilter: "blur(20px)", WebkitBackdropFilter: "blur(20px)" }}
      onClick={onClose}
    >
      <style>{`
        @keyframes co-up   { from{transform:translateY(40px);opacity:0} to{transform:translateY(0);opacity:1} }
        @keyframes co-shim { 0%{transform:translateX(-140%) skewX(-14deg)} 100%{transform:translateX(250%) skewX(-14deg)} }
        @keyframes co-ring { 0%,100%{box-shadow:0 0 0 0 rgba(34,197,94,0.55)} 55%{box-shadow:0 0 0 8px rgba(34,197,94,0)} }
        @keyframes co-spin { to{transform:rotate(360deg)} }
        @keyframes co-fade { from{opacity:0;transform:scale(0.97)} to{opacity:1;transform:scale(1)} }
        @keyframes co-dot  { 0%,80%,100%{transform:scale(0.45);opacity:0.25} 40%{transform:scale(1);opacity:1} }
      `}</style>

      {/* ── Modal shell ────────────────────────────────────────── */}
      <div
        className="w-full sm:max-w-[400px] flex flex-col"
        style={{
          background: MODAL_BG,
          border: `1px solid ${MODAL_BD}`,
          borderRadius: "28px 28px 0 0",
          boxShadow: MODAL_SH,
          animation: "co-up 0.36s cubic-bezier(0.22,1,0.36,1) forwards",
          maxHeight: "96dvh",
          overflow: "hidden",
          position: "relative",
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Night shimmer sweep only */}
        {!isDay && (
          <div style={{ position:"absolute",inset:0,overflow:"hidden",pointerEvents:"none",borderRadius:"inherit" }}>
            <div style={{ position:"absolute",top:0,bottom:0,width:"36%",background:"linear-gradient(90deg,transparent,rgba(212,175,55,0.06),transparent)",animation:"co-shim 6s ease-in-out 1.5s infinite" }} />
          </div>
        )}

        {/* Top gold rule */}
        <div style={{ height:3,flexShrink:0,background:isDay
          ? `linear-gradient(90deg,transparent,${GOLD} 32%,#4A3006 70%,transparent)`
          : `linear-gradient(90deg,transparent,#D4AF37 32%,#C09030 70%,transparent)`
        }} />

        {/* Drag handle */}
        <div style={{ display:"flex",justifyContent:"center",paddingTop:10,paddingBottom:4 }}>
          <div style={{ width:36,height:4,borderRadius:99,background:isDay?"rgba(0,0,0,0.12)":"rgba(255,255,255,0.15)" }} />
        </div>

        {/* ── Scrollable content ──────────────────────────────── */}
        <div style={{ padding:"10px 20px 32px",overflowY:"auto",flex:1 }}>

          {/* ── HEADER ─────────────────────────────────────────── */}
          <div style={{ display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:18 }}>
            <div style={{ display:"flex",alignItems:"center",gap:11 }}>
              {/* Icon box — white card style in day, matches AuthScreen feature icons */}
              <div style={{
                width:42,height:42,borderRadius:13,
                background: CARD_BG,
                border: `1px solid ${CARD_BD}`,
                boxShadow: CARD_SH,
                display:"flex",alignItems:"center",justifyContent:"center",
              }}>
                <Shield size={19} color={GOLD} />
              </div>
              <div>
                <div style={{ fontSize:12,fontWeight:800,letterSpacing:1.8,color:GOLD,fontFamily:"Inter",lineHeight:1 }}>SECURE CHECKOUT</div>
                <div style={{ fontSize:10,color:TEXT_M,fontFamily:"Inter",marginTop:2.5,letterSpacing:0.2 }}>256-bit encrypted · Supabase verified</div>
              </div>
            </div>
            <button
              onClick={onClose}
              aria-label="Close"
              style={{
                width:32,height:32,borderRadius:99,
                background: CARD_BG,
                border:`1px solid ${CARD_BD}`,
                boxShadow: CARD_SH,
                display:"flex",alignItems:"center",justifyContent:"center",
                cursor:"pointer",color:TEXT_M,
              }}
            >
              <X size={15} />
            </button>
          </div>

          {/* ── PLAN SUMMARY — white card ───────────────────────── */}
          <div style={{
            background: CARD_BG,
            border: `1px solid ${CARD_BD}`,
            borderRadius: 18,
            boxShadow: CARD_SH,
            padding: "14px 18px",
            marginBottom: 18,
            display:"flex",alignItems:"center",justifyContent:"space-between",
          }}>
            <div>
              <div style={{ display:"flex",alignItems:"center",gap:5,marginBottom:4 }}>
                <Crown size={11} color={GOLD} />
                <span style={{ fontFamily:"Inter",fontSize:9,fontWeight:800,color:GOLD,letterSpacing:2,textTransform:"uppercase" }}>Upgrading To</span>
              </div>
              <div className="font-display" style={{ fontSize:19,fontWeight:700,color:TEXT_P,lineHeight:1.1 }}>{plan.name}</div>
              <div style={{ fontFamily:"Inter",fontSize:10,color:TEXT_M,marginTop:3 }}>
                Billed {billing === "monthly" ? "monthly" : "annually"} · cancel anytime
              </div>
            </div>
            <div style={{ textAlign:"right" }}>
              <div className="font-display" style={{ fontSize:28,fontWeight:800,color:GOLD,lineHeight:1 }}>
                KES {plan.price.toLocaleString()}
              </div>
              <div style={{ fontFamily:"Inter",fontSize:10,color:TEXT_M }}>/{billing === "monthly" ? "mo" : "yr"}</div>
            </div>
          </div>

          {/* ── PAYMENT RAIL ────────────────────────────────────── */}
          <div style={{ marginBottom:18 }}>
            <div style={{ fontFamily:"Inter",fontSize:9,fontWeight:700,color:LABEL_C,letterSpacing:2,textTransform:"uppercase",marginBottom:10 }}>
              Secured Payment Rail
            </div>
            <div style={{ display:"flex",flexDirection:"column",gap:8 }}>

              {/* Each gateway — white card with logo + 1-line description */}
              {[
                {
                  src: "/safaricom-logo.jpg",
                  alt: "Safaricom",
                  name: "Safaricom",
                  desc: "Kenya's #1 telco — STK Push routes through 30M+ daily transactions.",
                  round: true,
                  accentBd: isDay ? "rgba(34,139,34,0.15)" : "rgba(34,197,94,0.12)",
                },
                {
                  src: "/mpesa-logo.jpg",
                  alt: "M-Pesa",
                  name: "M-Pesa",
                  desc: "PIN-protected — your money moves only when you approve it.",
                  round: true,
                  accentBd: isDay ? "rgba(34,139,34,0.15)" : "rgba(34,197,94,0.12)",
                },
                {
                  src: "/smartpay-logo.jpg",
                  alt: "SmartPay",
                  name: "SmartPay",
                  badge: "Gateway",
                  desc: "MILIKI's certified processor — instant plan activation, no waiting.",
                  round: false,
                  accentBd: isDay ? `rgba(122,92,10,0.18)` : `rgba(212,175,55,0.12)`,
                  ssl: true,
                },
              ].map((gw) => (
                <div
                  key={gw.name}
                  style={{
                    display:"flex",alignItems:"center",gap:12,
                    background: CARD_BG,
                    border: `1px solid ${gw.accentBd}`,
                    borderRadius: 14,
                    boxShadow: CARD_SH,
                    padding: "10px 14px",
                  }}
                >
                  <div style={{
                    width:36,height:36,
                    borderRadius: gw.round ? "50%" : 10,
                    overflow:"hidden",background:"#fff",flexShrink:0,
                    boxShadow: "0 1px 5px rgba(0,0,0,0.12)",
                  }}>
                    <img src={gw.src} alt={gw.alt} style={{ width:"100%",height:"100%",objectFit:"cover" }} />
                  </div>
                  <div style={{ flex:1,minWidth:0 }}>
                    <div style={{ display:"flex",alignItems:"center",gap:7,marginBottom:2 }}>
                      <span style={{ fontFamily:"Inter",fontSize:12.5,fontWeight:700,color:TEXT_P }}>{gw.name}</span>
                      {gw.badge && (
                        <span style={{ fontFamily:"Inter",fontSize:7.5,fontWeight:800,color:GOLD,letterSpacing:1.4,textTransform:"uppercase" }}>
                          {gw.badge}
                        </span>
                      )}
                    </div>
                    <div style={{ fontFamily:"Inter",fontSize:10,color:TEXT_M,lineHeight:1.45 }}>{gw.desc}</div>
                  </div>
                  {gw.ssl && (
                    <div style={{ display:"flex",alignItems:"center",gap:3,flexShrink:0 }}>
                      <Lock size={9} color={GOLD_DIM} />
                      <span style={{ fontFamily:"Inter",fontSize:8,color:TEXT_H }}>SSL</span>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* ── DIVIDER ─────────────────────────────────────────── */}
          <div style={{ height:1,background:DIVIDER,marginBottom:16 }} />

          {/* ── TAB SWITCHER ────────────────────────────────────── */}
          <div style={{
            background: isDay ? "rgba(0,0,0,0.05)" : "rgba(255,255,255,0.05)",
            border: `1px solid ${isDay?"rgba(0,0,0,0.08)":"rgba(255,255,255,0.07)"}`,
            borderRadius: 13,
            padding: 4,
            display:"flex",gap:4,
            marginBottom: 18,
          }}>
            {(["stk","manual"] as CheckoutTab[]).map((id) => {
              const active = activeTab === id;
              const Icon   = id === "stk" ? Smartphone : KeyRound;
              const label  = id === "stk" ? "STK Push" : "Vault Code";
              return (
                <button
                  key={id}
                  onClick={() => setActiveTab(id)}
                  style={{
                    flex:1,height:38,border:"none",borderRadius:10,cursor:"pointer",
                    background: active ? TAB_ACT_BG : "transparent",
                    color: active ? TAB_ACT_CL : TEXT_M,
                    fontFamily:"Inter",fontSize:12.5,fontWeight:active?800:600,
                    display:"flex",alignItems:"center",justifyContent:"center",gap:6,
                    transition:"all 0.2s ease",
                    boxShadow: active ? CTA_SH : "none",
                  }}
                >
                  <Icon size={13} />
                  {label}
                </button>
              );
            })}
          </div>

          {/* ── STK PUSH TAB ────────────────────────────────────── */}
          {activeTab === "stk" && (
            <div style={{ animation:"co-fade 0.22s ease forwards" }}>
              {!stkSent ? (
                <div style={{ display:"flex",flexDirection:"column",gap:12 }}>

                  {/* Phone input — white card */}
                  <div>
                    <div style={{ display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:8 }}>
                      <span style={{ fontFamily:"Inter",fontSize:9.5,fontWeight:700,color:LABEL_C,letterSpacing:1.2,textTransform:"uppercase" }}>M-Pesa Number</span>
                      <div style={{ display:"flex",alignItems:"center",gap:5 }}>
                        <div style={{ width:6,height:6,borderRadius:"50%",background:"#22C55E",animation:"co-ring 2s infinite" }} />
                        <span style={{ fontFamily:"Inter",fontSize:8.5,color:"#22C55E",fontWeight:700 }}>LIVE</span>
                      </div>
                    </div>

                    {/* Format guide badges — accepted number formats */}
                    <div style={{ display:"flex",flexWrap:"wrap",gap:5,marginBottom:8 }}>
                      {["07XX XXX XXX","01XX XXX XXX","2547XXXXXXXX","2541XXXXXXXX"].map((fmt) => (
                        <span key={fmt} style={{
                          fontFamily:"monospace",fontSize:9,fontWeight:700,
                          color:GOLD_DIM,
                          background:GOLD_GLOW,
                          border:`1px solid ${isDay?"rgba(122,92,10,0.15)":"rgba(212,175,55,0.15)"}`,
                          borderRadius:5,padding:"2px 6px",
                        }}>{fmt}</span>
                      ))}
                    </div>
                    <div style={{
                      display:"flex",
                      borderRadius:14,overflow:"hidden",
                      background: INPUT_BG,
                      border:`1.5px solid ${phoneFocused ? INPUT_BD_I : INPUT_BD_N}`,
                      boxShadow: phoneFocused
                        ? `0 0 0 3px ${GOLD_GLOW}, ${CARD_SH}`
                        : CARD_SH,
                      transition:"border-color 0.18s,box-shadow 0.18s",
                    }}>
                      <div style={{
                        padding:"0 14px",
                        background: INPUT_PFX,
                        display:"flex",alignItems:"center",gap:7,
                        borderRight:`1px solid ${INPUT_BD_N}`,
                        flexShrink:0,
                      }}>
                        <Smartphone size={13} color={GOLD} />
                        <span style={{ fontFamily:"Inter",fontSize:14,fontWeight:700,color:GOLD }}>+254</span>
                      </div>
                      <input
                        type="tel"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        onFocus={() => setPhoneFocused(true)}
                        onBlur={() => setPhoneFocused(false)}
                        placeholder=""
                        style={{
                          flex:1,height:52,background:"transparent",
                          border:"none",outline:"none",
                          padding:"0 16px",
                          color:TEXT_P,fontFamily:"Inter",fontSize:16,
                          fontWeight:600,letterSpacing:0.8,
                        }}
                      />
                    </div>
                  </div>

                  {/* Pay CTA — matches AuthScreen primary button exactly */}
                  <button
                    onClick={handlePay}
                    disabled={isProcessing}
                    style={{
                      width:"100%",height:54,
                      border:"none",borderRadius:16,
                      cursor:isProcessing?"not-allowed":"pointer",
                      background: isProcessing ? (isDay?"rgba(107,79,8,0.38)":"rgba(212,175,55,0.35)") : CTA_BG,
                      color: CTA_CLR,
                      fontFamily:"Inter",fontSize:16,fontWeight:800,letterSpacing:0.2,
                      display:"flex",alignItems:"center",justifyContent:"center",gap:9,
                      boxShadow: isProcessing ? "none" : CTA_SH,
                      position:"relative",overflow:"hidden",
                      transition:"opacity 0.2s",
                    }}
                  >
                    {/* Night shimmer on CTA */}
                    {!isDay && !isProcessing && (
                      <div style={{ position:"absolute",inset:0,overflow:"hidden",borderRadius:16,pointerEvents:"none" }}>
                        <div style={{ position:"absolute",top:0,bottom:0,width:"40%",background:"linear-gradient(90deg,transparent,rgba(255,255,255,0.12),transparent)",animation:"co-shim 3.5s ease-in-out 2.5s infinite" }} />
                      </div>
                    )}
                    {isProcessing
                      ? <><Loader2 size={18} style={{ animation:"co-spin 0.8s linear infinite" }} /> Processing…</>
                      : <><Lock size={16} /> Pay KES {plan.price.toLocaleString()}</>
                    }
                  </button>

                  {/* Micro-trust row */}
                  <div style={{ display:"flex",justifyContent:"center",gap:20 }}>
                    {[{I:Shield,l:"Secure"},{I:Lock,l:"Private"},{I:RefreshCw,l:"Cancel Anytime"}].map(({I:Ic,l}) => (
                      <div key={l} style={{ display:"flex",alignItems:"center",gap:4 }}>
                        <Ic size={10} color={GOLD_DIM} />
                        <span style={{ fontFamily:"Inter",fontSize:9.5,color:TEXT_H,fontWeight:600 }}>{l}</span>
                      </div>
                    ))}
                  </div>

                  {/* STK notice — white card */}
                  <div style={{
                    padding:"11px 14px",borderRadius:13,
                    background: CARD_BG,
                    border:`1px solid ${CARD_BD}`,
                    boxShadow: CARD_SH,
                    display:"flex",gap:10,
                  }}>
                    <AlertCircle size={14} color={GOLD} style={{ flexShrink:0,marginTop:1 }} />
                    <p style={{ fontFamily:"Inter",fontSize:11,color:TEXT_M,lineHeight:1.65,margin:0 }}>
                      You'll receive an <strong style={{ color:TEXT_P }}>M-Pesa STK Push</strong>. Enter your PIN — plan upgrades instantly.
                    </p>
                  </div>
                </div>
              ) : (
                /* STK waiting state */
                <div style={{ display:"flex",flexDirection:"column",alignItems:"center",gap:16,padding:"20px 0",animation:"co-fade 0.3s ease forwards" }}>
                  <div style={{
                    width:70,height:70,borderRadius:"50%",
                    border:`2px solid ${GOLD}`,
                    display:"flex",alignItems:"center",justifyContent:"center",
                    animation:"co-ring 1.8s ease-in-out infinite",
                  }}>
                    <Smartphone size={28} color={GOLD} />
                  </div>
                  <div style={{ display:"flex",gap:6 }}>
                    {[0,1,2].map((i) => (
                      <div key={i} style={{ width:7,height:7,borderRadius:"50%",background:GOLD,animation:`co-dot 1.2s ease-in-out ${i*0.18}s infinite` }} />
                    ))}
                  </div>
                  <p style={{ fontFamily:"Inter",fontSize:16,fontWeight:700,color:TEXT_P,textAlign:"center" }}>Check your phone</p>
                  <p style={{ fontFamily:"Inter",fontSize:12.5,color:TEXT_M,textAlign:"center",lineHeight:1.65,maxWidth:270 }}>
                    Enter your M-Pesa PIN to confirm.<br />Your plan upgrades the instant payment clears.
                  </p>
                  <button
                    onClick={() => setStkSent(false)}
                    style={{ fontFamily:"Inter",fontSize:11.5,color:TEXT_H,background:"none",border:"none",cursor:"pointer",textDecoration:"underline" }}
                  >
                    Didn't receive it? Try again
                  </button>
                </div>
              )}
            </div>
          )}

          {/* ── VAULT CODE TAB ──────────────────────────────────── */}
          {activeTab === "manual" && (
            <div style={{ animation:"co-fade 0.22s ease forwards" }}>
              {!redeemDone ? (
                <div style={{ display:"flex",flexDirection:"column",gap:11 }}>

                  {/* Explainer — white card */}
                  <div style={{
                    padding:"13px 15px",borderRadius:14,
                    background: CARD_BG,
                    border:`1px solid ${isDay?"rgba(122,92,10,0.18)":CARD_BD}`,
                    boxShadow: CARD_SH,
                  }}>
                    <div style={{ display:"flex",alignItems:"center",gap:8,marginBottom:7 }}>
                      <KeyRound size={14} color={GOLD} />
                      <span style={{ fontFamily:"Inter",fontSize:11.5,fontWeight:800,color:GOLD,letterSpacing:0.3 }}>VAULT CODE — Emergency Unlock</span>
                    </div>
                    <p style={{ fontFamily:"Inter",fontSize:10.5,color:TEXT_M,lineHeight:1.65,margin:0 }}>
                      Paid via M-Pesa but your plan didn't upgrade? Submit your{" "}
                      <strong style={{ color:TEXT_P }}>transaction code</strong> — our team verifies and activates within 30 min.
                    </p>
                  </div>

                  {/* Steps */}
                  <div style={{ display:"flex",flexDirection:"column",gap:7 }}>
                    {[
                      "Open your M-Pesa SMS inbox",
                      "Copy the transaction code (e.g. QJK7LM2N1P)",
                      "Paste below and tap Unlock Plan",
                    ].map((step, i) => (
                      <div key={i} style={{ display:"flex",alignItems:"flex-start",gap:10 }}>
                        <div style={{
                          width:20,height:20,borderRadius:"50%",
                          background: CARD_BG,
                          border:`1px solid ${isDay?"rgba(122,92,10,0.25)":CARD_BD}`,
                          boxShadow: CARD_SH,
                          display:"flex",alignItems:"center",justifyContent:"center",
                          flexShrink:0,marginTop:1,
                        }}>
                          <span style={{ fontFamily:"Inter",fontSize:9,fontWeight:800,color:GOLD }}>{i+1}</span>
                        </div>
                        <span style={{ fontFamily:"Inter",fontSize:11,color:TEXT_M,lineHeight:1.5 }}>{step}</span>
                      </div>
                    ))}
                  </div>

                  {/* Code input */}
                  <div>
                    <div style={{ fontFamily:"Inter",fontSize:9.5,fontWeight:700,color:LABEL_C,letterSpacing:1.2,textTransform:"uppercase",marginBottom:8 }}>
                      M-Pesa Transaction Code
                    </div>
                    <input
                      type="text"
                      value={mpesaCode}
                      onChange={(e) => setMpesaCode(e.target.value.toUpperCase())}
                      onFocus={() => setCodeFocused(true)}
                      onBlur={() => setCodeFocused(false)}
                      placeholder="E.G. QJK7LM2N1P"
                      maxLength={20}
                      style={{
                        width:"100%",height:52,borderRadius:14,
                        border:`1.5px solid ${codeFocused ? INPUT_BD_I : INPUT_BD_N}`,
                        background: INPUT_BG,
                        outline:"none",padding:"0 18px",
                        color:GOLD,fontFamily:"monospace",fontSize:18,fontWeight:700,
                        letterSpacing:3,textTransform:"uppercase",
                        boxShadow: codeFocused ? `0 0 0 3px ${GOLD_GLOW},${CARD_SH}` : CARD_SH,
                        transition:"border-color 0.18s,box-shadow 0.18s",
                      }}
                    />
                  </div>

                  {/* Unlock CTA */}
                  <button
                    onClick={handleRedeem}
                    disabled={isRedeeming || mpesaCode.trim().length < 8}
                    style={{
                      width:"100%",height:52,border:"none",borderRadius:16,
                      cursor:(isRedeeming||mpesaCode.trim().length<8)?"not-allowed":"pointer",
                      background:(isRedeeming||mpesaCode.trim().length<8)
                        ? (isDay?"rgba(107,79,8,0.30)":"rgba(212,175,55,0.25)")
                        : CTA_BG,
                      color: CTA_CLR,
                      fontFamily:"Inter",fontSize:14.5,fontWeight:800,
                      display:"flex",alignItems:"center",justifyContent:"center",gap:8,
                      boxShadow:(isRedeeming||mpesaCode.trim().length<8)?"none":CTA_SH,
                    }}
                  >
                    {isRedeeming
                      ? <><Loader2 size={17} style={{ animation:"co-spin 0.8s linear infinite" }} /> Submitting…</>
                      : <><KeyRound size={15} /> Unlock Plan with Code</>
                    }
                  </button>

                  {/* Disclaimer */}
                  <div style={{
                    padding:"10px 14px",borderRadius:12,
                    background: CARD_BG,
                    border:`1px solid ${CARD_BD}`,
                    boxShadow: CARD_SH,
                    display:"flex",gap:9,
                  }}>
                    <AlertCircle size={13} color={TEXT_H} style={{ flexShrink:0,marginTop:1 }} />
                    <p style={{ fontFamily:"Inter",fontSize:10,color:TEXT_H,lineHeight:1.6,margin:0 }}>
                      Vault Code submissions are reviewed by the MILIKI team. One code unlocks one plan. Fraudulent codes are permanently blacklisted.
                    </p>
                  </div>
                </div>
              ) : (
                /* Vault Code success */
                <div style={{ display:"flex",flexDirection:"column",alignItems:"center",gap:15,padding:"22px 0",animation:"co-fade 0.3s ease forwards" }}>
                  <div style={{ width:70,height:70,borderRadius:"50%",background:isDay?"rgba(34,197,94,0.08)":"rgba(34,197,94,0.10)",border:"2px solid #22C55E",display:"flex",alignItems:"center",justifyContent:"center",boxShadow:"0 4px 20px rgba(34,197,94,0.18)" }}>
                    <CheckCircle2 size={30} color="#22C55E" />
                  </div>
                  <div style={{ fontFamily:"Inter",fontSize:16,fontWeight:700,color:TEXT_P,textAlign:"center" }}>Code Submitted</div>
                  <p style={{ fontFamily:"Inter",fontSize:12.5,color:TEXT_M,textAlign:"center",lineHeight:1.7,maxWidth:285 }}>
                    Code <strong style={{ color:GOLD,fontFamily:"monospace" }}>{mpesaCode}</strong> has been logged. The MILIKI team will activate your <strong style={{ color:TEXT_P }}>{plan.name}</strong> plan within 30 minutes.
                  </p>
                  <div style={{ padding:"9px 20px",borderRadius:99,background:isDay?"rgba(34,197,94,0.08)":"rgba(34,197,94,0.07)",border:"1px solid rgba(34,197,94,0.25)" }}>
                    <span style={{ fontFamily:"Inter",fontSize:11,color:"#16A34A",fontWeight:700 }}>We'll notify you the moment it's live.</span>
                  </div>
                  <button onClick={onClose} style={{ fontFamily:"Inter",fontSize:11.5,color:TEXT_H,background:"none",border:"none",cursor:"pointer",textDecoration:"underline",marginTop:4 }}>
                    Close and return to MILIKI
                  </button>
                </div>
              )}
            </div>
          )}

        </div>{/* end scrollable body */}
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
  const sub                               = useSubscription();

  // Pass effectivePlan directly — 'trial' is now its own plan identity.
  // StarterCard, WealthBuilderCard, and FinancialFreeCard will each handle
  // the 'trial' case: none shows "Your Current Plan" (the trial banner does).
  const currentPlan = sub.effectivePlan ?? profile?.plan ?? "starter";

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

      {/* ── Trial Rank active banner — polished redesign ────────── */}
      {sub.isTrialActive && (
        <div style={{ margin: "20px 20px 0" }}>
          <style>{`
            @keyframes trial-card-shimmer {
              0%   { transform: translateX(-120%) skewX(-15deg); }
              100% { transform: translateX(240%) skewX(-15deg); }
            }
            @keyframes trial-pulse-border {
              0%,100% { opacity: 0.55; }
              50%     { opacity: 1; }
            }
            @keyframes trial-days-pop {
              0%   { transform: scale(0.85); opacity: 0; }
              100% { transform: scale(1);    opacity: 1; }
            }
          `}</style>

          <div style={{
            position: "relative",
            overflow: "hidden",
            borderRadius: 20,
            background: "linear-gradient(145deg, #1C1600, #0E0B00, #181200)",
            border: `1.5px solid ${sub.trialDaysLeft <= 2 ? "rgba(239,68,68,0.7)" : "rgba(212,175,55,0.6)"}`,
            padding: "20px 20px 18px",
            boxShadow: sub.trialDaysLeft <= 2
              ? "0 8px 32px rgba(239,68,68,0.18), inset 0 1px 0 rgba(239,68,68,0.15)"
              : "0 8px 32px rgba(212,175,55,0.14), inset 0 1px 0 rgba(212,175,55,0.18)",
            animation: "trial-pulse-border 3s ease-in-out infinite",
          }}>

            {/* Shimmer sweep */}
            <div style={{
              position: "absolute", top: 0, bottom: 0, width: "35%",
              background: "linear-gradient(90deg, transparent, rgba(212,175,55,0.07), transparent)",
              animation: "trial-card-shimmer 4s ease-in-out infinite",
              pointerEvents: "none",
            }} />

            {/* Top row — icon + label + days badge */}
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 14, position: "relative" }}>
              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <div style={{
                  width: 36, height: 36, borderRadius: 10,
                  background: "linear-gradient(135deg, rgba(212,175,55,0.25), rgba(212,175,55,0.08))",
                  border: "1px solid rgba(212,175,55,0.4)",
                  display: "flex", alignItems: "center", justifyContent: "center",
                  flexShrink: 0,
                }}>
                  <Gift size={17} color={BRAND_GOLD} strokeWidth={1.75} />
                </div>
                <div>
                  <p style={{ fontFamily: "Inter", fontSize: 9, fontWeight: 800, letterSpacing: 2.2, color: "rgba(212,175,55,0.65)", lineHeight: 1, marginBottom: 3 }}>MILIKI STATUS</p>
                  <p style={{ fontFamily: "'Georgia', serif", fontSize: 16, fontWeight: 700, color: "#FFFFFF", lineHeight: 1 }}>Trial Rank</p>
                </div>
              </div>

              {/* Days remaining badge */}
              <div style={{
                background: sub.trialDaysLeft <= 2
                  ? "linear-gradient(135deg, rgba(239,68,68,0.25), rgba(220,38,38,0.12))"
                  : "linear-gradient(135deg, rgba(212,175,55,0.25), rgba(168,134,12,0.12))",
                border: `1px solid ${sub.trialDaysLeft <= 2 ? "rgba(239,68,68,0.5)" : "rgba(212,175,55,0.5)"}`,
                borderRadius: 999,
                padding: "5px 12px",
                animation: "trial-days-pop 0.4s cubic-bezier(0.34,1.56,0.64,1) both",
              }}>
                <p style={{
                  fontFamily: "Inter", fontSize: 12, fontWeight: 800,
                  color: sub.trialDaysLeft <= 2 ? "#EF4444" : BRAND_GOLD,
                  lineHeight: 1,
                }}>
                  {sub.trialDaysLeft}d left
                </p>
              </div>
            </div>

            {/* Description */}
            <p style={{
              fontFamily: "Inter", fontSize: 12.5, color: "rgba(255,255,255,0.75)",
              lineHeight: 1.6, marginBottom: 14, position: "relative",
            }}>
              You have <strong style={{ color: "#FFFFFF" }}>full access</strong> to every MILIKI feature.
              Upgrade before your trial ends — your data and progress stay intact.
            </p>

            {/* Progress bar — time remaining */}
            <div style={{ marginBottom: 14, position: "relative" }}>
              <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 6 }}>
                <span style={{ fontFamily: "Inter", fontSize: 10, color: "rgba(255,255,255,0.4)", fontWeight: 600 }}>Time remaining</span>
                <span style={{ fontFamily: "Inter", fontSize: 10, fontWeight: 700, color: sub.trialDaysLeft <= 2 ? "#EF4444" : BRAND_GOLD }}>
                  {sub.trialDaysLeft} / 14 days
                </span>
              </div>
              <div style={{ height: 6, background: "rgba(255,255,255,0.07)", borderRadius: 999, overflow: "hidden" }}>
                <div style={{
                  height: "100%",
                  width: `${Math.round((sub.trialDaysLeft / 14) * 100)}%`,
                  borderRadius: 999,
                  background: sub.trialDaysLeft <= 2
                    ? "linear-gradient(90deg, #EF4444, #DC2626)"
                    : "linear-gradient(90deg, #D4AF37, #F0C040, #A8860C)",
                  transition: "width 0.8s ease",
                  boxShadow: sub.trialDaysLeft <= 2
                    ? "0 0 8px rgba(239,68,68,0.6)"
                    : "0 0 8px rgba(212,175,55,0.5)",
                }} />
              </div>
            </div>

            {/* Footer note */}
            <p style={{ fontFamily: "Inter", fontSize: 10.5, color: "rgba(212,175,55,0.55)", lineHeight: 1.5, position: "relative" }}>
              Trial expires at midnight on day 14. No credit card was required to start.
            </p>
          </div>
        </div>
      )}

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
