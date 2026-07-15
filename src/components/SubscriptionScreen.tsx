import { useState, useEffect, useMemo } from "react";
import { useNavigate } from "@tanstack/react-router";
import { toast } from "sonner";
import {
  ChevronLeft, Crown, Check, X, Star, Shield, Lock,
  RefreshCw, AlertCircle, Smartphone, Phone, CreditCard,
  Building2, Hexagon, Zap, PartyPopper,
} from "lucide-react";
import { useProfile } from "@/hooks/useMilikiData";
import { supabase } from "@/integrations/supabase/client";
import { notify } from "@/lib/notify";

type Billing = "monthly" | "annually";
type PaymentMethod = "mpesa" | "airtel" | "visa" | "bank" | "binance";

// ── Brand gold — used for all universal chrome (badges, borders, icons)
// so the app never loses its premium identity, regardless of plan tier.
export const BRAND_GOLD = "#D4AF37";

// ── Plan → Rank mapping ─────────────────────────────────────────
// Rank is now a direct reflection of the PAID plan — not an achievement
// that silently advances a free user past their actual tier. A Starter
// user stays "Starter" in rank/UI until they actually upgrade, even if
// their activity already qualifies them (see "claim your rank" CTA in
// ProfileScreen, which uses this to drive conversion honestly).
export const PLAN_RANK_MAP: Record<string, string> = {
  starter:        "Starter",
  wealth_builder: "Wealth Builder",
  investor:       "Investor",
  financial_free: "Financial Free",
};

// ── Plan → max rank allowed (kept for any legacy callers) ───────
export const PLAN_MAX_RANK: Record<string, string> = {
  starter:        "Starter",
  wealth_builder: "Wealth Builder",
  investor:       "Investor",
  financial_free: "Financial Free",
};

// ── Tier accent colors ────────────────────────────────────────
const TIER_COLORS: Record<string, string> = {
  starter:        "#888888",
  wealth_builder: "#C09040",   // bronze/copper
  investor:       "#A0A8B0",   // silver/platinum
  financial_free: "#D4AF37",   // gold
};

// ── Tier celebration copy — this is the "VIP status" moment.      ──
// Each tier gets its own identity, headline, and status label so the
// upgrade feels like joining something, not just paying for features.
export const TIER_META: Record<string, {
  statusLabel: string; headline: string; sub: string; icon: typeof Crown; confettiColors: string[];
}> = {
  wealth_builder: {
    statusLabel: "Wealth Builder Member",
    headline: "You're Building Real Wealth.",
    sub: "Welcome to the inner circle of disciplined wealth builders. Your MILIKI Rank just leveled up.",
    icon: Zap,
    confettiColors: ["#C09040", "#D4AF37", "#F4D06F", "#FFFFFF"],
  },
  investor: {
    statusLabel: "Investor — Priority Access",
    headline: "Welcome, Investor.",
    sub: "You've just joined the tier reserved for Kenya's most serious wealth builders. Full portfolio access, unlocked.",
    icon: Star,
    confettiColors: ["#A0A8B0", "#D4AF37", "#E8EAED", "#FFFFFF"],
  },
  financial_free: {
    statusLabel: "Financial Free — Elite Member",
    headline: "Welcome to Financial Freedom.",
    sub: "You now hold MILIKI's highest rank. AI-powered insights, family accounts, priority everything — this is Elite status.",
    icon: Crown,
    confettiColors: ["#D4AF37", "#F4D06F", "#FFFFFF", "#A8860C"],
  },
};

// ── Celebration handoff between screens ─────────────────────────
const CELEBRATION_KEY = "miliki_celebrate_plan";

/** Call this the moment a plan change is confirmed (e.g. from a payment
 *  webhook / STK callback handler) to queue the celebration moment. */
export function queueUpgradeCelebration(planKey: string) {
  try { sessionStorage.setItem(CELEBRATION_KEY, planKey); } catch { /* noop */ }
}

/** Reads + clears any pending celebration. Used by ProfileScreen so the
 *  fireworks moment survives the redirect back from checkout. */
export function consumePendingCelebration(): string | null {
  try {
    const plan = sessionStorage.getItem(CELEBRATION_KEY);
    if (plan) sessionStorage.removeItem(CELEBRATION_KEY);
    return plan;
  } catch { return null; }
}

function Header() {
  const navigate = useNavigate();
  return (
    <div style={{ padding: "16px 20px", position: "relative", borderBottom: "1px solid rgba(212,175,55,0.1)", display: "flex", alignItems: "center" }}>
      <button onClick={() => navigate({ to: "/profile" })} style={{ background: "transparent", padding: 0, display: "flex", alignItems: "center", border: "none", cursor: "pointer" }} aria-label="Back">
        <ChevronLeft size={20} color="#D4AF37" />
      </button>
      <h1 className="font-display text-white" style={{ position: "absolute", left: 0, right: 0, textAlign: "center", fontSize: 22, fontWeight: 700, pointerEvents: "none" }}>
        Choose Your Plan
      </h1>
    </div>
  );
}

function Hero({ currentPlan }: { currentPlan: string }) {
  const planLabel = {
    starter: "Starter", wealth_builder: "Wealth Builder",
    investor: "Investor", financial_free: "Financial Free",
  }[currentPlan] ?? "Starter";

  return (
    <div style={{ background: "linear-gradient(135deg, #1A1A0A, #0A0A0A)", borderBottom: "1px solid rgba(212,175,55,0.15)", padding: "24px 20px" }} className="flex flex-col items-center text-center">
      <Crown size={32} color="#D4AF37" />
      <h2 className="font-display text-white" style={{ fontSize: 24, fontWeight: 700, marginTop: 12 }}>Own Your Wealth. Fully.</h2>
      <p style={{ fontFamily: "Inter", fontSize: 13, color: "#A0A0A0", maxWidth: 280, marginTop: 8, lineHeight: 1.6 }}>
        Upgrade your MILIKI plan and unlock the tools that serious wealth builders use.
      </p>
      <div style={{ background: "rgba(212,175,55,0.1)", border: "1px solid rgba(212,175,55,0.3)", borderRadius: 999, padding: "6px 16px", marginTop: 16, fontFamily: "Inter", fontSize: 12, color: "#D4AF37" }}>
        Current Plan: {planLabel}
      </div>
    </div>
  );
}

function BillingToggle({ value, onChange }: { value: Billing; onChange: (v: Billing) => void }) {
  const pill = (label: string, key: Billing) => {
    const active = value === key;
    return (
      <button onClick={() => onChange(key)} style={{ padding: "8px 20px", borderRadius: 999, fontFamily: "Inter", fontSize: 13, fontWeight: active ? 700 : 500, color: active ? "#000000" : "#A0A0A0", background: active ? "linear-gradient(135deg, #D4AF37, #A8860C)" : "transparent", border: "none", cursor: "pointer" }}>
        {label}
      </button>
    );
  };
  return (
    <div className="flex flex-col items-center" style={{ marginTop: 20 }}>
      <div className="flex" style={{ background: "#1A1A1A", borderRadius: 999, padding: 4, overflow: "hidden" }}>
        {pill("Monthly", "monthly")}
        {pill("Annually", "annually")}
      </div>
      <p style={{ fontFamily: "Inter", fontSize: 11, color: "#22C55E", marginTop: 8, fontWeight: 600 }}>Save 20% with annual billing</p>
    </div>
  );
}

function Feature({ ok, text, accent }: { ok: boolean; text: string; accent?: string }) {
  return (
    <div className="flex items-center" style={{ gap: 12, marginBottom: 10 }}>
      {ok
        ? <Check size={14} color={accent ?? "#22C55E"} />
        : <X size={14} color="#333333" />}
      <span style={{ fontFamily: "Inter", fontSize: 13, color: ok ? "#FFFFFF" : "#555555" }}>{text}</span>
    </div>
  );
}

// ── STARTER ───────────────────────────────────────────────────
function StarterCard({ currentPlan }: { currentPlan: string }) {
  const isCurrent = currentPlan === "starter";
  return (
    <div style={{ background: "#111111", border: "1px solid #2A2A2A", borderRadius: 20, padding: 24, marginBottom: 16 }}>
      <div className="flex items-center justify-between">
        <h3 className="font-display text-white" style={{ fontSize: 20, fontWeight: 700 }}>Starter</h3>
        {isCurrent && (
          <span style={{ background: "rgba(212,175,55,0.1)", border: "0.5px solid #D4AF37", color: "#D4AF37", fontFamily: "Inter", fontSize: 10, borderRadius: 999, padding: "3px 10px" }}>CURRENT PLAN</span>
        )}
      </div>
      <div className="flex items-baseline" style={{ marginTop: 12 }}>
        <span className="font-display text-white" style={{ fontSize: 32, fontWeight: 700 }}>Free</span>
        <span style={{ fontFamily: "Inter", fontSize: 13, color: "#A0A0A0", marginLeft: 8 }}>Forever</span>
      </div>
      <div style={{ height: 1, background: "#1A1A1A", margin: "16px 0" }} />
      <Feature ok text="2 active savings goals" />
      <Feature ok text="Basic wealth projector" />
      <Feature ok text="20 transactions per month" />
      <Feature ok text="Financial health score (view only)" />
      <Feature ok text="1 wealth tip per day" />
      <Feature ok text="MILIKI Rank: up to Wealth Builder" />
      <Feature ok={false} text="Unlimited goals" />
      <Feature ok={false} text="Portfolio tracker" />
      <Feature ok={false} text="Goal investing via Etica MMF" />
      <Feature ok={false} text="Financial reports" />
      <Feature ok={false} text="AI financial insights" />
      <button disabled style={{ width: "100%", height: 48, background: "#1A1A1A", border: "1px solid #2A2A2A", color: "#555555", fontFamily: "Inter", fontSize: 13, fontWeight: 700, borderRadius: 12, cursor: "default", marginTop: 8 }}>
        {isCurrent ? "Current Plan" : "Starter"}
      </button>
    </div>
  );
}

// ── WEALTH BUILDER ────────────────────────────────────────────
function WealthBuilderCard({ billing, onSelect, currentPlan }: { billing: Billing; onSelect: (price: number) => void; currentPlan: string }) {
  const price  = billing === "monthly" ? 199 : 1910;
  const accent = TIER_COLORS.wealth_builder;
  const isCurrent = currentPlan === "wealth_builder";

  return (
    <div style={{ background: "#111111", border: `1px solid ${accent}55`, borderRadius: 20, padding: 24, marginBottom: 16, position: "relative" }}>
      <div className="flex items-center justify-between">
        <h3 className="font-display text-white" style={{ fontSize: 20, fontWeight: 700 }}>Wealth Builder</h3>
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          {isCurrent && <span style={{ background: `${accent}20`, border: `0.5px solid ${accent}`, color: accent, fontFamily: "Inter", fontSize: 10, borderRadius: 999, padding: "3px 10px" }}>CURRENT PLAN</span>}
          <Zap size={16} color={accent} />
        </div>
      </div>
      <div className="flex items-baseline" style={{ marginTop: 12 }}>
        <span className="font-display" style={{ fontSize: 32, fontWeight: 700, color: accent }}>KES {price.toLocaleString()}</span>
        <span style={{ fontFamily: "Inter", fontSize: 13, color: "#A0A0A0", marginLeft: 6 }}>/{billing === "monthly" ? "month" : "year"}</span>
      </div>
      {billing === "annually" && <p style={{ fontFamily: "Inter", fontSize: 11, color: "#22C55E", marginTop: 4 }}>Save KES 478/year</p>}
      <div style={{ height: 1, background: `${accent}25`, margin: "16px 0" }} />
      <Feature ok text="5 active savings goals" accent={accent} />
      <Feature ok text="Advanced wealth projector (5-year)" accent={accent} />
      <Feature ok text="50 transactions per month" accent={accent} />
      <Feature ok text="Goal investing via Etica MMF" accent={accent} />
      <Feature ok text="WhatsApp goal reminders" accent={accent} />
      <Feature ok text="MILIKI Rank: up to Investor" accent={accent} />
      <Feature ok={false} text="Unlimited goals & transactions" />
      <Feature ok={false} text="Full portfolio tracker" />
      <Feature ok={false} text="AI financial insights" />
      <button onClick={() => onSelect(price)} style={{ width: "100%", height: 52, background: `linear-gradient(135deg, ${accent}, #8B6010)`, color: "#000000", border: "none", fontFamily: "Inter", fontSize: 14, fontWeight: 700, borderRadius: 12, marginTop: 8, cursor: "pointer" }}>
        {isCurrent ? "Current Plan" : "Upgrade to Wealth Builder"}
      </button>
    </div>
  );
}

