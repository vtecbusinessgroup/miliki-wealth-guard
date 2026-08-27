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
    starter: "Starter",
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
  const [phone, setPhone]               = useState("");
  const [isProcessing, setIsProcessing] = useState(false);
  const [stkSent, setStkSent]           = useState(false);
  const [phoneFocused, setPhoneFocused] = useState(false);
  const stopPollRef                     = useRef<(() => void) | null>(null);
  const th                              = useTheme();
  const isDay                           = th.mode === "day";

  useEffect(() => {
    return () => { stopPollRef.current?.(); };
  }, []);

  if (!plan) return null;

  const planKey = plan.name.toLowerCase().replace(/\s+/g, "_");

  // ── Contextual theme tokens ──────────────────────────────────
  // Modal always renders on a dark sheet (day: rich near-black card, night: same)
  // so internal colours are dark-first regardless of page theme.
  const MODAL_BG       = isDay
    ? "linear-gradient(160deg, #1C1600 0%, #1A1200 50%, #0E0C00 100%)"
    : "linear-gradient(160deg, #161200 0%, #111100 55%, #0A0A00 100%)";
  const MODAL_BORDER   = isDay ? "rgba(212,175,55,0.45)" : "rgba(212,175,55,0.28)";
  const MODAL_SHADOW   = isDay
    ? "0 32px 80px -12px rgba(212,175,55,0.30), 0 0 0 1px rgba(212,175,55,0.12)"
    : "0 32px 80px -12px rgba(212,175,55,0.18), 0 0 0 1px rgba(212,175,55,0.08)";
  const SURFACE        = "rgba(255,255,255,0.04)";
  const SURFACE_BORDER = "rgba(255,255,255,0.07)";
  const RAIL_BG        = "rgba(255,255,255,0.035)";
  const RAIL_BORDER    = "rgba(212,175,55,0.20)";
  const GOLD           = "#D4AF37";
  const GOLD_DIM       = "rgba(212,175,55,0.70)";
  const GOLD_GLOW      = "rgba(212,175,55,0.18)";
  const TEXT_PRIMARY   = "#FFFFFF";
  const TEXT_MUTED     = "#A0A0A0";
  const TEXT_HINT      = "#666666";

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
          "apikey": import.meta.env.VITE_SUPABASE_ANON_KEY,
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
        (upgradedPlan) => { onUpgradeConfirmed(upgradedPlan); },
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

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center sm:items-center px-0 sm:px-4"
      style={{ background: "rgba(0,0,0,0.88)", backdropFilter: "blur(14px)" }}
      onClick={onClose}
    >
      {/* ── Keyframes injected once ─────────────────────────── */}
      <style>{`
        @keyframes co-slide-up   { from { transform: translateY(60px); opacity: 0; } to { transform: translateY(0); opacity: 1; } }
        @keyframes co-shimmer    { 0%   { transform: translateX(-130%) skewX(-14deg); } 100% { transform: translateX(230%) skewX(-14deg); } }
        @keyframes co-pulse-ring { 0%, 100% { box-shadow: 0 0 0 0 rgba(212,175,55,0.35); } 55% { box-shadow: 0 0 0 7px rgba(212,175,55,0); } }
        @keyframes co-spin-slow  { to { transform: rotate(360deg); } }
        @keyframes co-fade-in    { from { opacity: 0; transform: scale(0.94); } to { opacity: 1; transform: scale(1); } }
        @keyframes co-dot-bounce { 0%, 80%, 100% { transform: scale(0.6); opacity: 0.4; } 40% { transform: scale(1); opacity: 1; } }
      `}</style>

      {/* ── Modal card ──────────────────────────────────────── */}
      <div
        className="w-full sm:max-w-[400px] relative flex flex-col overflow-hidden"
        style={{
          background: MODAL_BG,
          border: `1.5px solid ${MODAL_BORDER}`,
          borderRadius: "28px 28px 0 0",
          // @ts-ignore — borderRadius shorthand
          "--sm-radius": "24px",
          boxShadow: MODAL_SHADOW,
          animation: "co-slide-up 0.38s cubic-bezier(0.22,1,0.36,1) forwards",
          paddingBottom: "env(safe-area-inset-bottom, 0px)",
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* ── Ambient shimmer sweep ──────────────────────────── */}
        <div style={{ position: "absolute", inset: 0, overflow: "hidden", pointerEvents: "none", borderRadius: "inherit" }}>
          <div style={{ position: "absolute", top: 0, bottom: 0, width: "38%", background: `linear-gradient(90deg, transparent, ${GOLD_GLOW}, transparent)`, animation: "co-shimmer 4s ease-in-out 0.6s infinite" }} />
        </div>

        {/* ── Gold accent rule at top ────────────────────────── */}
        <div style={{ height: 3, background: `linear-gradient(90deg, transparent 0%, ${GOLD} 40%, #A8860C 80%, transparent 100%)`, borderRadius: "99px 99px 0 0" }} />

        {/* ── Drag handle (mobile UX cue) ────────────────────── */}
        <div className="flex justify-center pt-3 pb-1">
          <div style={{ width: 36, height: 4, borderRadius: 99, background: "rgba(255,255,255,0.12)" }} />
        </div>

        <div style={{ padding: "8px 22px 24px" }}>

          {/* ── Header row ────────────────────────────────────── */}
          <div className="flex items-center justify-between mb-5">
            <div className="flex items-center gap-2">
              <div style={{ width: 28, height: 28, borderRadius: 8, background: "rgba(212,175,55,0.12)", border: "1px solid rgba(212,175,55,0.28)", display: "flex", alignItems: "center", justifyContent: "center" }}>
                <Shield size={14} color={GOLD} />
              </div>
              <div>
                <span style={{ fontSize: 11, fontWeight: 800, letterSpacing: 2, color: GOLD, fontFamily: "Inter", display: "block", lineHeight: 1 }}>SECURE CHECKOUT</span>
                <span style={{ fontSize: 9, color: TEXT_HINT, fontFamily: "Inter", letterSpacing: 1 }}>256-bit encrypted</span>
              </div>
            </div>
            <button
              onClick={onClose}
              style={{ background: "rgba(255,255,255,0.06)", border: "1px solid rgba(255,255,255,0.09)", borderRadius: 99, width: 28, height: 28, display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer", color: TEXT_MUTED }}
              aria-label="Close"
            >
              <X size={14} />
            </button>
          </div>

          {/* ── Plan summary card ─────────────────────────────── */}
          <div style={{ background: SURFACE, border: `1px solid ${SURFACE_BORDER}`, borderRadius: 16, padding: "14px 16px", marginBottom: 18, display: "flex", alignItems: "center", justifyContent: "space-between" }}>
            <div>
              <div className="flex items-center gap-2 mb-0.5">
                <Crown size={12} color={GOLD} />
                <span style={{ fontFamily: "Inter", fontSize: 10, fontWeight: 800, color: GOLD, letterSpacing: 1.5 }}>UPGRADING TO</span>
              </div>
              <span className="font-display" style={{ fontSize: 17, fontWeight: 700, color: TEXT_PRIMARY, display: "block", lineHeight: 1.15 }}>{plan.name}</span>
              <span style={{ fontFamily: "Inter", fontSize: 10, color: TEXT_MUTED, marginTop: 2, display: "block" }}>
                Billed {billing === "monthly" ? "monthly" : "annually"} · cancel anytime
              </span>
            </div>
            <div style={{ textAlign: "right" }}>
              <span className="font-display" style={{ fontSize: 26, fontWeight: 800, color: GOLD, display: "block", lineHeight: 1 }}>
                KES {plan.price.toLocaleString()}
              </span>
              <span style={{ fontFamily: "Inter", fontSize: 9, color: TEXT_MUTED }}>
                /{billing === "monthly" ? "mo" : "yr"}
              </span>
            </div>
          </div>

          {/* ── Payment rail ──────────────────────────────────── */}
          <div style={{ marginBottom: 18 }}>
            <span style={{ fontFamily: "Inter", fontSize: 9, fontWeight: 700, color: TEXT_HINT, letterSpacing: 1.8, textTransform: "uppercase", display: "block", marginBottom: 8 }}>
              Secured Payment Rail
            </span>
            <div style={{ display: "flex", alignItems: "center", gap: 10, background: RAIL_BG, border: `1px solid ${RAIL_BORDER}`, borderRadius: 14, padding: "10px 14px" }}>
              {/* Safaricom */}
              <div style={{ width: 36, height: 36, borderRadius: "50%", overflow: "hidden", background: "#FFFFFF", flexShrink: 0, boxShadow: "0 2px 8px rgba(0,0,0,0.4)" }}>
                <img src="/safaricom-logo.jpg" alt="Safaricom" style={{ width: "100%", height: "100%", objectFit: "cover" }} />
              </div>
              {/* M-Pesa */}
              <div style={{ width: 36, height: 36, borderRadius: "50%", overflow: "hidden", background: "#FFFFFF", flexShrink: 0, boxShadow: "0 2px 8px rgba(0,0,0,0.4)" }}>
                <img src="/mpesa-logo.jpg" alt="M-Pesa" style={{ width: "100%", height: "100%", objectFit: "cover" }} />
              </div>
              {/* Divider */}
              <div style={{ width: 1, height: 22, background: "rgba(255,255,255,0.10)", flexShrink: 0 }} />
              {/* SmartPay */}
              <div style={{ width: 36, height: 36, borderRadius: 10, overflow: "hidden", flexShrink: 0, boxShadow: "0 2px 8px rgba(0,0,0,0.4)" }}>
                <img src="/smartpay-logo.jpg" alt="SmartPay" style={{ width: "100%", height: "100%", objectFit: "cover" }} />
              </div>
              <div style={{ display: "flex", flexDirection: "column", marginLeft: 2 }}>
                <span style={{ fontFamily: "Inter", fontSize: 12, fontWeight: 700, color: TEXT_PRIMARY, lineHeight: 1.2 }}>SmartPay</span>
                <span style={{ fontFamily: "Inter", fontSize: 8, color: GOLD, letterSpacing: 1.5, fontWeight: 800, textTransform: "uppercase" }}>Gateway</span>
              </div>
              {/* Right-aligned lock indicator */}
              <div style={{ marginLeft: "auto", display: "flex", alignItems: "center", gap: 4 }}>
                <Lock size={10} color={GOLD_DIM} />
                <span style={{ fontFamily: "Inter", fontSize: 8, color: TEXT_HINT }}>SSL</span>
              </div>
            </div>
          </div>

          {/* ── Input / STK state ─────────────────────────────── */}
          {!stkSent ? (
            <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              {/* Phone input */}
              <div>
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 7 }}>
                  <label style={{ fontFamily: "Inter", fontSize: 10, fontWeight: 700, color: TEXT_MUTED, letterSpacing: 1, textTransform: "uppercase" }}>
                    M-Pesa Number
                  </label>
                  <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
                    <div style={{ width: 6, height: 6, borderRadius: "50%", background: "#22C55E", animation: "co-pulse-ring 2s infinite" }} />
                    <span style={{ fontFamily: "Inter", fontSize: 9, color: "#22C55E", fontWeight: 700 }}>LIVE</span>
                  </div>
                </div>
                <div style={{ display: "flex", borderRadius: 14, overflow: "hidden", border: `1.5px solid ${phoneFocused ? GOLD : "rgba(255,255,255,0.09)"}`, transition: "border-color 0.2s ease", boxShadow: phoneFocused ? `0 0 0 3px ${GOLD_GLOW}` : "none" }}>
                  <div style={{ padding: "0 14px", background: "rgba(255,255,255,0.04)", display: "flex", alignItems: "center", justifyContent: "center", borderRight: "1px solid rgba(255,255,255,0.07)", flexShrink: 0 }}>
                    <Smartphone size={13} color={GOLD} style={{ marginRight: 5 }} />
                    <span style={{ fontFamily: "Inter", fontSize: 13, fontWeight: 700, color: GOLD }}>+254</span>
                  </div>
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    onFocus={() => setPhoneFocused(true)}
                    onBlur={() => setPhoneFocused(false)}
                    placeholder="712 345 678"
                    style={{
                      flex: 1, height: 50, background: "transparent", border: "none", outline: "none",
                      padding: "0 14px", color: TEXT_PRIMARY, fontFamily: "Inter", fontSize: 15, fontWeight: 600,
                      letterSpacing: 0.5,
                    }}
                  />
                </div>
              </div>

              {/* Pay CTA */}
              <button
                onClick={handlePay}
                disabled={isProcessing}
                style={{
                  width: "100%", height: 54, border: "none", borderRadius: 16, cursor: isProcessing ? "not-allowed" : "pointer",
                  background: isProcessing
                    ? "rgba(212,175,55,0.35)"
                    : "linear-gradient(135deg, #D4AF37 0%, #C09030 55%, #A8860C 100%)",
                  color: "#000000", fontFamily: "Inter", fontSize: 15, fontWeight: 800, letterSpacing: 0.3,
                  display: "flex", alignItems: "center", justifyContent: "center", gap: 8,
                  transition: "opacity 0.2s ease, transform 0.15s ease",
                  boxShadow: isProcessing ? "none" : `0 6px 28px rgba(212,175,55,0.35)`,
                  position: "relative", overflow: "hidden",
                }}
              >
                {/* Shimmer on CTA */}
                {!isProcessing && (
                  <div style={{ position: "absolute", inset: 0, overflow: "hidden", borderRadius: 16, pointerEvents: "none" }}>
                    <div style={{ position: "absolute", top: 0, bottom: 0, width: "40%", background: "linear-gradient(90deg, transparent, rgba(255,255,255,0.18), transparent)", animation: "co-shimmer 2.8s ease-in-out 1.5s infinite" }} />
                  </div>
                )}
                {isProcessing ? (
                  <><Loader2 size={17} style={{ animation: "co-spin-slow 0.8s linear infinite" }} /> Processing…</>
                ) : (
                  <><Lock size={15} /> Pay KES {plan.price.toLocaleString()}</>
                )}
              </button>

              {/* Micro-trust row */}
              <div style={{ display: "flex", justifyContent: "center", gap: 18, marginTop: 2 }}>
                {[
                  { icon: Shield, label: "Secure" },
                  { icon: Lock, label: "Private" },
                  { icon: RefreshCw, label: "Cancel Anytime" },
                ].map(({ icon: Icon, label }) => (
                  <div key={label} style={{ display: "flex", alignItems: "center", gap: 4 }}>
                    <Icon size={10} color={GOLD_DIM} />
                    <span style={{ fontFamily: "Inter", fontSize: 9.5, color: TEXT_HINT, fontWeight: 600 }}>{label}</span>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            /* ── STK waiting state ────────────────────────────── */
            <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 12, padding: "12px 0 4px", animation: "co-fade-in 0.35s ease forwards" }}>
              {/* Animated ring */}
              <div style={{ width: 62, height: 62, borderRadius: "50%", border: `2px solid ${GOLD}`, display: "flex", alignItems: "center", justifyContent: "center", animation: "co-pulse-ring 1.6s ease-in-out infinite", boxShadow: `0 0 0 0 ${GOLD_GLOW}` }}>
                <Smartphone size={24} color={GOLD} />
              </div>
              {/* Animated dots */}
              <div style={{ display: "flex", gap: 5 }}>
                {[0, 1, 2].map((i) => (
                  <div key={i} style={{ width: 6, height: 6, borderRadius: "50%", background: GOLD, animation: `co-dot-bounce 1.2s ease-in-out ${i * 0.18}s infinite` }} />
                ))}
              </div>
              <p style={{ fontFamily: "Inter", fontSize: 14, fontWeight: 700, color: TEXT_PRIMARY, textAlign: "center", lineHeight: 1.3 }}>
                Check your phone
              </p>
              <p style={{ fontFamily: "Inter", fontSize: 12, color: TEXT_MUTED, textAlign: "center", lineHeight: 1.65, maxWidth: 260 }}>
                Enter your M-Pesa PIN to confirm.<br />Your plan upgrades the instant payment clears.
              </p>
              <button
                onClick={() => setStkSent(false)}
                style={{ fontFamily: "Inter", fontSize: 11, color: TEXT_HINT, background: "none", border: "none", cursor: "pointer", textDecoration: "underline", marginTop: 2 }}
              >
                Didn't receive it? Try again
              </button>
            </div>
          )}

          {/* ── STK Push notice ───────────────────────────────── */}
          {!stkSent && (
            <div style={{ marginTop: 14, padding: "11px 14px", borderRadius: 12, background: "rgba(212,175,55,0.05)", border: "1px solid rgba(212,175,55,0.18)", display: "flex", alignItems: "flex-start", gap: 10 }}>
              <AlertCircle size={14} color={GOLD} style={{ flexShrink: 0, marginTop: 1 }} />
              <p style={{ fontFamily: "Inter", fontSize: 11, color: "#B0B0B0", lineHeight: 1.65, margin: 0 }}>
                You'll receive an <strong style={{ color: TEXT_PRIMARY }}>M-Pesa STK Push</strong> on your phone. Enter your PIN — upgrade is instant.
              </p>
            </div>
          )}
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