// ── INVESTOR (DECOY) ──────────────────────────────────────────
function InvestorCard({ billing, onSelect, currentPlan }: { billing: Billing; onSelect: (price: number) => void; currentPlan: string }) {
  const price  = billing === "monthly" ? 399 : 3830;
  const accent = TIER_COLORS.investor;
  const isCurrent = currentPlan === "investor";

  return (
    <div style={{ background: "#111111", border: `2px solid ${accent}77`, borderRadius: 20, padding: 24, marginBottom: 16, position: "relative" }}>
      <div className="flex items-center justify-between">
        <h3 className="font-display text-white" style={{ fontSize: 20, fontWeight: 700 }}>Investor</h3>
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          {isCurrent && <span style={{ background: `${accent}20`, border: `0.5px solid ${accent}`, color: accent, fontFamily: "Inter", fontSize: 10, borderRadius: 999, padding: "3px 10px" }}>CURRENT PLAN</span>}
          <Star size={16} color={accent} />
        </div>
      </div>
      <div className="flex items-baseline" style={{ marginTop: 12 }}>
        <span className="font-display" style={{ fontSize: 32, fontWeight: 700, color: accent }}>KES {price.toLocaleString()}</span>
        <span style={{ fontFamily: "Inter", fontSize: 13, color: "#A0A0A0", marginLeft: 6 }}>/{billing === "monthly" ? "month" : "year"}</span>
      </div>
      {billing === "annually" && <p style={{ fontFamily: "Inter", fontSize: 11, color: "#22C55E", marginTop: 4 }}>Save KES 958/year</p>}
      <div style={{ height: 1, background: `${accent}25`, margin: "16px 0" }} />
      <Feature ok text="Everything in Wealth Builder" accent={accent} />
      <Feature ok text="Unlimited savings goals & transactions" accent={accent} />
      <Feature ok text="Full portfolio tracker" accent={accent} />
      <Feature ok text="Advanced wealth projector (10-year)" accent={accent} />
      <Feature ok text="Monthly financial health report" accent={accent} />
      <Feature ok text="Export data to PDF" accent={accent} />
      <Feature ok text="MILIKI Rank: up to Investor" accent={accent} />
      <Feature ok={false} text="AI financial insights (MILIKI AI)" />
      <Feature ok={false} text="Family account (add partner)" />
      <Feature ok={false} text="1 free IMA course per quarter" />
      <button onClick={() => onSelect(price)} style={{ width: "100%", height: 52, background: `linear-gradient(135deg, ${accent}, #707880)`, color: "#000000", border: "none", fontFamily: "Inter", fontSize: 14, fontWeight: 700, borderRadius: 12, marginTop: 8, cursor: "pointer" }}>
        {isCurrent ? "Current Plan" : "Upgrade to Investor"}
      </button>
    </div>
  );
}

// ── FINANCIAL FREE (TARGET) ───────────────────────────────────
function FinancialFreeCard({ billing, onSelect, currentPlan }: { billing: Billing; onSelect: (price: number) => void; currentPlan: string }) {
  const price  = billing === "monthly" ? 499 : 4790;
  const accent = TIER_COLORS.financial_free;
  const isCurrent = currentPlan === "financial_free";

  return (
    <div style={{
      background: "linear-gradient(145deg, #1C1A00, #111111)",
      border: `2px solid ${accent}`,
      borderRadius: 20, padding: 24, marginBottom: 16,
      position: "relative",
      boxShadow: `0 0 32px ${accent}22, inset 0 1px 0 ${accent}30`,
    }}>
      {/* Best Value badge */}
      <div style={{
        position: "absolute", top: -12, left: "50%", transform: "translateX(-50%)",
        background: `linear-gradient(135deg, ${accent}, #A8860C)`,
        color: "#000000", fontFamily: "Inter", fontSize: 10, fontWeight: 700,
        borderRadius: 999, padding: "4px 16px", letterSpacing: 1,
        whiteSpace: "nowrap",
      }}>
        BEST VALUE · RECOMMENDED
      </div>

      <div className="flex items-center justify-between">
        <h3 className="font-display text-white" style={{ fontSize: 20, fontWeight: 700 }}>Financial Free</h3>
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          {isCurrent && <span style={{ background: `${accent}20`, border: `0.5px solid ${accent}`, color: accent, fontFamily: "Inter", fontSize: 10, borderRadius: 999, padding: "3px 10px" }}>CURRENT PLAN</span>}
          <Crown size={18} color={accent} />
        </div>
      </div>

      <div className="flex items-baseline" style={{ marginTop: 12 }}>
        <span className="font-display" style={{ fontSize: 32, fontWeight: 700, color: accent }}>KES {price.toLocaleString()}</span>
        <span style={{ fontFamily: "Inter", fontSize: 13, color: "#A0A0A0", marginLeft: 6 }}>/{billing === "monthly" ? "month" : "year"}</span>
      </div>
      {billing === "annually" && <p style={{ fontFamily: "Inter", fontSize: 11, color: "#22C55E", marginTop: 4 }}>Save KES 1,198/year</p>}

      {/* Value highlight vs Investor */}
      <div style={{ background: "rgba(212,175,55,0.08)", border: "1px solid rgba(212,175,55,0.2)", borderRadius: 10, padding: "8px 12px", marginTop: 10 }}>
        <p style={{ fontFamily: "Inter", fontSize: 11, color: "#D4AF37", lineHeight: 1.5 }}>
          Only KES 100 more than Investor — includes MILIKI AI, Family account & IMA courses.
        </p>
      </div>

      <div style={{ height: 1, background: `${accent}25`, margin: "16px 0" }} />

      <Feature ok text="Everything in Investor" accent={accent} />
      <Feature ok text="AI-powered financial insights (MILIKI AI)" accent={accent} />
      <Feature ok text="Multi-currency portfolio tracking" accent={accent} />
      <Feature ok text="Family account (add partner)" accent={accent} />
      <Feature ok text="1 free IMA course per quarter" accent={accent} />
      <Feature ok text="Priority support" accent={accent} />
      <Feature ok text="Annual financial review report" accent={accent} />
      <Feature ok text="MILIKI Rank: Financial Free" accent={accent} />

      <button onClick={() => onSelect(price)} style={{
        width: "100%", height: 52,
        background: `linear-gradient(135deg, ${accent}, #A8860C)`,
        color: "#000000", border: "none",
        fontFamily: "Inter", fontSize: 14, fontWeight: 700,
        borderRadius: 12, marginTop: 8, cursor: "pointer",
        boxShadow: `0 4px 20px ${accent}44`,
      }}>
        {isCurrent ? "Current Plan" : "Go Financial Free"}
      </button>
    </div>
  );
}

function TrustSection() {
  return (
    <div className="flex flex-col items-center text-center" style={{ marginTop: 8, padding: "0 20px 40px" }}>
      <div className="flex items-center justify-center" style={{ gap: 24 }}>
        {[{ Icon: Shield, label: "Secure" }, { Icon: Lock, label: "Private" }, { Icon: RefreshCw, label: "Cancel Anytime" }].map((p) => (
          <div key={p.label} className="flex items-center" style={{ gap: 6 }}>
            <p.Icon size={16} color="#D4AF37" />
            <span style={{ fontFamily: "Inter", fontSize: 11, color: "#A0A0A0" }}>{p.label}</span>
          </div>
        ))}
      </div>
      <p style={{ fontFamily: "Inter", fontSize: 11, color: "#333333", lineHeight: 1.5, marginTop: 12, maxWidth: 280 }}>
        Payments processed securely via M-Pesa. Cancel your subscription at any time.
      </p>
    </div>
  );
}

// ── Celebration — the dopamine moment ───────────────────────────
// Fires once a plan change is confirmed. Deliberately NOT a plain toast:
// fireworks + confetti in the new tier's own colors, a status reveal,
// and copy that names what the person just became a member of — not
// just what they bought. This is the "VIP status" moment referenced
// throughout the brief.
type ConfettiPiece = { id: number; left: number; delay: number; duration: number; color: string; size: number; rotate: number };
type FireworkBurst = { id: number; left: number; top: number; delay: number; color: string };

function useCelebrationParticles(colors: string[], active: boolean) {
  return useMemo(() => {
    if (!active) return { confetti: [] as ConfettiPiece[], fireworks: [] as FireworkBurst[] };
    const confetti: ConfettiPiece[] = Array.from({ length: 46 }).map((_, i) => ({
      id: i,
      left: Math.random() * 100,
      delay: Math.random() * 0.6,
      duration: 2.4 + Math.random() * 1.6,
      color: colors[i % colors.length],
      size: 6 + Math.random() * 6,
      rotate: Math.random() * 360,
    }));
    const fireworks: FireworkBurst[] = Array.from({ length: 5 }).map((_, i) => ({
      id: i,
      left: 15 + Math.random() * 70,
      top: 10 + Math.random() * 45,
      delay: i * 0.35 + Math.random() * 0.2,
      color: colors[i % colors.length],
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
        @keyframes miliki-confetti-fall {
          0%   { transform: translateY(-10vh) rotate(0deg); opacity: 0; }
          8%   { opacity: 1; }
          100% { transform: translateY(110vh) rotate(540deg); opacity: 0.9; }
        }
        @keyframes miliki-firework-burst {
          0%   { transform: scale(0);   opacity: 0; }
          25%  { transform: scale(1);   opacity: 1; }
          100% { transform: scale(2.6); opacity: 0; }
        }
        @keyframes miliki-status-pop {
          0%   { transform: scale(0.7); opacity: 0; }
          60%  { transform: scale(1.06); opacity: 1; }
          100% { transform: scale(1); opacity: 1; }
        }
        @keyframes miliki-shimmer-sweep {
          0%   { transform: translateX(-120%) skewX(-15deg); }
          100% { transform: translateX(220%) skewX(-15deg); }
        }
      `}</style>

      {/* Confetti layer */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden">
        {confetti.map((c) => (
          <span key={c.id} style={{
            position: "absolute", top: 0, left: `${c.left}%`,
            width: c.size, height: c.size * 0.4, background: c.color,
            borderRadius: 2, opacity: 0,
            animation: `miliki-confetti-fall ${c.duration}s ease-in ${c.delay}s forwards`,
            transform: `rotate(${c.rotate}deg)`,
          }} />
        ))}
        {fireworks.map((f) => (
          <span key={f.id} style={{
            position: "absolute", left: `${f.left}%`, top: `${f.top}%`,
            width: 90, height: 90, borderRadius: "50%",
            background: `radial-gradient(circle, ${f.color}AA 0%, ${f.color}00 70%)`,
            opacity: 0, animation: `miliki-firework-burst 1.1s ease-out ${f.delay}s forwards`,
          }} />
        ))}
      </div>

      {/* Status reveal card */}
      <div style={{
        position: "relative", width: "100%", maxWidth: 340,
        background: "linear-gradient(160deg, #1C1A00, #0A0A0A)",
        border: `1.5px solid ${meta.confettiColors[0]}`,
        borderRadius: 24, padding: "32px 24px 24px",
        boxShadow: `0 0 60px ${meta.confettiColors[0]}33`,
        animation: "miliki-status-pop 0.5s cubic-bezier(0.34,1.56,0.64,1) forwards",
        overflow: "hidden", textAlign: "center",
      }}>
        <div style={{ position: "absolute", inset: 0, overflow: "hidden", pointerEvents: "none" }}>
          <div style={{ position: "absolute", top: 0, bottom: 0, width: "40%", background: "linear-gradient(90deg, transparent, rgba(255,255,255,0.08), transparent)", animation: "miliki-shimmer-sweep 2.6s ease-in-out infinite" }} />
        </div>

        <div className="flex items-center justify-center" style={{
          width: 64, height: 64, borderRadius: "50%", margin: "0 auto",
          background: `linear-gradient(135deg, ${meta.confettiColors[0]}, #0A0A0A)`,
          border: `1px solid ${meta.confettiColors[0]}`,
        }}>
          <Icon size={28} color="#FFFFFF" />
        </div>

        <p style={{ fontFamily: "Inter", fontSize: 10, letterSpacing: 3, color: meta.confettiColors[0], marginTop: 16 }}>
          STATUS UNLOCKED
        </p>
        <h2 className="font-display text-white" style={{ fontSize: 24, fontWeight: 700, marginTop: 6, lineHeight: 1.25 }}>
          {meta.headline}
        </h2>
        <p style={{ fontFamily: "Inter", fontSize: 13, color: "#B0B0B0", lineHeight: 1.6, marginTop: 10 }}>
          {meta.sub}
        </p>

        <span style={{
          display: "inline-flex", alignItems: "center", gap: 6, marginTop: 18,
          background: `${meta.confettiColors[0]}18`, border: `1px solid ${meta.confettiColors[0]}55`,
          color: meta.confettiColors[0], fontFamily: "Inter", fontSize: 11, fontWeight: 700,
          borderRadius: 999, padding: "6px 14px", letterSpacing: 0.5,
        }}>
          <PartyPopper size={13} /> {meta.statusLabel}
        </span>

        <button onClick={onDone} style={{
          width: "100%", height: 50, marginTop: 24,
          background: `linear-gradient(135deg, ${meta.confettiColors[0]}, #8B6010)`,
          color: "#000000", border: "none", borderRadius: 12,
          fontFamily: "Inter", fontSize: 14, fontWeight: 700, cursor: "pointer",
        }}>
          Enter MILIKI as {meta.statusLabel.split(" ")[0]}
        </button>
      </div>
    </div>
  );
}

function PremiumCheckoutModal({ plan, billing, onClose }: { plan: { name: string; price: number } | null; billing: Billing; onClose: () => void }) {
  const [method, setMethod] = useState<PaymentMethod>("mpesa");
  if (!plan) return null;

  const handleLockoutClick = (providerName: string) => {
    toast.info(`${providerName} integration is undergoing final API security and merchant compliance verification.`);
  };

  const PROVIDERS: Record<PaymentMethod, { name: string; badge: string; sub: string; color: string; bg: string; border: string; icon: typeof Smartphone; placeholder: string; buttonText: string }> = {
    mpesa:   { name: "M-Pesa Express",   badge: "M-PESA",   sub: "Safaricom STK Express",         color: "#52B743", bg: "rgba(82,183,67,0.1)",   border: "rgba(82,183,67,0.3)",   icon: Smartphone,  placeholder: "🔒 0712 ... (Safaricom Daraja API Rollout)",       buttonText: "Trigger STK Push (Soon)" },
    airtel:  { name: "Airtel Money",     badge: "airtel",   sub: "Airtel Open API",               color: "#E50914", bg: "rgba(229,9,20,0.1)",    border: "rgba(229,9,20,0.3)",    icon: Phone,       placeholder: "🔒 0733 ... (Airtel Merchant Rollout)",            buttonText: "Authorize Airtel Money (Soon)" },
    visa:    { name: "Visa / Mastercard",badge: "VISA",     sub: "Cybersource Secure Gateway",    color: "#1A1F71", bg: "rgba(26,31,113,0.2)",   border: "rgba(59,130,246,0.4)",  icon: CreditCard,  placeholder: "•••• •••• •••• ••••  (MM/YY · CVC)",              buttonText: "Authenticate Card (Soon)" },
    bank:    { name: "Bank Transfer",    badge: "BANK",     sub: "Pesalink / RTGS Institutional", color: "#8B5CF6", bg: "rgba(139,92,246,0.1)",  border: "rgba(139,92,246,0.3)",  icon: Building2,   placeholder: "🔒 Select Bank (KCB / Equity / NCBA · Soon)",       buttonText: "Generate Pesalink ID (Soon)" },
    binance: { name: "Binance Pay",      badge: "BINANCE",  sub: "Web3 Merchant Pay ID",          color: "#F0B90B", bg: "rgba(240,185,11,0.1)",  border: "rgba(240,185,11,0.3)",  icon: Hexagon,     placeholder: "🔒 Binance Pay ID / USDT (BEP20) Rollout",          buttonText: "Connect Web3 Wallet (Soon)" },
  };

  const active = PROVIDERS[method];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-md px-4">
      <div className="w-full max-w-[360px] bg-[#111111] rounded-2xl p-5 relative border shadow-2xl overflow-hidden flex flex-col max-h-[90vh]" style={{ borderColor: active.border, boxShadow: `0 16px 40px -8px ${active.color}25` }} onClick={(e) => e.stopPropagation()}>
        <button onClick={onClose} className="absolute top-4 right-4 text-gray-400 hover:text-white cursor-pointer z-20" style={{ background: "none", border: "none" }}>
          <X size={18} />
        </button>
        <div className="flex items-center justify-between mb-3 pr-6">
          <span className="text-xs font-bold tracking-wider text-gray-400 uppercase">Secure Checkout</span>
          <span className="bg-amber-500/10 border border-amber-500/30 text-amber-400 text-[10px] font-extrabold px-2.5 py-0.5 rounded-full uppercase tracking-widest animate-pulse">Coming Soon</span>
        </div>
        <div className="bg-[#1A1A1A] rounded-xl p-3.5 mb-4 border border-white/5 flex items-center justify-between">
          <div>
            <h4 className="font-display text-white text-base font-bold">Upgrade to {plan.name}</h4>
            <p className="text-[11px] text-gray-400">Billed {billing === "monthly" ? "monthly" : "annually"}</p>
          </div>
          <span className="font-display text-xl font-extrabold" style={{ color: active.color }}>KES {plan.price.toLocaleString()}</span>
        </div>
        <p className="text-[11px] font-bold text-gray-400 mb-2 uppercase tracking-wider">Select Payment Rail</p>
        <div className="grid grid-cols-3 gap-1.5 mb-4 overflow-y-auto max-h-[140px] p-0.5">
          {(Object.keys(PROVIDERS) as PaymentMethod[]).map((key) => {
            const p = PROVIDERS[key]; const isSelected = method === key; const MIcon = p.icon;
            return (
              <button key={key} onClick={() => setMethod(key)} className="flex flex-col items-center justify-center p-2 rounded-xl border transition-all duration-150 cursor-pointer" style={{ background: isSelected ? p.bg : "#161616", borderColor: isSelected ? p.color : "rgba(255,255,255,0.05)", color: isSelected ? "#FFFFFF" : "#777777" }}>
                <MIcon size={16} style={{ color: isSelected ? p.color : "#777777" }} className="mb-1" />
                <span className="text-[10px] font-bold tracking-tight text-center leading-none">{p.name.split(" ")[0]}</span>
              </button>
            );
          })}
        </div>
        <div className="flex items-center gap-2 px-3 py-2 rounded-xl mb-3 border" style={{ background: active.bg, borderColor: active.border }}>
          <span className="font-black italic px-1.5 py-0.5 rounded text-[10px] tracking-tight text-black" style={{ background: active.color }}>{active.badge}</span>
          <span className="text-xs font-bold truncate" style={{ color: active.color }}>{active.sub}</span>
        </div>
        <div onClick={() => handleLockoutClick(active.name)} className="flex flex-col gap-2.5 cursor-pointer group my-1">
          <div>
            <label className="text-[11px] text-gray-400 block mb-1">Account / Billing Credential</label>
            <input type="text" disabled placeholder={active.placeholder} className="w-full bg-[#161616] border border-white/5 rounded-xl px-3.5 py-3 text-gray-500 text-xs font-mono cursor-not-allowed select-none" />
          </div>
          <button type="button" disabled className="w-full text-black font-extrabold py-3.5 rounded-xl mt-1 flex items-center justify-center gap-2 cursor-not-allowed opacity-80" style={{ background: active.color }}>
            <Lock size={14} className="text-black flex-shrink-0" />
            <span className="text-xs tracking-wide truncate">{active.buttonText}</span>
          </button>
        </div>
        <div className="mt-4 p-3 rounded-xl bg-amber-500/5 border border-amber-500/20 flex items-start gap-2.5">
          <AlertCircle size={15} className="text-amber-400 flex-shrink-0 mt-0.5" />
          <p className="text-[11px] text-gray-300 leading-relaxed">We are continuing our rollout integration from the Google Play Store and secure merchant APIs. Live automated billing unlocks soon!</p>
        </div>
      </div>
    </div>
  );
}

// ── MAIN ──────────────────────────────────────────────────────
export function SubscriptionScreen() {
  const navigate = useNavigate();
  const [billing, setBilling] = useState<Billing>("monthly");
  const [selectedPlan, setSelectedPlan] = useState<{ name: string; price: number } | null>(null);
  const [celebratingPlan, setCelebratingPlan] = useState<string | null>(null);
  const { data: profile } = useProfile();
  const currentPlan = profile?.plan ?? "starter";

  /**
   * Confirms a plan change and fires the celebration moment.
   *
   * NOT WIRED to a live "Pay" button yet — M-Pesa/Airtel/Visa/Bank/Binance
   * rails are all still "Coming Soon" in PremiumCheckoutModal below, and
   * this screen must never claim a payment succeeded when it didn't.
   * Once the Daraja STK callback (or equivalent webhook) confirms payment,
   * call this exact function from that success handler:
   *
   *   await completeUpgrade("wealth_builder");
   */
  async function completeUpgrade(planKey: keyof typeof PLAN_RANK_MAP) {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;
      const { error } = await supabase.from("profiles").update({ plan: planKey }).eq("id", user.id);
      if (error) throw error;
      setCelebratingPlan(planKey);
    } catch (e) {
      notify.error("Could not update your plan. Please try again.");
    }
  }

  // Pick up a celebration queued from elsewhere (e.g. a payment redirect
  // landing back on this screen) so the fireworks always get shown once.
  useEffect(() => {
    const pending = consumePendingCelebration();
    if (pending) setCelebratingPlan(pending);
  }, []);

  return (
    <div className="flex flex-col h-[100dvh] overflow-y-auto bg-background animate-fade-in relative">
      <Header />
      <Hero currentPlan={currentPlan} />
      <BillingToggle value={billing} onChange={setBilling} />
      <div style={{ padding: "20px 20px 0" }}>
        <StarterCard currentPlan={currentPlan} />
        <WealthBuilderCard billing={billing} onSelect={(price) => setSelectedPlan({ name: "Wealth Builder", price })} currentPlan={currentPlan} />
        <InvestorCard billing={billing} onSelect={(price) => setSelectedPlan({ name: "Investor", price })} currentPlan={currentPlan} />
        <FinancialFreeCard billing={billing} onSelect={(price) => setSelectedPlan({ name: "Financial Free", price })} currentPlan={currentPlan} />
      </div>
      <TrustSection />
      <PremiumCheckoutModal plan={selectedPlan} billing={billing} onClose={() => setSelectedPlan(null)} />
      <CelebrationModal
        planKey={celebratingPlan}
        onDone={() => { setCelebratingPlan(null); navigate({ to: "/profile" }); }}
      />
    </div>
  );
}import { useState, useEffect, useMemo } from "react";
import { useNavigate } from "@tanstack/react-router";
import { toast } from "sonner";
import {
  ChevronLeft, Crown, Check, X, Star, Shield, Lock,
  RefreshCw, AlertCircle, Smartphone, Phone, CreditCard,
  Building2, Hexagon, Zap, PartyPopper,
} from "lucide-react";
import { useProfile } from "@/hooks/useMilikiData";
import { supabase } from "@/integrations/supabase/client";
import { notify } from "@/lib/notify";

type Billing = "monthly" | "annually";
type PaymentMethod = "mpesa" | "airtel" | "visa" | "bank" | "binance";

// ── Brand gold — used for all universal chrome (badges, borders, icons)
// so the app never loses its premium identity, regardless of plan tier.
export const BRAND_GOLD = "#D4AF37";

// ── Plan → Rank mapping ─────────────────────────────────────────
// Rank is now a direct reflection of the PAID plan — not an achievement
// that silently advances a free user past their actual tier. A Starter
// user stays "Starter" in rank/UI until they actually upgrade, even if
// their activity already qualifies them (see "claim your rank" CTA in
// ProfileScreen, which uses this to drive conversion honestly).
export const PLAN_RANK_MAP: Record<string, string> = {
  starter:        "Starter",
  wealth_builder: "Wealth Builder",
  investor:       "Investor",
  financial_free: "Financial Free",
};

// ── Plan → max rank allowed (kept for any legacy callers) ───────
export const PLAN_MAX_RANK: Record<string, string> = {
  starter:        "Starter",
  wealth_builder: "Wealth Builder",
  investor:       "Investor",
  financial_free: "Financial Free",
};

// ── Tier accent colors ────────────────────────────────────────
const TIER_COLORS: Record<string, string> = {
  starter:        "#888888",
  wealth_builder: "#C09040",   // bronze/copper
  investor:       "#A0A8B0",   // silver/platinum
  financial_free: "#D4AF37",   // gold
};

// ── Tier celebration copy — this is the "VIP status" moment.      ──
// Each tier gets its own identity, headline, and status label so the
// upgrade feels like joining something, not just paying for features.
export const TIER_META: Record<string, {
  statusLabel: string; headline: string; sub: string; icon: typeof Crown; confettiColors: string[];
}> = {
  wealth_builder: {
    statusLabel: "Wealth Builder Member",
    headline: "You're Building Real Wealth.",
    sub: "Welcome to the inner circle of disciplined wealth builders. Your MILIKI Rank just leveled up.",
    icon: Zap,
    confettiColors: ["#C09040", "#D4AF37", "#F4D06F", "#FFFFFF"],
  },
  investor: {
    statusLabel: "Investor — Priority Access",
    headline: "Welcome, Investor.",
    sub: "You've just joined the tier reserved for Kenya's most serious wealth builders. Full portfolio access, unlocked.",
    icon: Star,
    confettiColors: ["#A0A8B0", "#D4AF37", "#E8EAED", "#FFFFFF"],
  },
  financial_free: {
    statusLabel: "Financial Free — Elite Member",
    headline: "Welcome to Financial Freedom.",
    sub: "You now hold MILIKI's highest rank. AI-powered insights, family accounts, priority everything — this is Elite status.",
    icon: Crown,
    confettiColors: ["#D4AF37", "#F4D06F", "#FFFFFF", "#A8860C"],
  },
};

// ── Celebration handoff between screens ─────────────────────────
const CELEBRATION_KEY = "miliki_celebrate_plan";

/** Call this the moment a plan change is confirmed (e.g. from a payment
 *  webhook / STK callback handler) to queue the celebration moment. */
export function queueUpgradeCelebration(planKey: string) {
  try { sessionStorage.setItem(CELEBRATION_KEY, planKey); } catch { /* noop */ }
}

/** Reads + clears any pending celebration. Used by ProfileScreen so the
 *  fireworks moment survives the redirect back from checkout. */
export function consumePendingCelebration(): string | null {
  try {
    const plan = sessionStorage.getItem(CELEBRATION_KEY);
    if (plan) sessionStorage.removeItem(CELEBRATION_KEY);
    return plan;
  } catch { return null; }
}

function Header() {
  const navigate = useNavigate();
  return (
    <div style={{ padding: "16px 20px", position: "relative", borderBottom: "1px solid rgba(212,175,55,0.1)", display: "flex", alignItems: "center" }}>
      <button onClick={() => navigate({ to: "/profile" })} style={{ background: "transparent", padding: 0, display: "flex", alignItems: "center", border: "none", cursor: "pointer" }} aria-label="Back">
        <ChevronLeft size={20} color="#D4AF37" />
      </button>
      <h1 className="font-display text-white" style={{ position: "absolute", left: 0, right: 0, textAlign: "center", fontSize: 22, fontWeight: 700, pointerEvents: "none" }}>
        Choose Your Plan
      </h1>
    </div>
  );
}

function Hero({ currentPlan }: { currentPlan: string }) {
  const planLabel = {
    starter: "Starter", wealth_builder: "Wealth Builder",
    investor: "Investor", financial_free: "Financial Free",
  }[currentPlan] ?? "Starter";

  return (
    <div style={{ background: "linear-gradient(135deg, #1A1A0A, #0A0A0A)", borderBottom: "1px solid rgba(212,175,55,0.15)", padding: "24px 20px" }} className="flex flex-col items-center text-center">
      <Crown size={32} color="#D4AF37" />
      <h2 className="font-display text-white" style={{ fontSize: 24, fontWeight: 700, marginTop: 12 }}>Own Your Wealth. Fully.</h2>
      <p style={{ fontFamily: "Inter", fontSize: 13, color: "#A0A0A0", maxWidth: 280, marginTop: 8, lineHeight: 1.6 }}>
        Upgrade your MILIKI plan and unlock the tools that serious wealth builders use.
      </p>
      <div style={{ background: "rgba(212,175,55,0.1)", border: "1px solid rgba(212,175,55,0.3)", borderRadius: 999, padding: "6px 16px", marginTop: 16, fontFamily: "Inter", fontSize: 12, color: "#D4AF37" }}>
        Current Plan: {planLabel}
      </div>
    </div>
  );
}

function BillingToggle({ value, onChange }: { value: Billing; onChange: (v: Billing) => void }) {
  const pill = (label: string, key: Billing) => {
    const active = value === key;
    return (
      <button onClick={() => onChange(key)} style={{ padding: "8px 20px", borderRadius: 999, fontFamily: "Inter", fontSize: 13, fontWeight: active ? 700 : 500, color: active ? "#000000" : "#A0A0A0", background: active ? "linear-gradient(135deg, #D4AF37, #A8860C)" : "transparent", border: "none", cursor: "pointer" }}>
        {label}
      </button>
    );
  };
  return (
    <div className="flex flex-col items-center" style={{ marginTop: 20 }}>
      <div className="flex" style={{ background: "#1A1A1A", borderRadius: 999, padding: 4, overflow: "hidden" }}>
        {pill("Monthly", "monthly")}
        {pill("Annually", "annually")}
      </div>
      <p style={{ fontFamily: "Inter", fontSize: 11, color: "#22C55E", marginTop: 8, fontWeight: 600 }}>Save 20% with annual billing</p>
    </div>
  );
}

function Feature({ ok, text, accent }: { ok: boolean; text: string; accent?: string }) {
  return (
    <div className="flex items-center" style={{ gap: 12, marginBottom: 10 }}>
      {ok
        ? <Check size={14} color={accent ?? "#22C55E"} />
        : <X size={14} color="#333333" />}
      <span style={{ fontFamily: "Inter", fontSize: 13, color: ok ? "#FFFFFF" : "#555555" }}>{text}</span>
    </div>
  );
}

// ── STARTER ───────────────────────────────────────────────────
function StarterCard({ currentPlan }: { currentPlan: string }) {
  const isCurrent = currentPlan === "starter";
  return (
    <div style={{ background: "#111111", border: "1px solid #2A2A2A", borderRadius: 20, padding: 24, marginBottom: 16 }}>
      <div className="flex items-center justify-between">
        <h3 className="font-display text-white" style={{ fontSize: 20, fontWeight: 700 }}>Starter</h3>
        {isCurrent && (
          <span style={{ background: "rgba(212,175,55,0.1)", border: "0.5px solid #D4AF37", color: "#D4AF37", fontFamily: "Inter", fontSize: 10, borderRadius: 999, padding: "3px 10px" }}>CURRENT PLAN</span>
        )}
      </div>
      <div className="flex items-baseline" style={{ marginTop: 12 }}>
        <span className="font-display text-white" style={{ fontSize: 32, fontWeight: 700 }}>Free</span>
        <span style={{ fontFamily: "Inter", fontSize: 13, color: "#A0A0A0", marginLeft: 8 }}>Forever</span>
      </div>
      <div style={{ height: 1, background: "#1A1A1A", margin: "16px 0" }} />
      <Feature ok text="2 active savings goals" />
      <Feature ok text="Basic wealth projector" />
      <Feature ok text="20 transactions per month" />
      <Feature ok text="Financial health score (view only)" />
      <Feature ok text="1 wealth tip per day" />
      <Feature ok text="MILIKI Rank: up to Wealth Builder" />
      <Feature ok={false} text="Unlimited goals" />
      <Feature ok={false} text="Portfolio tracker" />
      <Feature ok={false} text="Goal investing via Etica MMF" />
      <Feature ok={false} text="Financial reports" />
      <Feature ok={false} text="AI financial insights" />
      <button disabled style={{ width: "100%", height: 48, background: "#1A1A1A", border: "1px solid #2A2A2A", color: "#555555", fontFamily: "Inter", fontSize: 13, fontWeight: 700, borderRadius: 12, cursor: "default", marginTop: 8 }}>
        {isCurrent ? "Current Plan" : "Starter"}
      </button>
    </div>
  );
}

// ── WEALTH BUILDER ────────────────────────────────────────────
function WealthBuilderCard({ billing, onSelect, currentPlan }: { billing: Billing; onSelect: (price: number) => void; currentPlan: string }) {
  const price  = billing === "monthly" ? 199 : 1910;
  const accent = TIER_COLORS.wealth_builder;
  const isCurrent = currentPlan === "wealth_builder";

  return (
    <div style={{ background: "#111111", border: `1px solid ${accent}55`, borderRadius: 20, padding: 24, marginBottom: 16, position: "relative" }}>
      <div className="flex items-center justify-between">
        <h3 className="font-display text-white" style={{ fontSize: 20, fontWeight: 700 }}>Wealth Builder</h3>
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          {isCurrent && <span style={{ background: `${accent}20`, border: `0.5px solid ${accent}`, color: accent, fontFamily: "Inter", fontSize: 10, borderRadius: 999, padding: "3px 10px" }}>CURRENT PLAN</span>}
          <Zap size={16} color={accent} />
        </div>
      </div>
      <div className="flex items-baseline" style={{ marginTop: 12 }}>
        <span className="font-display" style={{ fontSize: 32, fontWeight: 700, color: accent }}>KES {price.toLocaleString()}</span>
        <span style={{ fontFamily: "Inter", fontSize: 13, color: "#A0A0A0", marginLeft: 6 }}>/{billing === "monthly" ? "month" : "year"}</span>
      </div>
      {billing === "annually" && <p style={{ fontFamily: "Inter", fontSize: 11, color: "#22C55E", marginTop: 4 }}>Save KES 478/year</p>}
      <div style={{ height: 1, background: `${accent}25`, margin: "16px 0" }} />
      <Feature ok text="5 active savings goals" accent={accent} />
      <Feature ok text="Advanced wealth projector (5-year)" accent={accent} />
      <Feature ok text="50 transactions per month" accent={accent} />
      <Feature ok text="Goal investing via Etica MMF" accent={accent} />
      <Feature ok text="WhatsApp goal reminders" accent={accent} />
      <Feature ok text="MILIKI Rank: up to Investor" accent={accent} />
      <Feature ok={false} text="Unlimited goals & transactions" />
      <Feature ok={false} text="Full portfolio tracker" />
      <Feature ok={false} text="AI financial insights" />
      <button onClick={() => onSelect(price)} style={{ width: "100%", height: 52, background: `linear-gradient(135deg, ${accent}, #8B6010)`, color: "#000000", border: "none", fontFamily: "Inter", fontSize: 14, fontWeight: 700, borderRadius: 12, marginTop: 8, cursor: "pointer" }}>
        {isCurrent ? "Current Plan" : "Upgrade to Wealth Builder"}
      </button>
    </div>
  );
}

// ── INVESTOR (DECOY) ──────────────────────────────────────────
function InvestorCard({ billing, onSelect, currentPlan }: { billing: Billing; onSelect: (price: number) => void; currentPlan: string }) {
  const price  = billing === "monthly" ? 399 : 3830;
  const accent = TIER_COLORS.investor;
  const isCurrent = currentPlan === "investor";

  return (
    <div style={{ background: "#111111", border: `2px solid ${accent}77`, borderRadius: 20, padding: 24, marginBottom: 16, position: "relative" }}>
      <div className="flex items-center justify-between">
        <h3 className="font-display text-white" style={{ fontSize: 20, fontWeight: 700 }}>Investor</h3>
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          {isCurrent && <span style={{ background: `${accent}20`, border: `0.5px solid ${accent}`, color: accent, fontFamily: "Inter", fontSize: 10, borderRadius: 999, padding: "3px 10px" }}>CURRENT PLAN</span>}
          <Star size={16} color={accent} />
        </div>
      </div>
      <div className="flex items-baseline" style={{ marginTop: 12 }}>
        <span className="font-display" style={{ fontSize: 32, fontWeight: 700, color: accent }}>KES {price.toLocaleString()}</span>
        <span style={{ fontFamily: "Inter", fontSize: 13, color: "#A0A0A0", marginLeft: 6 }}>/{billing === "monthly" ? "month" : "year"}</span>
      </div>
      {billing === "annually" && <p style={{ fontFamily: "Inter", fontSize: 11, color: "#22C55E", marginTop: 4 }}>Save KES 958/year</p>}
      <div style={{ height: 1, background: `${accent}25`, margin: "16px 0" }} />
      <Feature ok text="Everything in Wealth Builder" accent={accent} />
      <Feature ok text="Unlimited savings goals & transactions" accent={accent} />
      <Feature ok text="Full portfolio tracker" accent={accent} />
      <Feature ok text="Advanced wealth projector (10-year)" accent={accent} />
      <Feature ok text="Monthly financial health report" accent={accent} />
      <Feature ok text="Export data to PDF" accent={accent} />
      <Feature ok text="MILIKI Rank: up to Investor" accent={accent} />
      <Feature ok={false} text="AI financial insights (MILIKI AI)" />
      <Feature ok={false} text="Family account (add partner)" />
      <Feature ok={false} text="1 free IMA course per quarter" />
      <button onClick={() => onSelect(price)} style={{ width: "100%", height: 52, background: `linear-gradient(135deg, ${accent}, #707880)`, color: "#000000", border: "none", fontFamily: "Inter", fontSize: 14, fontWeight: 700, borderRadius: 12, marginTop: 8, cursor: "pointer" }}>
        {isCurrent ? "Current Plan" : "Upgrade to Investor"}
      </button>
    </div>
  );
}

// ── FINANCIAL FREE (TARGET) ───────────────────────────────────
function FinancialFreeCard({ billing, onSelect, currentPlan }: { billing: Billing; onSelect: (price: number) => void; currentPlan: string }) {
  const price  = billing === "monthly" ? 499 : 4790;
  const accent = TIER_COLORS.financial_free;
  const isCurrent = currentPlan === "financial_free";

  return (
    <div style={{
      background: "linear-gradient(145deg, #1C1A00, #111111)",
      border: `2px solid ${accent}`,
      borderRadius: 20, padding: 24, marginBottom: 16,
      position: "relative",
      boxShadow: `0 0 32px ${accent}22, inset 0 1px 0 ${accent}30`,
    }}>
      {/* Best Value badge */}
      <div style={{
        position: "absolute", top: -12, left: "50%", transform: "translateX(-50%)",
        background: `linear-gradient(135deg, ${accent}, #A8860C)`,
        color: "#000000", fontFamily: "Inter", fontSize: 10, fontWeight: 700,
        borderRadius: 999, padding: "4px 16px", letterSpacing: 1,
        whiteSpace: "nowrap",
      }}>
        BEST VALUE · RECOMMENDED
      </div>

      <div className="flex items-center justify-between">
        <h3 className="font-display text-white" style={{ fontSize: 20, fontWeight: 700 }}>Financial Free</h3>
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          {isCurrent && <span style={{ background: `${accent}20`, border: `0.5px solid ${accent}`, color: accent, fontFamily: "Inter", fontSize: 10, borderRadius: 999, padding: "3px 10px" }}>CURRENT PLAN</span>}
          <Crown size={18} color={accent} />
        </div>
      </div>

      <div className="flex items-baseline" style={{ marginTop: 12 }}>
        <span className="font-display" style={{ fontSize: 32, fontWeight: 700, color: accent }}>KES {price.toLocaleString()}</span>
        <span style={{ fontFamily: "Inter", fontSize: 13, color: "#A0A0A0", marginLeft: 6 }}>/{billing === "monthly" ? "month" : "year"}</span>
      </div>
      {billing === "annually" && <p style={{ fontFamily: "Inter", fontSize: 11, color: "#22C55E", marginTop: 4 }}>Save KES 1,198/year</p>}

      {/* Value highlight vs Investor */}
      <div style={{ background: "rgba(212,175,55,0.08)", border: "1px solid rgba(212,175,55,0.2)", borderRadius: 10, padding: "8px 12px", marginTop: 10 }}>
        <p style={{ fontFamily: "Inter", fontSize: 11, color: "#D4AF37", lineHeight: 1.5 }}>
          Only KES 100 more than Investor — includes MILIKI AI, Family account & IMA courses.
        </p>
      </div>

      <div style={{ height: 1, background: `${accent}25`, margin: "16px 0" }} />

      <Feature ok text="Everything in Investor" accent={accent} />
      <Feature ok text="AI-powered financial insights (MILIKI AI)" accent={accent} />
      <Feature ok text="Multi-currency portfolio tracking" accent={accent} />
      <Feature ok text="Family account (add partner)" accent={accent} />
      <Feature ok text="1 free IMA course per quarter" accent={accent} />
      <Feature ok text="Priority support" accent={accent} />
      <Feature ok text="Annual financial review report" accent={accent} />
      <Feature ok text="MILIKI Rank: Financial Free" accent={accent} />

      <button onClick={() => onSelect(price)} style={{
        width: "100%", height: 52,
        background: `linear-gradient(135deg, ${accent}, #A8860C)`,
        color: "#000000", border: "none",
        fontFamily: "Inter", fontSize: 14, fontWeight: 700,
        borderRadius: 12, marginTop: 8, cursor: "pointer",
        boxShadow: `0 4px 20px ${accent}44`,
      }}>
        {isCurrent ? "Current Plan" : "Go Financial Free"}
      </button>
    </div>
  );
}

function TrustSection() {
  return (
    <div className="flex flex-col items-center text-center" style={{ marginTop: 8, padding: "0 20px 40px" }}>
      <div className="flex items-center justify-center" style={{ gap: 24 }}>
        {[{ Icon: Shield, label: "Secure" }, { Icon: Lock, label: "Private" }, { Icon: RefreshCw, label: "Cancel Anytime" }].map((p) => (
          <div key={p.label} className="flex items-center" style={{ gap: 6 }}>
            <p.Icon size={16} color="#D4AF37" />
            <span style={{ fontFamily: "Inter", fontSize: 11, color: "#A0A0A0" }}>{p.label}</span>
          </div>
        ))}
      </div>
      <p style={{ fontFamily: "Inter", fontSize: 11, color: "#333333", lineHeight: 1.5, marginTop: 12, maxWidth: 280 }}>
        Payments processed securely via M-Pesa. Cancel your subscription at any time.
      </p>
    </div>
  );
}

// ── Celebration — the dopamine moment ───────────────────────────
// Fires once a plan change is confirmed. Deliberately NOT a plain toast:
// fireworks + confetti in the new tier's own colors, a status reveal,
// and copy that names what the person just became a member of — not
// just what they bought. This is the "VIP status" moment referenced
// throughout the brief.
type ConfettiPiece = { id: number; left: number; delay: number; duration: number; color: string; size: number; rotate: number };
type FireworkBurst = { id: number; left: number; top: number; delay: number; color: string };

function useCelebrationParticles(colors: string[], active: boolean) {
  return useMemo(() => {
    if (!active) return { confetti: [] as ConfettiPiece[], fireworks: [] as FireworkBurst[] };
    const confetti: ConfettiPiece[] = Array.from({ length: 46 }).map((_, i) => ({
      id: i,
      left: Math.random() * 100,
      delay: Math.random() * 0.6,
      duration: 2.4 + Math.random() * 1.6,
      color: colors[i % colors.length],
      size: 6 + Math.random() * 6,
      rotate: Math.random() * 360,
    }));
    const fireworks: FireworkBurst[] = Array.from({ length: 5 }).map((_, i) => ({
      id: i,
      left: 15 + Math.random() * 70,
      top: 10 + Math.random() * 45,
      delay: i * 0.35 + Math.random() * 0.2,
      color: colors[i % colors.length],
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
        @keyframes miliki-confetti-fall {
          0%   { transform: translateY(-10vh) rotate(0deg); opacity: 0; }
          8%   { opacity: 1; }
          100% { transform: translateY(110vh) rotate(540deg); opacity: 0.9; }
        }
        @keyframes miliki-firework-burst {
          0%   { transform: scale(0);   opacity: 0; }
          25%  { transform: scale(1);   opacity: 1; }
          100% { transform: scale(2.6); opacity: 0; }
        }
        @keyframes miliki-status-pop {
          0%   { transform: scale(0.7); opacity: 0; }
          60%  { transform: scale(1.06); opacity: 1; }
          100% { transform: scale(1); opacity: 1; }
        }
        @keyframes miliki-shimmer-sweep {
          0%   { transform: translateX(-120%) skewX(-15deg); }
          100% { transform: translateX(220%) skewX(-15deg); }
        }
      `}</style>

      {/* Confetti layer */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden">
        {confetti.map((c) => (
          <span key={c.id} style={{
            position: "absolute", top: 0, left: `${c.left}%`,
            width: c.size, height: c.size * 0.4, background: c.color,
            borderRadius: 2, opacity: 0,
            animation: `miliki-confetti-fall ${c.duration}s ease-in ${c.delay}s forwards`,
            transform: `rotate(${c.rotate}deg)`,
          }} />
        ))}
        {fireworks.map((f) => (
          <span key={f.id} style={{
            position: "absolute", left: `${f.left}%`, top: `${f.top}%`,
            width: 90, height: 90, borderRadius: "50%",
            background: `radial-gradient(circle, ${f.color}AA 0%, ${f.color}00 70%)`,
            opacity: 0, animation: `miliki-firework-burst 1.1s ease-out ${f.delay}s forwards`,
          }} />
        ))}
      </div>

      {/* Status reveal card */}
      <div style={{
        position: "relative", width: "100%", maxWidth: 340,
        background: "linear-gradient(160deg, #1C1A00, #0A0A0A)",
        border: `1.5px solid ${meta.confettiColors[0]}`,
        borderRadius: 24, padding: "32px 24px 24px",
        boxShadow: `0 0 60px ${meta.confettiColors[0]}33`,
        animation: "miliki-status-pop 0.5s cubic-bezier(0.34,1.56,0.64,1) forwards",
        overflow: "hidden", textAlign: "center",
      }}>
        <div style={{ position: "absolute", inset: 0, overflow: "hidden", pointerEvents: "none" }}>
          <div style={{ position: "absolute", top: 0, bottom: 0, width: "40%", background: "linear-gradient(90deg, transparent, rgba(255,255,255,0.08), transparent)", animation: "miliki-shimmer-sweep 2.6s ease-in-out infinite" }} />
        </div>

        <div className="flex items-center justify-center" style={{
          width: 64, height: 64, borderRadius: "50%", margin: "0 auto",
          background: `linear-gradient(135deg, ${meta.confettiColors[0]}, #0A0A0A)`,
          border: `1px solid ${meta.confettiColors[0]}`,
        }}>
          <Icon size={28} color="#FFFFFF" />
        </div>

        <p style={{ fontFamily: "Inter", fontSize: 10, letterSpacing: 3, color: meta.confettiColors[0], marginTop: 16 }}>
          STATUS UNLOCKED
        </p>
        <h2 className="font-display text-white" style={{ fontSize: 24, fontWeight: 700, marginTop: 6, lineHeight: 1.25 }}>
          {meta.headline}
        </h2>
        <p style={{ fontFamily: "Inter", fontSize: 13, color: "#B0B0B0", lineHeight: 1.6, marginTop: 10 }}>
          {meta.sub}
        </p>

        <span style={{
          display: "inline-flex", alignItems: "center", gap: 6, marginTop: 18,
          background: `${meta.confettiColors[0]}18`, border: `1px solid ${meta.confettiColors[0]}55`,
          color: meta.confettiColors[0], fontFamily: "Inter", fontSize: 11, fontWeight: 700,
          borderRadius: 999, padding: "6px 14px", letterSpacing: 0.5,
        }}>
          <PartyPopper size={13} /> {meta.statusLabel}
        </span>

        <button onClick={onDone} style={{
          width: "100%", height: 50, marginTop: 24,
          background: `linear-gradient(135deg, ${meta.confettiColors[0]}, #8B6010)`,
          color: "#000000", border: "none", borderRadius: 12,
          fontFamily: "Inter", fontSize: 14, fontWeight: 700, cursor: "pointer",
        }}>
          Enter MILIKI as {meta.statusLabel.split(" ")[0]}
        </button>
      </div>
    </div>
  );
}

function PremiumCheckoutModal({ plan, billing, onClose }: { plan: { name: string; price: number } | null; billing: Billing; onClose: () => void }) {
  const [method, setMethod] = useState<PaymentMethod>("mpesa");
  if (!plan) return null;

  const handleLockoutClick = (providerName: string) => {
    toast.info(`${providerName} integration is undergoing final API security and merchant compliance verification.`);
  };

  const PROVIDERS: Record<PaymentMethod, { name: string; badge: string; sub: string; color: string; bg: string; border: string; icon: typeof Smartphone; placeholder: string; buttonText: string }> = {
    mpesa:   { name: "M-Pesa Express",   badge: "M-PESA",   sub: "Safaricom STK Express",         color: "#52B743", bg: "rgba(82,183,67,0.1)",   border: "rgba(82,183,67,0.3)",   icon: Smartphone,  placeholder: "🔒 0712 ... (Safaricom Daraja API Rollout)",       buttonText: "Trigger STK Push (Soon)" },
    airtel:  { name: "Airtel Money",     badge: "airtel",   sub: "Airtel Open API",               color: "#E50914", bg: "rgba(229,9,20,0.1)",    border: "rgba(229,9,20,0.3)",    icon: Phone,       placeholder: "🔒 0733 ... (Airtel Merchant Rollout)",            buttonText: "Authorize Airtel Money (Soon)" },
    visa:    { name: "Visa / Mastercard",badge: "VISA",     sub: "Cybersource Secure Gateway",    color: "#1A1F71", bg: "rgba(26,31,113,0.2)",   border: "rgba(59,130,246,0.4)",  icon: CreditCard,  placeholder: "•••• •••• •••• ••••  (MM/YY · CVC)",              buttonText: "Authenticate Card (Soon)" },
    bank:    { name: "Bank Transfer",    badge: "BANK",     sub: "Pesalink / RTGS Institutional", color: "#8B5CF6", bg: "rgba(139,92,246,0.1)",  border: "rgba(139,92,246,0.3)",  icon: Building2,   placeholder: "🔒 Select Bank (KCB / Equity / NCBA · Soon)",       buttonText: "Generate Pesalink ID (Soon)" },
    binance: { name: "Binance Pay",      badge: "BINANCE",  sub: "Web3 Merchant Pay ID",          color: "#F0B90B", bg: "rgba(240,185,11,0.1)",  border: "rgba(240,185,11,0.3)",  icon: Hexagon,     placeholder: "🔒 Binance Pay ID / USDT (BEP20) Rollout",          buttonText: "Connect Web3 Wallet (Soon)" },
  };

  const active = PROVIDERS[method];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-md px-4">
      <div className="w-full max-w-[360px] bg-[#111111] rounded-2xl p-5 relative border shadow-2xl overflow-hidden flex flex-col max-h-[90vh]" style={{ borderColor: active.border, boxShadow: `0 16px 40px -8px ${active.color}25` }} onClick={(e) => e.stopPropagation()}>
        <button onClick={onClose} className="absolute top-4 right-4 text-gray-400 hover:text-white cursor-pointer z-20" style={{ background: "none", border: "none" }}>
          <X size={18} />
        </button>
        <div className="flex items-center justify-between mb-3 pr-6">
          <span className="text-xs font-bold tracking-wider text-gray-400 uppercase">Secure Checkout</span>
          <span className="bg-amber-500/10 border border-amber-500/30 text-amber-400 text-[10px] font-extrabold px-2.5 py-0.5 rounded-full uppercase tracking-widest animate-pulse">Coming Soon</span>
        </div>
        <div className="bg-[#1A1A1A] rounded-xl p-3.5 mb-4 border border-white/5 flex items-center justify-between">
          <div>
            <h4 className="font-display text-white text-base font-bold">Upgrade to {plan.name}</h4>
            <p className="text-[11px] text-gray-400">Billed {billing === "monthly" ? "monthly" : "annually"}</p>
          </div>
          <span className="font-display text-xl font-extrabold" style={{ color: active.color }}>KES {plan.price.toLocaleString()}</span>
        </div>
        <p className="text-[11px] font-bold text-gray-400 mb-2 uppercase tracking-wider">Select Payment Rail</p>
        <div className="grid grid-cols-3 gap-1.5 mb-4 overflow-y-auto max-h-[140px] p-0.5">
          {(Object.keys(PROVIDERS) as PaymentMethod[]).map((key) => {
            const p = PROVIDERS[key]; const isSelected = method === key; const MIcon = p.icon;
            return (
              <button key={key} onClick={() => setMethod(key)} className="flex flex-col items-center justify-center p-2 rounded-xl border transition-all duration-150 cursor-pointer" style={{ background: isSelected ? p.bg : "#161616", borderColor: isSelected ? p.color : "rgba(255,255,255,0.05)", color: isSelected ? "#FFFFFF" : "#777777" }}>
                <MIcon size={16} style={{ color: isSelected ? p.color : "#777777" }} className="mb-1" />
                <span className="text-[10px] font-bold tracking-tight text-center leading-none">{p.name.split(" ")[0]}</span>
              </button>
            );
          })}
        </div>
        <div className="flex items-center gap-2 px-3 py-2 rounded-xl mb-3 border" style={{ background: active.bg, borderColor: active.border }}>
          <span className="font-black italic px-1.5 py-0.5 rounded text-[10px] tracking-tight text-black" style={{ background: active.color }}>{active.badge}</span>
          <span className="text-xs font-bold truncate" style={{ color: active.color }}>{active.sub}</span>
        </div>
        <div onClick={() => handleLockoutClick(active.name)} className="flex flex-col gap-2.5 cursor-pointer group my-1">
          <div>
            <label className="text-[11px] text-gray-400 block mb-1">Account / Billing Credential</label>
            <input type="text" disabled placeholder={active.placeholder} className="w-full bg-[#161616] border border-white/5 rounded-xl px-3.5 py-3 text-gray-500 text-xs font-mono cursor-not-allowed select-none" />
          </div>
          <button type="button" disabled className="w-full text-black font-extrabold py-3.5 rounded-xl mt-1 flex items-center justify-center gap-2 cursor-not-allowed opacity-80" style={{ background: active.color }}>
            <Lock size={14} className="text-black flex-shrink-0" />
            <span className="text-xs tracking-wide truncate">{active.buttonText}</span>
          </button>
        </div>
        <div className="mt-4 p-3 rounded-xl bg-amber-500/5 border border-amber-500/20 flex items-start gap-2.5">
          <AlertCircle size={15} className="text-amber-400 flex-shrink-0 mt-0.5" />
          <p className="text-[11px] text-gray-300 leading-relaxed">We are continuing our rollout integration from the Google Play Store and secure merchant APIs. Live automated billing unlocks soon!</p>
        </div>
      </div>
    </div>
  );
}

// ── MAIN ──────────────────────────────────────────────────────
export function SubscriptionScreen() {
  const navigate = useNavigate();
  const [billing, setBilling] = useState<Billing>("monthly");
  const [selectedPlan, setSelectedPlan] = useState<{ name: string; price: number } | null>(null);
  const [celebratingPlan, setCelebratingPlan] = useState<string | null>(null);
  const { data: profile } = useProfile();
  const currentPlan = profile?.plan ?? "starter";

  /**
   * Confirms a plan change and fires the celebration moment.
   *
   * NOT WIRED to a live "Pay" button yet — M-Pesa/Airtel/Visa/Bank/Binance
   * rails are all still "Coming Soon" in PremiumCheckoutModal below, and
   * this screen must never claim a payment succeeded when it didn't.
   * Once the Daraja STK callback (or equivalent webhook) confirms payment,
   * call this exact function from that success handler:
   *
   *   await completeUpgrade("wealth_builder");
   */
  async function completeUpgrade(planKey: keyof typeof PLAN_RANK_MAP) {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;
      const { error } = await supabase.from("profiles").update({ plan: planKey }).eq("id", user.id);
      if (error) throw error;
      setCelebratingPlan(planKey);
    } catch (e) {
      notify.error("Could not update your plan. Please try again.");
    }
  }

  // Pick up a celebration queued from elsewhere (e.g. a payment redirect
  // landing back on this screen) so the fireworks always get shown once.
  useEffect(() => {
    const pending = consumePendingCelebration();
    if (pending) setCelebratingPlan(pending);
  }, []);

  return (
    <div className="flex flex-col h-[100dvh] overflow-y-auto bg-background animate-fade-in relative">
      <Header />
      <Hero currentPlan={currentPlan} />
      <BillingToggle value={billing} onChange={setBilling} />
      <div style={{ padding: "20px 20px 0" }}>
        <StarterCard currentPlan={currentPlan} />
        <WealthBuilderCard billing={billing} onSelect={(price) => setSelectedPlan({ name: "Wealth Builder", price })} currentPlan={currentPlan} />
        <InvestorCard billing={billing} onSelect={(price) => setSelectedPlan({ name: "Investor", price })} currentPlan={currentPlan} />
        <FinancialFreeCard billing={billing} onSelect={(price) => setSelectedPlan({ name: "Financial Free", price })} currentPlan={currentPlan} />
      </div>
      <TrustSection />
      <PremiumCheckoutModal plan={selectedPlan} billing={billing} onClose={() => setSelectedPlan(null)} />
      <CelebrationModal
        planKey={celebratingPlan}
        onDone={() => { setCelebratingPlan(null); navigate({ to: "/profile" }); }}
      />
    </div>
  );
}import { useState, useEffect, useMemo } from "react";
import { useNavigate } from "@tanstack/react-router";
import { toast } from "sonner";
import {
  ChevronLeft, Crown, Check, X, Star, Shield, Lock,
  RefreshCw, AlertCircle, Smartphone, Phone, CreditCard,
  Building2, Hexagon, Zap, PartyPopper,
} from "lucide-react";
import { useProfile } from "@/hooks/useMilikiData";
import { supabase } from "@/integrations/supabase/client";
import { notify } from "@/lib/notify";

type Billing = "monthly" | "annually";
type PaymentMethod = "mpesa" | "airtel" | "visa" | "bank" | "binance";

// ── Brand gold — used for all universal chrome (badges, borders, icons)
// so the app never loses its premium identity, regardless of plan tier.
export const BRAND_GOLD = "#D4AF37";

// ── Plan → Rank mapping ─────────────────────────────────────────
// Rank is now a direct reflection of the PAID plan — not an achievement
// that silently advances a free user past their actual tier. A Starter
// user stays "Starter" in rank/UI until they actually upgrade, even if
// their activity already qualifies them (see "claim your rank" CTA in
// ProfileScreen, which uses this to drive conversion honestly).
export const PLAN_RANK_MAP: Record<string, string> = {
  starter:        "Starter",
  wealth_builder: "Wealth Builder",
  investor:       "Investor",
  financial_free: "Financial Free",
};

// ── Plan → max rank allowed (kept for any legacy callers) ───────
export const PLAN_MAX_RANK: Record<string, string> = {
  starter:        "Starter",
  wealth_builder: "Wealth Builder",
  investor:       "Investor",
  financial_free: "Financial Free",
};

// ── Tier accent colors ────────────────────────────────────────
const TIER_COLORS: Record<string, string> = {
  starter:        "#888888",
  wealth_builder: "#C09040",   // bronze/copper
  investor:       "#A0A8B0",   // silver/platinum
  financial_free: "#D4AF37",   // gold
};

// ── Tier celebration copy — this is the "VIP status" moment.      ──
// Each tier gets its own identity, headline, and status label so the
// upgrade feels like joining something, not just paying for features.
export const TIER_META: Record<string, {
  statusLabel: string; headline: string; sub: string; icon: typeof Crown; confettiColors: string[];
}> = {
  wealth_builder: {
    statusLabel: "Wealth Builder Member",
    headline: "You're Building Real Wealth.",
    sub: "Welcome to the inner circle of disciplined wealth builders. Your MILIKI Rank just leveled up.",
    icon: Zap,
    confettiColors: ["#C09040", "#D4AF37", "#F4D06F", "#FFFFFF"],
  },
  investor: {
    statusLabel: "Investor — Priority Access",
    headline: "Welcome, Investor.",
    sub: "You've just joined the tier reserved for Kenya's most serious wealth builders. Full portfolio access, unlocked.",
    icon: Star,
    confettiColors: ["#A0A8B0", "#D4AF37", "#E8EAED", "#FFFFFF"],
  },
  financial_free: {
    statusLabel: "Financial Free — Elite Member",
    headline: "Welcome to Financial Freedom.",
    sub: "You now hold MILIKI's highest rank. AI-powered insights, family accounts, priority everything — this is Elite status.",
    icon: Crown,
    confettiColors: ["#D4AF37", "#F4D06F", "#FFFFFF", "#A8860C"],
  },
};

// ── Celebration handoff between screens ─────────────────────────
const CELEBRATION_KEY = "miliki_celebrate_plan";

/** Call this the moment a plan change is confirmed (e.g. from a payment
 *  webhook / STK callback handler) to queue the celebration moment. */
export function queueUpgradeCelebration(planKey: string) {
  try { sessionStorage.setItem(CELEBRATION_KEY, planKey); } catch { /* noop */ }
}

/** Reads + clears any pending celebration. Used by ProfileScreen so the
 *  fireworks moment survives the redirect back from checkout. */
export function consumePendingCelebration(): string | null {
  try {
    const plan = sessionStorage.getItem(CELEBRATION_KEY);
    if (plan) sessionStorage.removeItem(CELEBRATION_KEY);
    return plan;
  } catch { return null; }
}

function Header() {
  const navigate = useNavigate();
  return (
    <div style={{ padding: "16px 20px", position: "relative", borderBottom: "1px solid rgba(212,175,55,0.1)", display: "flex", alignItems: "center" }}>
      <button onClick={() => navigate({ to: "/profile" })} style={{ background: "transparent", padding: 0, display: "flex", alignItems: "center", border: "none", cursor: "pointer" }} aria-label="Back">
        <ChevronLeft size={20} color="#D4AF37" />
      </button>
      <h1 className="font-display text-white" style={{ position: "absolute", left: 0, right: 0, textAlign: "center", fontSize: 22, fontWeight: 700, pointerEvents: "none" }}>
        Choose Your Plan
      </h1>
    </div>
  );
}

function Hero({ currentPlan }: { currentPlan: string }) {
  const planLabel = {
    starter: "Starter", wealth_builder: "Wealth Builder",
    investor: "Investor", financial_free: "Financial Free",
  }[currentPlan] ?? "Starter";

  return (
    <div style={{ background: "linear-gradient(135deg, #1A1A0A, #0A0A0A)", borderBottom: "1px solid rgba(212,175,55,0.15)", padding: "24px 20px" }} className="flex flex-col items-center text-center">
      <Crown size={32} color="#D4AF37" />
      <h2 className="font-display text-white" style={{ fontSize: 24, fontWeight: 700, marginTop: 12 }}>Own Your Wealth. Fully.</h2>
      <p style={{ fontFamily: "Inter", fontSize: 13, color: "#A0A0A0", maxWidth: 280, marginTop: 8, lineHeight: 1.6 }}>
        Upgrade your MILIKI plan and unlock the tools that serious wealth builders use.
      </p>
      <div style={{ background: "rgba(212,175,55,0.1)", border: "1px solid rgba(212,175,55,0.3)", borderRadius: 999, padding: "6px 16px", marginTop: 16, fontFamily: "Inter", fontSize: 12, color: "#D4AF37" }}>
        Current Plan: {planLabel}
      </div>
    </div>
  );
}

function BillingToggle({ value, onChange }: { value: Billing; onChange: (v: Billing) => void }) {
  const pill = (label: string, key: Billing) => {
    const active = value === key;
    return (
      <button onClick={() => onChange(key)} style={{ padding: "8px 20px", borderRadius: 999, fontFamily: "Inter", fontSize: 13, fontWeight: active ? 700 : 500, color: active ? "#000000" : "#A0A0A0", background: active ? "linear-gradient(135deg, #D4AF37, #A8860C)" : "transparent", border: "none", cursor: "pointer" }}>
        {label}
      </button>
    );
  };
  return (
    <div className="flex flex-col items-center" style={{ marginTop: 20 }}>
      <div className="flex" style={{ background: "#1A1A1A", borderRadius: 999, padding: 4, overflow: "hidden" }}>
        {pill("Monthly", "monthly")}
        {pill("Annually", "annually")}
      </div>
      <p style={{ fontFamily: "Inter", fontSize: 11, color: "#22C55E", marginTop: 8, fontWeight: 600 }}>Save 20% with annual billing</p>
    </div>
  );
}

function Feature({ ok, text, accent }: { ok: boolean; text: string; accent?: string }) {
  return (
    <div className="flex items-center" style={{ gap: 12, marginBottom: 10 }}>
      {ok
        ? <Check size={14} color={accent ?? "#22C55E"} />
        : <X size={14} color="#333333" />}
      <span style={{ fontFamily: "Inter", fontSize: 13, color: ok ? "#FFFFFF" : "#555555" }}>{text}</span>
    </div>
  );
}

// ── STARTER ───────────────────────────────────────────────────
function StarterCard({ currentPlan }: { currentPlan: string }) {
  const isCurrent = currentPlan === "starter";
  return (
    <div style={{ background: "#111111", border: "1px solid #2A2A2A", borderRadius: 20, padding: 24, marginBottom: 16 }}>
      <div className="flex items-center justify-between">
        <h3 className="font-display text-white" style={{ fontSize: 20, fontWeight: 700 }}>Starter</h3>
        {isCurrent && (
          <span style={{ background: "rgba(212,175,55,0.1)", border: "0.5px solid #D4AF37", color: "#D4AF37", fontFamily: "Inter", fontSize: 10, borderRadius: 999, padding: "3px 10px" }}>CURRENT PLAN</span>
        )}
      </div>
      <div className="flex items-baseline" style={{ marginTop: 12 }}>
        <span className="font-display text-white" style={{ fontSize: 32, fontWeight: 700 }}>Free</span>
        <span style={{ fontFamily: "Inter", fontSize: 13, color: "#A0A0A0", marginLeft: 8 }}>Forever</span>
      </div>
      <div style={{ height: 1, background: "#1A1A1A", margin: "16px 0" }} />
      <Feature ok text="2 active savings goals" />
      <Feature ok text="Basic wealth projector" />
      <Feature ok text="20 transactions per month" />
      <Feature ok text="Financial health score (view only)" />
      <Feature ok text="1 wealth tip per day" />
      <Feature ok text="MILIKI Rank: up to Wealth Builder" />
      <Feature ok={false} text="Unlimited goals" />
      <Feature ok={false} text="Portfolio tracker" />
      <Feature ok={false} text="Goal investing via Etica MMF" />
      <Feature ok={false} text="Financial reports" />
      <Feature ok={false} text="AI financial insights" />
      <button disabled style={{ width: "100%", height: 48, background: "#1A1A1A", border: "1px solid #2A2A2A", color: "#555555", fontFamily: "Inter", fontSize: 13, fontWeight: 700, borderRadius: 12, cursor: "default", marginTop: 8 }}>
        {isCurrent ? "Current Plan" : "Starter"}
      </button>
    </div>
  );
}

// ── WEALTH BUILDER ────────────────────────────────────────────
function WealthBuilderCard({ billing, onSelect, currentPlan }: { billing: Billing; onSelect: (price: number) => void; currentPlan: string }) {
  const price  = billing === "monthly" ? 199 : 1910;
  const accent = TIER_COLORS.wealth_builder;
  const isCurrent = currentPlan === "wealth_builder";

  return (
    <div style={{ background: "#111111", border: `1px solid ${accent}55`, borderRadius: 20, padding: 24, marginBottom: 16, position: "relative" }}>
      <div className="flex items-center justify-between">
        <h3 className="font-display text-white" style={{ fontSize: 20, fontWeight: 700 }}>Wealth Builder</h3>
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          {isCurrent && <span style={{ background: `${accent}20`, border: `0.5px solid ${accent}`, color: accent, fontFamily: "Inter", fontSize: 10, borderRadius: 999, padding: "3px 10px" }}>CURRENT PLAN</span>}
          <Zap size={16} color={accent} />
        </div>
      </div>
      <div className="flex items-baseline" style={{ marginTop: 12 }}>
        <span className="font-display" style={{ fontSize: 32, fontWeight: 700, color: accent }}>KES {price.toLocaleString()}</span>
        <span style={{ fontFamily: "Inter", fontSize: 13, color: "#A0A0A0", marginLeft: 6 }}>/{billing === "monthly" ? "month" : "year"}</span>
      </div>
      {billing === "annually" && <p style={{ fontFamily: "Inter", fontSize: 11, color: "#22C55E", marginTop: 4 }}>Save KES 478/year</p>}
      <div style={{ height: 1, background: `${accent}25`, margin: "16px 0" }} />
      <Feature ok text="5 active savings goals" accent={accent} />
      <Feature ok text="Advanced wealth projector (5-year)" accent={accent} />
      <Feature ok text="50 transactions per month" accent={accent} />
      <Feature ok text="Goal investing via Etica MMF" accent={accent} />
      <Feature ok text="WhatsApp goal reminders" accent={accent} />
      <Feature ok text="MILIKI Rank: up to Investor" accent={accent} />
      <Feature ok={false} text="Unlimited goals & transactions" />
      <Feature ok={false} text="Full portfolio tracker" />
      <Feature ok={false} text="AI financial insights" />
      <button onClick={() => onSelect(price)} style={{ width: "100%", height: 52, background: `linear-gradient(135deg, ${accent}, #8B6010)`, color: "#000000", border: "none", fontFamily: "Inter", fontSize: 14, fontWeight: 700, borderRadius: 12, marginTop: 8, cursor: "pointer" }}>
        {isCurrent ? "Current Plan" : "Upgrade to Wealth Builder"}
      </button>
    </div>
  );
}

// ── INVESTOR (DECOY) ──────────────────────────────────────────
function InvestorCard({ billing, onSelect, currentPlan }: { billing: Billing; onSelect: (price: number) => void; currentPlan: string }) {
  const price  = billing === "monthly" ? 399 : 3830;
  const accent = TIER_COLORS.investor;
  const isCurrent = currentPlan === "investor";

  return (
    <div style={{ background: "#111111", border: `2px solid ${accent}77`, borderRadius: 20, padding: 24, marginBottom: 16, position: "relative" }}>
      <div className="flex items-center justify-between">
        <h3 className="font-display text-white" style={{ fontSize: 20, fontWeight: 700 }}>Investor</h3>
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          {isCurrent && <span style={{ background: `${accent}20`, border: `0.5px solid ${accent}`, color: accent, fontFamily: "Inter", fontSize: 10, borderRadius: 999, padding: "3px 10px" }}>CURRENT PLAN</span>}
          <Star size={16} color={accent} />
        </div>
      </div>
      <div className="flex items-baseline" style={{ marginTop: 12 }}>
        <span className="font-display" style={{ fontSize: 32, fontWeight: 700, color: accent }}>KES {price.toLocaleString()}</span>
        <span style={{ fontFamily: "Inter", fontSize: 13, color: "#A0A0A0", marginLeft: 6 }}>/{billing === "monthly" ? "month" : "year"}</span>
      </div>
      {billing === "annually" && <p style={{ fontFamily: "Inter", fontSize: 11, color: "#22C55E", marginTop: 4 }}>Save KES 958/year</p>}
      <div style={{ height: 1, background: `${accent}25`, margin: "16px 0" }} />
      <Feature ok text="Everything in Wealth Builder" accent={accent} />
      <Feature ok text="Unlimited savings goals & transactions" accent={accent} />
      <Feature ok text="Full portfolio tracker" accent={accent} />
      <Feature ok text="Advanced wealth projector (10-year)" accent={accent} />
      <Feature ok text="Monthly financial health report" accent={accent} />
      <Feature ok text="Export data to PDF" accent={accent} />
      <Feature ok text="MILIKI Rank: up to Investor" accent={accent} />
      <Feature ok={false} text="AI financial insights (MILIKI AI)" />
      <Feature ok={false} text="Family account (add partner)" />
      <Feature ok={false} text="1 free IMA course per quarter" />
      <button onClick={() => onSelect(price)} style={{ width: "100%", height: 52, background: `linear-gradient(135deg, ${accent}, #707880)`, color: "#000000", border: "none", fontFamily: "Inter", fontSize: 14, fontWeight: 700, borderRadius: 12, marginTop: 8, cursor: "pointer" }}>
        {isCurrent ? "Current Plan" : "Upgrade to Investor"}
      </button>
    </div>
  );
}

// ── FINANCIAL FREE (TARGET) ───────────────────────────────────
function FinancialFreeCard({ billing, onSelect, currentPlan }: { billing: Billing; onSelect: (price: number) => void; currentPlan: string }) {
  const price  = billing === "monthly" ? 499 : 4790;
  const accent = TIER_COLORS.financial_free;
  const isCurrent = currentPlan === "financial_free";

  return (
    <div style={{
      background: "linear-gradient(145deg, #1C1A00, #111111)",
      border: `2px solid ${accent}`,
      borderRadius: 20, padding: 24, marginBottom: 16,
      position: "relative",
      boxShadow: `0 0 32px ${accent}22, inset 0 1px 0 ${accent}30`,
    }}>
      {/* Best Value badge */}
      <div style={{
        position: "absolute", top: -12, left: "50%", transform: "translateX(-50%)",
        background: `linear-gradient(135deg, ${accent}, #A8860C)`,
        color: "#000000", fontFamily: "Inter", fontSize: 10, fontWeight: 700,
        borderRadius: 999, padding: "4px 16px", letterSpacing: 1,
        whiteSpace: "nowrap",
      }}>
        BEST VALUE · RECOMMENDED
      </div>

      <div className="flex items-center justify-between">
        <h3 className="font-display text-white" style={{ fontSize: 20, fontWeight: 700 }}>Financial Free</h3>
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          {isCurrent && <span style={{ background: `${accent}20`, border: `0.5px solid ${accent}`, color: accent, fontFamily: "Inter", fontSize: 10, borderRadius: 999, padding: "3px 10px" }}>CURRENT PLAN</span>}
          <Crown size={18} color={accent} />
        </div>
      </div>

      <div className="flex items-baseline" style={{ marginTop: 12 }}>
        <span className="font-display" style={{ fontSize: 32, fontWeight: 700, color: accent }}>KES {price.toLocaleString()}</span>
        <span style={{ fontFamily: "Inter", fontSize: 13, color: "#A0A0A0", marginLeft: 6 }}>/{billing === "monthly" ? "month" : "year"}</span>
      </div>
      {billing === "annually" && <p style={{ fontFamily: "Inter", fontSize: 11, color: "#22C55E", marginTop: 4 }}>Save KES 1,198/year</p>}

      {/* Value highlight vs Investor */}
      <div style={{ background: "rgba(212,175,55,0.08)", border: "1px solid rgba(212,175,55,0.2)", borderRadius: 10, padding: "8px 12px", marginTop: 10 }}>
        <p style={{ fontFamily: "Inter", fontSize: 11, color: "#D4AF37", lineHeight: 1.5 }}>
          Only KES 100 more than Investor — includes MILIKI AI, Family account & IMA courses.
        </p>
      </div>

      <div style={{ height: 1, background: `${accent}25`, margin: "16px 0" }} />

      <Feature ok text="Everything in Investor" accent={accent} />
      <Feature ok text="AI-powered financial insights (MILIKI AI)" accent={accent} />
      <Feature ok text="Multi-currency portfolio tracking" accent={accent} />
      <Feature ok text="Family account (add partner)" accent={accent} />
      <Feature ok text="1 free IMA course per quarter" accent={accent} />
      <Feature ok text="Priority support" accent={accent} />
      <Feature ok text="Annual financial review report" accent={accent} />
      <Feature ok text="MILIKI Rank: Financial Free" accent={accent} />

      <button onClick={() => onSelect(price)} style={{
        width: "100%", height: 52,
        background: `linear-gradient(135deg, ${accent}, #A8860C)`,
        color: "#000000", border: "none",
        fontFamily: "Inter", fontSize: 14, fontWeight: 700,
        borderRadius: 12, marginTop: 8, cursor: "pointer",
        boxShadow: `0 4px 20px ${accent}44`,
      }}>
        {isCurrent ? "Current Plan" : "Go Financial Free"}
      </button>
    </div>
  );
}

function TrustSection() {
  return (
    <div className="flex flex-col items-center text-center" style={{ marginTop: 8, padding: "0 20px 40px" }}>
      <div className="flex items-center justify-center" style={{ gap: 24 }}>
        {[{ Icon: Shield, label: "Secure" }, { Icon: Lock, label: "Private" }, { Icon: RefreshCw, label: "Cancel Anytime" }].map((p) => (
          <div key={p.label} className="flex items-center" style={{ gap: 6 }}>
            <p.Icon size={16} color="#D4AF37" />
            <span style={{ fontFamily: "Inter", fontSize: 11, color: "#A0A0A0" }}>{p.label}</span>
          </div>
        ))}
      </div>
      <p style={{ fontFamily: "Inter", fontSize: 11, color: "#333333", lineHeight: 1.5, marginTop: 12, maxWidth: 280 }}>
        Payments processed securely via M-Pesa. Cancel your subscription at any time.
      </p>
    </div>
  );
}

// ── Celebration — the dopamine moment ───────────────────────────
// Fires once a plan change is confirmed. Deliberately NOT a plain toast:
// fireworks + confetti in the new tier's own colors, a status reveal,
// and copy that names what the person just became a member of — not
// just what they bought. This is the "VIP status" moment referenced
// throughout the brief.
type ConfettiPiece = { id: number; left: number; delay: number; duration: number; color: string; size: number; rotate: number };
type FireworkBurst = { id: number; left: number; top: number; delay: number; color: string };

function useCelebrationParticles(colors: string[], active: boolean) {
  return useMemo(() => {
    if (!active) return { confetti: [] as ConfettiPiece[], fireworks: [] as FireworkBurst[] };
    const confetti: ConfettiPiece[] = Array.from({ length: 46 }).map((_, i) => ({
      id: i,
      left: Math.random() * 100,
      delay: Math.random() * 0.6,
      duration: 2.4 + Math.random() * 1.6,
      color: colors[i % colors.length],
      size: 6 + Math.random() * 6,
      rotate: Math.random() * 360,
    }));
    const fireworks: FireworkBurst[] = Array.from({ length: 5 }).map((_, i) => ({
      id: i,
      left: 15 + Math.random() * 70,
      top: 10 + Math.random() * 45,
      delay: i * 0.35 + Math.random() * 0.2,
      color: colors[i % colors.length],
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
        @keyframes miliki-confetti-fall {
          0%   { transform: translateY(-10vh) rotate(0deg); opacity: 0; }
          8%   { opacity: 1; }
          100% { transform: translateY(110vh) rotate(540deg); opacity: 0.9; }
        }
        @keyframes miliki-firework-burst {
          0%   { transform: scale(0);   opacity: 0; }
          25%  { transform: scale(1);   opacity: 1; }
          100% { transform: scale(2.6); opacity: 0; }
        }
        @keyframes miliki-status-pop {
          0%   { transform: scale(0.7); opacity: 0; }
          60%  { transform: scale(1.06); opacity: 1; }
          100% { transform: scale(1); opacity: 1; }
        }
        @keyframes miliki-shimmer-sweep {
          0%   { transform: translateX(-120%) skewX(-15deg); }
          100% { transform: translateX(220%) skewX(-15deg); }
        }
      `}</style>

      {/* Confetti layer */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden">
        {confetti.map((c) => (
          <span key={c.id} style={{
            position: "absolute", top: 0, left: `${c.left}%`,
            width: c.size, height: c.size * 0.4, background: c.color,
            borderRadius: 2, opacity: 0,
            animation: `miliki-confetti-fall ${c.duration}s ease-in ${c.delay}s forwards`,
            transform: `rotate(${c.rotate}deg)`,
          }} />
        ))}
        {fireworks.map((f) => (
          <span key={f.id} style={{
            position: "absolute", left: `${f.left}%`, top: `${f.top}%`,
            width: 90, height: 90, borderRadius: "50%",
            background: `radial-gradient(circle, ${f.color}AA 0%, ${f.color}00 70%)`,
            opacity: 0, animation: `miliki-firework-burst 1.1s ease-out ${f.delay}s forwards`,
          }} />
        ))}
      </div>

      {/* Status reveal card */}
      <div style={{
        position: "relative", width: "100%", maxWidth: 340,
        background: "linear-gradient(160deg, #1C1A00, #0A0A0A)",
        border: `1.5px solid ${meta.confettiColors[0]}`,
        borderRadius: 24, padding: "32px 24px 24px",
        boxShadow: `0 0 60px ${meta.confettiColors[0]}33`,
        animation: "miliki-status-pop 0.5s cubic-bezier(0.34,1.56,0.64,1) forwards",
        overflow: "hidden", textAlign: "center",
      }}>
        <div style={{ position: "absolute", inset: 0, overflow: "hidden", pointerEvents: "none" }}>
          <div style={{ position: "absolute", top: 0, bottom: 0, width: "40%", background: "linear-gradient(90deg, transparent, rgba(255,255,255,0.08), transparent)", animation: "miliki-shimmer-sweep 2.6s ease-in-out infinite" }} />
        </div>

        <div className="flex items-center justify-center" style={{
          width: 64, height: 64, borderRadius: "50%", margin: "0 auto",
          background: `linear-gradient(135deg, ${meta.confettiColors[0]}, #0A0A0A)`,
          border: `1px solid ${meta.confettiColors[0]}`,
        }}>
          <Icon size={28} color="#FFFFFF" />
        </div>

        <p style={{ fontFamily: "Inter", fontSize: 10, letterSpacing: 3, color: meta.confettiColors[0], marginTop: 16 }}>
          STATUS UNLOCKED
        </p>
        <h2 className="font-display text-white" style={{ fontSize: 24, fontWeight: 700, marginTop: 6, lineHeight: 1.25 }}>
          {meta.headline}
        </h2>
        <p style={{ fontFamily: "Inter", fontSize: 13, color: "#B0B0B0", lineHeight: 1.6, marginTop: 10 }}>
          {meta.sub}
        </p>

        <span style={{
          display: "inline-flex", alignItems: "center", gap: 6, marginTop: 18,
          background: `${meta.confettiColors[0]}18`, border: `1px solid ${meta.confettiColors[0]}55`,
          color: meta.confettiColors[0], fontFamily: "Inter", fontSize: 11, fontWeight: 700,
          borderRadius: 999, padding: "6px 14px", letterSpacing: 0.5,
        }}>
          <PartyPopper size={13} /> {meta.statusLabel}
        </span>

        <button onClick={onDone} style={{
          width: "100%", height: 50, marginTop: 24,
          background: `linear-gradient(135deg, ${meta.confettiColors[0]}, #8B6010)`,
          color: "#000000", border: "none", borderRadius: 12,
          fontFamily: "Inter", fontSize: 14, fontWeight: 700, cursor: "pointer",
        }}>
          Enter MILIKI as {meta.statusLabel.split(" ")[0]}
        </button>
      </div>
    </div>
  );
}

function PremiumCheckoutModal({ plan, billing, onClose }: { plan: { name: string; price: number } | null; billing: Billing; onClose: () => void }) {
  const [method, setMethod] = useState<PaymentMethod>("mpesa");
  if (!plan) return null;

  const handleLockoutClick = (providerName: string) => {
    toast.info(`${providerName} integration is undergoing final API security and merchant compliance verification.`);
  };

  const PROVIDERS: Record<PaymentMethod, { name: string; badge: string; sub: string; color: string; bg: string; border: string; icon: typeof Smartphone; placeholder: string; buttonText: string }> = {
    mpesa:   { name: "M-Pesa Express",   badge: "M-PESA",   sub: "Safaricom STK Express",         color: "#52B743", bg: "rgba(82,183,67,0.1)",   border: "rgba(82,183,67,0.3)",   icon: Smartphone,  placeholder: "🔒 0712 ... (Safaricom Daraja API Rollout)",       buttonText: "Trigger STK Push (Soon)" },
    airtel:  { name: "Airtel Money",     badge: "airtel",   sub: "Airtel Open API",               color: "#E50914", bg: "rgba(229,9,20,0.1)",    border: "rgba(229,9,20,0.3)",    icon: Phone,       placeholder: "🔒 0733 ... (Airtel Merchant Rollout)",            buttonText: "Authorize Airtel Money (Soon)" },
    visa:    { name: "Visa / Mastercard",badge: "VISA",     sub: "Cybersource Secure Gateway",    color: "#1A1F71", bg: "rgba(26,31,113,0.2)",   border: "rgba(59,130,246,0.4)",  icon: CreditCard,  placeholder: "•••• •••• •••• ••••  (MM/YY · CVC)",              buttonText: "Authenticate Card (Soon)" },
    bank:    { name: "Bank Transfer",    badge: "BANK",     sub: "Pesalink / RTGS Institutional", color: "#8B5CF6", bg: "rgba(139,92,246,0.1)",  border: "rgba(139,92,246,0.3)",  icon: Building2,   placeholder: "🔒 Select Bank (KCB / Equity / NCBA · Soon)",       buttonText: "Generate Pesalink ID (Soon)" },
    binance: { name: "Binance Pay",      badge: "BINANCE",  sub: "Web3 Merchant Pay ID",          color: "#F0B90B", bg: "rgba(240,185,11,0.1)",  border: "rgba(240,185,11,0.3)",  icon: Hexagon,     placeholder: "🔒 Binance Pay ID / USDT (BEP20) Rollout",          buttonText: "Connect Web3 Wallet (Soon)" },
  };

  const active = PROVIDERS[method];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-md px-4">
      <div className="w-full max-w-[360px] bg-[#111111] rounded-2xl p-5 relative border shadow-2xl overflow-hidden flex flex-col max-h-[90vh]" style={{ borderColor: active.border, boxShadow: `0 16px 40px -8px ${active.color}25` }} onClick={(e) => e.stopPropagation()}>
        <button onClick={onClose} className="absolute top-4 right-4 text-gray-400 hover:text-white cursor-pointer z-20" style={{ background: "none", border: "none" }}>
          <X size={18} />
        </button>
        <div className="flex items-center justify-between mb-3 pr-6">
          <span className="text-xs font-bold tracking-wider text-gray-400 uppercase">Secure Checkout</span>
          <span className="bg-amber-500/10 border border-amber-500/30 text-amber-400 text-[10px] font-extrabold px-2.5 py-0.5 rounded-full uppercase tracking-widest animate-pulse">Coming Soon</span>
        </div>
        <div className="bg-[#1A1A1A] rounded-xl p-3.5 mb-4 border border-white/5 flex items-center justify-between">
          <div>
            <h4 className="font-display text-white text-base font-bold">Upgrade to {plan.name}</h4>
            <p className="text-[11px] text-gray-400">Billed {billing === "monthly" ? "monthly" : "annually"}</p>
          </div>
          <span className="font-display text-xl font-extrabold" style={{ color: active.color }}>KES {plan.price.toLocaleString()}</span>
        </div>
        <p className="text-[11px] font-bold text-gray-400 mb-2 uppercase tracking-wider">Select Payment Rail</p>
        <div className="grid grid-cols-3 gap-1.5 mb-4 overflow-y-auto max-h-[140px] p-0.5">
          {(Object.keys(PROVIDERS) as PaymentMethod[]).map((key) => {
            const p = PROVIDERS[key]; const isSelected = method === key; const MIcon = p.icon;
            return (
              <button key={key} onClick={() => setMethod(key)} className="flex flex-col items-center justify-center p-2 rounded-xl border transition-all duration-150 cursor-pointer" style={{ background: isSelected ? p.bg : "#161616", borderColor: isSelected ? p.color : "rgba(255,255,255,0.05)", color: isSelected ? "#FFFFFF" : "#777777" }}>
                <MIcon size={16} style={{ color: isSelected ? p.color : "#777777" }} className="mb-1" />
                <span className="text-[10px] font-bold tracking-tight text-center leading-none">{p.name.split(" ")[0]}</span>
              </button>
            );
          })}
        </div>
        <div className="flex items-center gap-2 px-3 py-2 rounded-xl mb-3 border" style={{ background: active.bg, borderColor: active.border }}>
          <span className="font-black italic px-1.5 py-0.5 rounded text-[10px] tracking-tight text-black" style={{ background: active.color }}>{active.badge}</span>
          <span className="text-xs font-bold truncate" style={{ color: active.color }}>{active.sub}</span>
        </div>
        <div onClick={() => handleLockoutClick(active.name)} className="flex flex-col gap-2.5 cursor-pointer group my-1">
          <div>
            <label className="text-[11px] text-gray-400 block mb-1">Account / Billing Credential</label>
            <input type="text" disabled placeholder={active.placeholder} className="w-full bg-[#161616] border border-white/5 rounded-xl px-3.5 py-3 text-gray-500 text-xs font-mono cursor-not-allowed select-none" />
          </div>
          <button type="button" disabled className="w-full text-black font-extrabold py-3.5 rounded-xl mt-1 flex items-center justify-center gap-2 cursor-not-allowed opacity-80" style={{ background: active.color }}>
            <Lock size={14} className="text-black flex-shrink-0" />
            <span className="text-xs tracking-wide truncate">{active.buttonText}</span>
          </button>
        </div>
        <div className="mt-4 p-3 rounded-xl bg-amber-500/5 border border-amber-500/20 flex items-start gap-2.5">
          <AlertCircle size={15} className="text-amber-400 flex-shrink-0 mt-0.5" />
          <p className="text-[11px] text-gray-300 leading-relaxed">We are continuing our rollout integration from the Google Play Store and secure merchant APIs. Live automated billing unlocks soon!</p>
        </div>
      </div>
    </div>
  );
}

// ── MAIN ──────────────────────────────────────────────────────
export function SubscriptionScreen() {
  const navigate = useNavigate();
  const [billing, setBilling] = useState<Billing>("monthly");
  const [selectedPlan, setSelectedPlan] = useState<{ name: string; price: number } | null>(null);
  const [celebratingPlan, setCelebratingPlan] = useState<string | null>(null);
  const { data: profile } = useProfile();
  const currentPlan = profile?.plan ?? "starter";

  /**
   * Confirms a plan change and fires the celebration moment.
   *
   * NOT WIRED to a live "Pay" button yet — M-Pesa/Airtel/Visa/Bank/Binance
   * rails are all still "Coming Soon" in PremiumCheckoutModal below, and
   * this screen must never claim a payment succeeded when it didn't.
   * Once the Daraja STK callback (or equivalent webhook) confirms payment,
   * call this exact function from that success handler:
   *
   *   await completeUpgrade("wealth_builder");
   */
  async function completeUpgrade(planKey: keyof typeof PLAN_RANK_MAP) {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;
      const { error } = await supabase.from("profiles").update({ plan: planKey }).eq("id", user.id);
      if (error) throw error;
      setCelebratingPlan(planKey);
    } catch (e) {
      notify.error("Could not update your plan. Please try again.");
    }
  }

  // Pick up a celebration queued from elsewhere (e.g. a payment redirect
  // landing back on this screen) so the fireworks always get shown once.
  useEffect(() => {
    const pending = consumePendingCelebration();
    if (pending) setCelebratingPlan(pending);
  }, []);

  return (
    <div className="flex flex-col h-[100dvh] overflow-y-auto bg-background animate-fade-in relative">
      <Header />
      <Hero currentPlan={currentPlan} />
      <BillingToggle value={billing} onChange={setBilling} />
      <div style={{ padding: "20px 20px 0" }}>
        <StarterCard currentPlan={currentPlan} />
        <WealthBuilderCard billing={billing} onSelect={(price) => setSelectedPlan({ name: "Wealth Builder", price })} currentPlan={currentPlan} />
        <InvestorCard billing={billing} onSelect={(price) => setSelectedPlan({ name: "Investor", price })} currentPlan={currentPlan} />
        <FinancialFreeCard billing={billing} onSelect={(price) => setSelectedPlan({ name: "Financial Free", price })} currentPlan={currentPlan} />
      </div>
      <TrustSection />
      <PremiumCheckoutModal plan={selectedPlan} billing={billing} onClose={() => setSelectedPlan(null)} />
      <CelebrationModal
        planKey={celebratingPlan}
        onDone={() => { setCelebratingPlan(null); navigate({ to: "/profile" }); }}
      />
    </div>
  );
}