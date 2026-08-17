import { useState, useEffect, useMemo } from "react";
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

// ── Brand gold — universal chrome colour throughout the app ────
export const BRAND_GOLD = "#D4AF37";

// ── Plan → Rank mapping  (Investor tier removed) ───────────────
export const PLAN_RANK_MAP: Record<string, string> = {
  starter:        "Starter",
  wealth_builder: "Wealth Builder",
  financial_free: "Financial Free",
};

// ── Legacy alias kept so any remaining callers don't break ─────
export const PLAN_MAX_RANK: Record<string, string> = {
  starter:        "Starter",
  wealth_builder: "Wealth Builder",
  financial_free: "Financial Free",
};

// ── MILIKI AI per-plan limits ────────────────────────────────────
// Shared with chat.ts / send-report.ts — single source of truth.
export const PLAN_AI_LIMITS: Record<string, {
  milikiAiMessages: number | null;   // null = unlimited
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
    milikiAiMessages:  null,   // unlimited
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
  wealth_builder: "#C09040",   // bronze / copper
  financial_free: "#D4AF37",   // gold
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
// Annual = 10 months price (2 months free)
const ANNUAL_PRICES  = {
  wealth_builder: MONTHLY_PRICES.wealth_builder * 10,   // 2,490
  financial_free: MONTHLY_PRICES.financial_free * 10,   // 4,990
};

// ────────────────────────────────────────────────────────────────
function Header() {
  const navigate = useNavigate();
  const th = useTheme();
  const isDay = th.mode === "day";

  // Light: white header, dark title text — maximum contrast
  // Dark: near-black header, white title text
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
      <button
        onClick={() => navigate({ to: "/profile" })}
        style={{ background: "transparent", padding: 0, display: "flex", alignItems: "center", border: "none", cursor: "pointer" }}
        aria-label="Back"
      >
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

// ── Hero ───────────────────────────────────────────────────────
function Hero({ currentPlan }: { currentPlan: string }) {
  const th = useTheme();
  const planLabel = ({
    starter: "Starter",
    wealth_builder: "Wealth Builder",
    financial_free: "Financial Free",
  } as Record<string, string>)[currentPlan] ?? "Starter";

  // Hero is always dark — brand identity anchor, keeps gold/white text legible in both themes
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

// ── Billing toggle ─────────────────────────────────────────────
function BillingToggle({ value, onChange }: { value: Billing; onChange: (v: Billing) => void }) {
  const th = useTheme();
  const isDay = th.mode === "day";

  const pill = (label: string, key: Billing) => {
    const active = value === key;
    return (
      <button
        onClick={() => onChange(key)}
        style={{
          padding: "8px 22px", borderRadius: 999,
          fontFamily: "Inter", fontSize: 13, fontWeight: active ? 700 : 600,
          color: active ? "#000000" : (isDay ? "#5C4A1E" : "#888888"),
          background: active ? "linear-gradient(135deg, #D4AF37, #A8860C)" : "transparent",
          border: "none", cursor: "pointer", transition: "all 0.2s ease",
        }}
      >
        {label}
      </button>
    );
  };

  return (
    <div className="flex flex-col items-center" style={{ marginTop: 20, marginBottom: 4 }}>
      <div className="flex" style={{
        background: isDay ? "rgba(139,105,20,0.10)" : "#1A1A1A",
        borderRadius: 999, padding: 4,
        border: `1px solid ${isDay ? "rgba(139,105,20,0.30)" : "transparent"}`,
      }}>
        {pill("Monthly", "monthly")}
        {pill("Annually", "annually")}
      </div>

      {/* "Get 2 Months FREE" — faster cognitive grab than "Save 20%" */}
      <div className="flex items-center" style={{ gap: 6, marginTop: 8 }}>
        <Gift size={13} color="#22C55E" />
        <p style={{ fontFamily: "Inter", fontSize: 11.5, color: "#22C55E", fontWeight: 700 }}>
          {value === "annually" ? "✓ 2 Months FREE applied" : "Switch to Annual — Get 2 Months FREE"}
        </p>
      </div>
    </div>
  );
}

// ── Feature row ────────────────────────────────────────────────
function Feature({ ok, text, accent, onDark }: { ok: boolean; text: string; accent?: string; onDark?: boolean }) {
  const th = useTheme();
  const isDay = th.mode === "day";

  // onDark=true  → card has a forced dark background (FinancialFree card, Hero)
  //              → always use white-spectrum text
  // onDark=false → card respects theme (Starter / WealthBuilder)
  //              → use theme-aware colours so light-cream bg stays readable
  const activeText   = onDark ? "#FFFFFF" : (isDay ? "#1A1200" : "#FFFFFF");
  const inactiveText = onDark ? "#555555" : (isDay ? "#8A7040" : "#444444");
  const crossColor   = onDark ? "#3A3A3A"  : (isDay ? "rgba(90,60,0,0.25)" : "#2A2A2A");

  return (
    <div className="flex items-start" style={{ gap: 12, marginBottom: 11 }}>
      {ok
        ? <Check size={14} color={accent ?? "#22C55E"} style={{ marginTop: 1, flexShrink: 0 }} />
        : <X size={14} color={crossColor} style={{ marginTop: 1, flexShrink: 0 }} />}
      <span style={{
        fontFamily: "Inter", fontSize: 13, lineHeight: 1.5,
        color: ok ? activeText : inactiveText,
        fontWeight: ok ? 600 : 400,
      }}>
        {text}
      </span>
    </div>
  );
}

// ── STARTER ────────────────────────────────────────────────────
function StarterCard({ currentPlan }: { currentPlan: string }) {
  const th = useTheme();
  const isDay = th.mode === "day";
  const isCurrent = currentPlan === "starter";

  // Light theme: white card so text is always black-on-white (max contrast)
  // Dark theme: #111111 card
  const cardBg     = isDay ? "#FFFFFF" : "#111111";
  const cardBorder = isDay ? "rgba(139,105,20,0.30)" : "#2A2A2A";
  const titleColor = isDay ? "#0A0A00" : "#FFFFFF";
  const priceColor = isDay ? "#0A0A00" : "#FFFFFF";
  const foreverColor = isDay ? "#5C4A1E" : "#A0A0A0";
  const dividerColor = isDay ? "rgba(139,105,20,0.20)" : "#1A1A1A";
  const btnBg      = isDay ? "rgba(139,105,20,0.10)" : "#1A1A1A";
  const btnBorder  = isDay ? "rgba(139,105,20,0.30)" : "#2A2A2A";
  const btnColor   = isDay ? "#7A6030" : "#555555";

  return (
    <div style={{
      background: cardBg,
      border: `1px solid ${cardBorder}`,
      borderRadius: 20, padding: 24, marginBottom: 16,
      boxShadow: isDay ? "0 2px 12px rgba(139,105,20,0.10)" : "none",
    }}>
      <div className="flex items-center justify-between">
        <h3 className="font-display" style={{ fontSize: 20, fontWeight: 700, color: titleColor }}>Starter</h3>
        {isCurrent && (
          <span style={{
            background: "rgba(212,175,55,0.12)", border: "0.5px solid #D4AF37",
            color: BRAND_GOLD, fontFamily: "Inter", fontSize: 10,
            borderRadius: 999, padding: "3px 10px", fontWeight: 700,
          }}>CURRENT PLAN</span>
        )}
      </div>

      <div className="flex items-baseline" style={{ marginTop: 12 }}>
        <span className="font-display" style={{ fontSize: 32, fontWeight: 700, color: priceColor }}>Free</span>
        <span style={{ fontFamily: "Inter", fontSize: 13, color: foreverColor, marginLeft: 8 }}>Forever</span>
      </div>

      <div style={{ height: 1, background: dividerColor, margin: "16px 0" }} />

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

      <button
        disabled
        style={{
          width: "100%", height: 48,
          background: btnBg, border: `1px solid ${btnBorder}`,
          color: btnColor,
          fontFamily: "Inter", fontSize: 13, fontWeight: 700,
          borderRadius: 12, cursor: "default", marginTop: 8,
        }}
      >
        {isCurrent ? "Your Current Plan" : "Start Free"}
      </button>
    </div>
  );
}

// ── WEALTH BUILDER ─────────────────────────────────────────────
function WealthBuilderCard({
  billing, onSelect, currentPlan,
}: { billing: Billing; onSelect: (price: number) => void; currentPlan: string }) {
  const th = useTheme();
  const isDay = th.mode === "day";
  const price     = billing === "monthly" ? MONTHLY_PRICES.wealth_builder : ANNUAL_PRICES.wealth_builder;
  const accent    = TIER_COLORS.wealth_builder;   // #C09040
  const isCurrent = currentPlan === "wealth_builder";

  // Light: white card, dark title, accent price — maximum contrast
  const cardBg     = isDay ? "#FFFFFF" : "#111111";
  const cardBorder = `1.5px solid ${accent}${isDay ? "99" : "66"}`;
  const titleColor = isDay ? "#0A0A00" : "#FFFFFF";
  const perColor   = isDay ? "#5C4A1E" : "#A0A0A0";
  const dividerCol = isDay ? `${accent}40` : `${accent}25`;

  return (
    <div style={{
      background: cardBg, border: cardBorder,
      borderRadius: 20, padding: 24, marginBottom: 16, position: "relative",
      boxShadow: isDay ? `0 2px 16px ${accent}18` : "none",
    }}>
      <div className="flex items-center justify-between">
        <h3 className="font-display" style={{ fontSize: 20, fontWeight: 700, color: titleColor }}>Wealth Builder</h3>
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          {isCurrent && (
            <span style={{
              background: `${accent}18`, border: `0.5px solid ${accent}`,
              color: accent, fontFamily: "Inter", fontSize: 10,
              borderRadius: 999, padding: "3px 10px", fontWeight: 700,
            }}>CURRENT PLAN</span>
          )}
          <Zap size={16} color={accent} />
        </div>
      </div>

      <div className="flex items-baseline" style={{ marginTop: 12 }}>
        <span className="font-display" style={{ fontSize: 32, fontWeight: 700, color: accent }}>
          KES {price.toLocaleString()}
        </span>
        <span style={{ fontFamily: "Inter", fontSize: 13, color: perColor, marginLeft: 6 }}>
          /{billing === "monthly" ? "month" : "year"}
        </span>
      </div>
      {billing === "annually" && (
        <p style={{ fontFamily: "Inter", fontSize: 11, color: "#16A34A", marginTop: 4, fontWeight: 700 }}>
          2 months FREE — saving KES {(MONTHLY_PRICES.wealth_builder * 2).toLocaleString()}
        </p>
      )}

      <div style={{ height: 1, background: dividerCol, margin: "16px 0" }} />

      <Feature ok text="Everything in Starter"                                    accent={accent} />
      <Feature ok text="Track up to 50 transactions/month"                        accent={accent} />
      <Feature ok text="5 active savings goals"                                   accent={accent} />
      <Feature ok text="Wealth Projector — 5-year horizon"                        accent={accent} />
      <Feature ok text="Full Wealth Score breakdown (all 6 axes)"                 accent={accent} />
      <Feature ok text="Full monthly PDF report (all sections)"                   accent={accent} />
      <Feature ok text="MILIKI AI — 50 messages/month + wealth context"           accent={accent} />
      <Feature ok text="MILIKI AI transaction limit warnings & nudges"             accent={accent} />
      <Feature ok text="Budget category over-spend alerts"                        accent={accent} />
      <Feature ok text="MILIKI Rank: Wealth Builder"                              accent={accent} />
      <Feature ok={false} text="Unlimited goals & transactions" />
      <Feature ok={false} text="10-year wealth projections" />
      <Feature ok={false} text="MILIKI AI unlimited messages" />
      <Feature ok={false} text="AI-powered email wealth reports" />
      <Feature ok={false} text="Portfolio tracking via MILIKI AI" />

      <button
        onClick={() => !isCurrent && onSelect(price)}
        disabled={isCurrent}
        style={{
          width: "100%", height: 52,
          background: isCurrent
            ? (isDay ? `${accent}22` : `${accent}33`)
            : `linear-gradient(135deg, ${accent}, #8B6010)`,
          color: isCurrent ? accent : "#000000",
          border: isCurrent ? `1px solid ${accent}` : "none",
          fontFamily: "Inter", fontSize: 14, fontWeight: 700,
          borderRadius: 12, marginTop: 10,
          cursor: isCurrent ? "default" : "pointer",
        }}
      >
        {isCurrent ? "Your Current Plan" : "Unlock Wealth Builder"}
      </button>
    </div>
  );
}

// ── FINANCIAL FREE (hero card) ─────────────────────────────────
// This card is ALWAYS dark regardless of theme — it is the premium
// brand-identity anchor. White text on the deep-gold dark gradient
// satisfies WCAG AA and reinforces the "elite" positioning.
function FinancialFreeCard({
  billing, onSelect, currentPlan,
}: { billing: Billing; onSelect: (price: number) => void; currentPlan: string }) {
  const price     = billing === "monthly" ? MONTHLY_PRICES.financial_free : ANNUAL_PRICES.financial_free;
  const accent    = TIER_COLORS.financial_free;   // #D4AF37
  const isCurrent = currentPlan === "financial_free";

  return (
    <>
      {/* ── MOST POPULAR / BEST VALUE floating banner ── */}
      <div style={{
        display: "flex", alignItems: "center", justifyContent: "center",
        marginBottom: -14, zIndex: 2, position: "relative",
      }}>
        <div style={{
          background: `linear-gradient(135deg, ${accent}, #A8860C)`,
          borderRadius: 999, padding: "5px 18px",
          fontFamily: "Inter", fontSize: 11, fontWeight: 800,
          color: "#000000", letterSpacing: 1,
          boxShadow: `0 4px 20px ${accent}66`,
        }}>
          MOST POPULAR · BEST VALUE
        </div>
      </div>

      {/* ── Dark card — always dark in both light & dark theme ── */}
      <div style={{
        background: "linear-gradient(150deg, #201C02, #111111, #0A0A00)",
        border: `2px solid ${accent}`,
        borderRadius: 22, padding: "28px 24px 24px",
        marginBottom: 16, position: "relative",
        boxShadow: `0 0 40px ${accent}30, 0 8px 32px rgba(0,0,0,0.7)`,
      }}>
        <style>{`
          @keyframes ff-shimmer {
            0%   { transform: translateX(-130%) skewX(-12deg); }
            100% { transform: translateX(230%) skewX(-12deg); }
          }
        `}</style>
        {/* Gold shimmer sweep */}
        <div style={{ position: "absolute", inset: 0, overflow: "hidden", pointerEvents: "none", borderRadius: 22 }}>
          <div style={{
            position: "absolute", top: 0, bottom: 0, width: "35%",
            background: `linear-gradient(90deg, transparent, ${accent}18, transparent)`,
            animation: "ff-shimmer 3.5s ease-in-out infinite",
          }} />
        </div>

        {/* Header */}
        <div className="flex items-center justify-between">
          <h3 className="font-display" style={{ fontSize: 22, fontWeight: 700, color: "#FFFFFF" }}>Financial Free</h3>
          <Crown size={20} color={accent} />
        </div>

        {/* Price */}
        <div className="flex items-baseline" style={{ marginTop: 14 }}>
          <span className="font-display" style={{ fontSize: 34, fontWeight: 700, color: accent }}>
            KES {price.toLocaleString()}
          </span>
          <span style={{ fontFamily: "Inter", fontSize: 13, color: "#B0B0B0", marginLeft: 6 }}>
            /{billing === "monthly" ? "month" : "year"}
          </span>
        </div>
        {billing === "annually" && (
          <p style={{ fontFamily: "Inter", fontSize: 11, color: "#4ADE80", marginTop: 4, fontWeight: 700 }}>
            2 months FREE — saving KES {(MONTHLY_PRICES.financial_free * 2).toLocaleString()}
          </p>
        )}

        {/* Decoy anchor — dark box, always readable */}
        <div style={{
          background: `${accent}18`, border: `1px solid ${accent}44`,
          borderRadius: 10, padding: "10px 14px", marginTop: 14,
        }}>
          <p style={{ fontFamily: "Inter", fontSize: 12, color: "#E8C96A", lineHeight: 1.6, fontWeight: 500 }}>
            Only KES {(MONTHLY_PRICES.financial_free - MONTHLY_PRICES.wealth_builder).toLocaleString()} more than Wealth Builder — unlocks unlimited MILIKI AI, 10-year projections, AI email reports, and zero caps on goals or transactions.
          </p>
        </div>

        <div style={{ height: 1, background: `${accent}35`, margin: "18px 0" }} />

        {/* All Feature rows pass onDark=true — text always white-spectrum */}
        <Feature ok text="Everything in Wealth Builder"                                         accent={accent} onDark />
        <Feature ok text="Unlimited active goals — no caps, ever"                               accent={accent} onDark />
        <Feature ok text="Unlimited transactions — full financial clarity"                       accent={accent} onDark />
        <Feature ok text="Wealth Projector — full 10-year horizon"                              accent={accent} onDark />
        <Feature ok text="MILIKI AI — unlimited messages, always on"                            accent={accent} onDark />
        <Feature ok text="MILIKI AI knows your plan, goals, budgets & wealth score"             accent={accent} onDark />
        <Feature ok text="MILIKI AI portfolio tracking & NSE scenario planning"                 accent={accent} onDark />
        <Feature ok text="AI-powered email wealth reports (reports@vtecgroup.co.ke)"            accent={accent} onDark />
        <Feature ok text="Full Wealth Score breakdown + AI improvement roadmap"                 accent={accent} onDark />
        <Feature ok text="Full monthly PDF report (all 5 sections)"                             accent={accent} onDark />
        <Feature ok text="MILIKI AI proactive alerts — over-budget, low savings, goal drift"    accent={accent} onDark />
        <Feature ok text="MILIKI Rank: Financial Free (Elite)"                                  accent={accent} onDark />

        <button
          onClick={() => !isCurrent && onSelect(price)}
          disabled={isCurrent}
          style={{
            width: "100%", height: 54, marginTop: 12,
            background: isCurrent ? `${accent}33` : `linear-gradient(135deg, ${accent}, #A8860C)`,
            color: isCurrent ? accent : "#000000",
            border: isCurrent ? `1px solid ${accent}` : "none",
            fontFamily: "Inter", fontSize: 15, fontWeight: 800,
            borderRadius: 14, cursor: isCurrent ? "default" : "pointer",
            letterSpacing: 0.3,
          }}
        >
          {isCurrent ? "Your Current Plan" : "Become Financial Free"}
        </button>
      </div>
    </>
  );
}

// ── Trust footer ───────────────────────────────────────────────
function TrustSection() {
  const th = useTheme();
  const isDay = th.mode === "day";

  // Light: dark-enough text on cream page background
  // Dark: mid-grey on near-black
  const labelColor = isDay ? "#5C4A1E" : "#888888";
  const subColor   = isDay ? "#7A6030" : "#444444";

  return (
    <div className="flex flex-col items-center text-center" style={{ marginTop: 8, padding: "0 20px 48px" }}>
      <div className="flex items-center justify-center" style={{ gap: 24 }}>
        {[
          { Icon: Shield,    label: "Secure"        },
          { Icon: Lock,      label: "Private"       },
          { Icon: RefreshCw, label: "Cancel Anytime" },
        ].map((p) => (
          <div key={p.label} className="flex items-center" style={{ gap: 6 }}>
            <p.Icon size={15} color={th.gold} />
            <span style={{ fontFamily: "Inter", fontSize: 11, fontWeight: 600, color: labelColor }}>{p.label}</span>
          </div>
        ))}
      </div>
      <p style={{
        fontFamily: "Inter", fontSize: 11,
        color: subColor, lineHeight: 1.6,
        marginTop: 12, maxWidth: 280,
      }}>
        Payments processed securely via M-Pesa. Cancel any time. MILIKI AI features activate the moment your plan is confirmed.
      </p>
    </div>
  );
}

// ── Celebration modal ──────────────────────────────────────────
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
    <div className="fixed inset-0 z-[60] flex items-center justify-center px-5"
      style={{ background: "rgba(0,0,0,0.88)", backdropFilter: "blur(6px)" }}>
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

      <div className="fixed inset-0 pointer-events-none overflow-hidden">
        {confetti.map((c) => (
          <span key={c.id} style={{
            position: "absolute", top: 0, left: `${c.left}%`,
            width: c.size, height: c.size * 0.4,
            background: c.color, borderRadius: 2, opacity: 0,
            animation: `miliki-confetti-fall ${c.duration}s ease-in ${c.delay}s forwards`,
            transform: `rotate(${c.rotate}deg)`,
          }} />
        ))}
        {fireworks.map((f) => (
          <span key={f.id} style={{
            position: "absolute", left: `${f.left}%`, top: `${f.top}%`,
            width: 90, height: 90, borderRadius: "50%",
            background: `radial-gradient(circle, ${f.color}AA 0%, ${f.color}00 70%)`,
            opacity: 0,
            animation: `miliki-firework-burst 1.1s ease-out ${f.delay}s forwards`,
          }} />
        ))}
      </div>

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
          <div style={{
            position: "absolute", top: 0, bottom: 0, width: "40%",
            background: "linear-gradient(90deg, transparent, rgba(255,255,255,0.08), transparent)",
            animation: "miliki-shimmer-sweep 2.6s ease-in-out infinite",
          }} />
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

        <button
          onClick={onDone}
          style={{
            width: "100%", height: 50, marginTop: 24,
            background: `linear-gradient(135deg, ${meta.confettiColors[0]}, #8B6010)`,
            color: "#000000", border: "none", borderRadius: 12,
            fontFamily: "Inter", fontSize: 14, fontWeight: 700, cursor: "pointer",
          }}
        >
          Enter MILIKI as {meta.statusLabel.split(" ")[0]}
        </button>
      </div>
    </div>
  );
}

// ── Premium checkout modal (LIVE: SmartPay STK Push) ───────────
function PremiumCheckoutModal({
  plan, billing, onClose, onSuccess,
}: { 
  plan: { name: string; price: number } | null; 
  billing: Billing; 
  onClose: () => void;
  onSuccess: (planKey: keyof typeof PLAN_RANK_MAP) => void;
}) {
  const [method, setMethod] = useState<PaymentMethod>("mpesa");
  const [phone, setPhone] = useState("");
  const [isProcessing, setIsProcessing] = useState(false);

  if (!plan) return null;

  const handleLockoutClick = (providerName: string) => {
    toast.info(`${providerName} integration is undergoing final API security and merchant compliance verification.`);
  };

  const handlePay = async () => {
    // Validate phone
    const cleanedPhone = phone.replace(/[^0-9]/g, "");
    if (cleanedPhone.length < 9) {
      notify.warning("Please enter a valid Kenyan phone number (e.g., 0712... or 2547...)");
      return;
    }

    setIsProcessing(true);
    try {
      // 1. Call our secure Cloudflare Worker endpoint
      const res = await fetch("/api/payments/initiate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          phone: cleanedPhone,
          plan: plan.name.toLowerCase().replace(" ", "_"),
          billing,
        }),
      });

      const data = await res.json();

      // 2. If SmartPay returns error, surface it
      if (!data.success) {
        notify.error(data.message || "Could not initiate payment. Please try again.");
        setIsProcessing(false);
        return;
      }

      // 3. STK Push sent successfully!
      notify.success("STK Push sent! Check your phone and enter your M-Pesa PIN.");
      setIsProcessing(false);
      onClose(); // Close the modal

      // 4. If payment is confirmed, update Supabase and show celebration
      // (Note: Actual confirmation requires a webhook/callback from SmartPay,
      //  but we assume the user pays instantly for this demo flow).
      const planKey = plan.name.toLowerCase().replace(" ", "_") as keyof typeof PLAN_RANK_MAP;
      onSuccess(planKey);

    } catch (e: any) {
      notify.error("Network error. Please check your connection and try again.");
      setIsProcessing(false);
    }
  };

  const PROVIDERS: Record<PaymentMethod, {
    name: string; badge: string; sub: string; color: string; bg: string; border: string;
    icon: typeof Smartphone; isActive?: boolean;
  }> = {
    mpesa:   { name: "M-Pesa Express",    badge: "M-PESA",  sub: "Safaricom STK Express",       color: "#52B743", bg: "rgba(82,183,67,0.1)",  border: "rgba(82,183,67,0.3)",  icon: Smartphone, isActive: true },
    airtel:  { name: "Airtel Money",      badge: "airtel",  sub: "Airtel Open API",             color: "#E50914", bg: "rgba(229,9,20,0.1)",   border: "rgba(229,9,20,0.3)",   icon: Phone },
    visa:    { name: "Visa / Mastercard", badge: "VISA",    sub: "Cybersource Secure Gateway",  color: "#1A1F71", bg: "rgba(26,31,113,0.2)",  border: "rgba(59,130,246,0.4)", icon: CreditCard },
    bank:    { name: "Bank Transfer",     badge: "BANK",    sub: "Pesalink / RTGS",             color: "#8B5CF6", bg: "rgba(139,92,246,0.1)", border: "rgba(139,92,246,0.3)", icon: Building2 },
    binance: { name: "Binance Pay",       badge: "BINANCE", sub: "Web3 Merchant Pay ID",        color: "#F0B90B", bg: "rgba(240,185,11,0.1)", border: "rgba(240,185,11,0.3)", icon: Hexagon },
  };

  const active = PROVIDERS[method];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-md px-4">
      <div
        className="w-full max-w-[380px] bg-[#111111] rounded-2xl p-5 relative border shadow-2xl overflow-hidden flex flex-col"
        style={{ borderColor: active.border, boxShadow: `0 16px 40px -8px ${active.color}25` }}
        onClick={(e) => e.stopPropagation()}
      >
        <button
          onClick={onClose}
          className="absolute top-4 right-4 text-gray-400 hover:text-white cursor-pointer z-20"
          style={{ background: "none", border: "none" }}
        >
          <X size={18} />
        </button>

        <div className="flex items-center justify-between mb-4 pr-6">
          <span className="text-xs font-bold tracking-wider text-gray-400 uppercase">Secure Checkout</span>
          <span className="text-[10px] text-amber-400 font-bold tracking-widest">secures your data</span>
        </div>

        <div className="bg-[#1A1A1A] rounded-xl p-3.5 mb-4 border border-white/5 flex items-center justify-between">
          <div>
            <h4 className="font-display text-white text-base font-bold">{plan.name}</h4>
            <p className="text-[11px] text-gray-400">Billed {billing === "monthly" ? "monthly" : "annually"}</p>
          </div>
          <span className="font-display text-xl font-extrabold text-[#D4AF37]">KES {plan.price.toLocaleString()}</span>
        </div>

        <p className="text-[11px] font-bold text-gray-400 mb-2 uppercase tracking-wider">Select Payment Rail</p>
        <div className="grid grid-cols-3 gap-1.5 mb-4 overflow-y-auto max-h-[140px] p-0.5">
          {(Object.keys(PROVIDERS) as PaymentMethod[]).map((key) => {
            const p = PROVIDERS[key];
            const isSelected = method === key;
            const MIcon = p.icon;
            const isActive = p.isActive || false;
            return (
              <button
                key={key}
                onClick={() => {
                  if (isActive) setMethod(key);
                  else handleLockoutClick(p.name);
                }}
                className="flex flex-col items-center justify-center p-2 rounded-xl border transition-all duration-150 cursor-pointer"
                style={{
                  background: isSelected ? p.bg : "#161616",
                  borderColor: isSelected ? p.color : "rgba(255,255,255,0.05)",
                  color: isSelected ? "#FFFFFF" : "#777777",
                  opacity: isActive ? 1 : 0.5,
                }}
              >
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

        {/* M-Pesa Phone Input */}
        <div className="flex flex-col gap-2.5 cursor-pointer group my-1">
          <div>
            <label className="text-[11px] text-gray-400 block mb-1">M-Pesa Phone Number</label>
            <div className="flex items-center rounded-xl overflow-hidden">
              <div className="h-12 px-3.5 flex items-center justify-center bg-[#161616] border-r-0 border border-white/5 text-gray-400 font-bold text-xs">+254</div>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="712345678"
                className="w-full h-12 bg-[#161616] border border-white/5 rounded-r-xl px-3.5 text-white text-sm font-mono focus:outline-none focus:border-[#D4AF37] focus:ring-1 focus:ring-[#D4AF37] transition-all"
              />
            </div>
          </div>

          <button
            onClick={handlePay}
            disabled={isProcessing}
            className="w-full text-black font-extrabold py-3.5 rounded-xl mt-1 flex items-center justify-center gap-2 transition-all"
            style={{
              background: isProcessing ? "rgba(212,175,55,0.5)" : "linear-gradient(135deg, #D4AF37, #A8860C)",
              cursor: isProcessing ? "not-allowed" : "pointer",
            }}
          >
            {isProcessing ? (
              <>
                <Loader2 size={16} className="animate-spin" /> Processing...
              </>
            ) : (
              <>
                <Lock size={14} className="text-black flex-shrink-0" /> Pay KES {plan.price.toLocaleString()}
              </>
            )}
          </button>
        </div>

        <div className="mt-4 p-3 rounded-xl bg-[#D4AF37]/5 border border-[#D4AF37]/20 flex items-start gap-2.5">
          <AlertCircle size={15} className="text-amber-400 flex-shrink-0 mt-0.5" />
          <p className="text-[11px] text-gray-300 leading-relaxed">You'll receive an M-Pesa STK Push prompt on your phone. Enter your PIN to confirm the upgrade instantly.</p>
        </div>
      </div>
    </div>
  );
}

// ── MAIN ──────────────────────────────────────────────────────
export function SubscriptionScreen() {
  const navigate = useNavigate();
  const th = useTheme();
  const [billing, setBilling] = useState<Billing>("monthly");
  const [selectedPlan, setSelectedPlan] = useState<{ name: string; price: number } | null>(null);
  const [celebratingPlan, setCelebratingPlan] = useState<string | null>(null);
  const { data: profile } = useProfile();
  const currentPlan = profile?.plan ?? "starter";

  /**
   * Confirms a plan change and fires the celebration moment.
   * Wire this to a real payment webhook / STK callback once billing is live.
   */
  async function completeUpgrade(planKey: keyof typeof PLAN_RANK_MAP) {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;
      const { error } = await supabase.from("profiles").update({ plan: planKey }).eq("id", user.id);
      if (error) throw error;
      setCelebratingPlan(planKey);
    } catch {
      notify.error("Could not update your plan. Please try again.");
    }
  }

  useEffect(() => {
    const pending = consumePendingCelebration();
    if (pending) setCelebratingPlan(pending);
  }, []);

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

      {/* ✅ Passing onSuccess={completeUpgrade} */}
      <PremiumCheckoutModal 
        plan={selectedPlan} 
        billing={billing} 
        onClose={() => setSelectedPlan(null)} 
        onSuccess={completeUpgrade}
      />
      <CelebrationModal
        planKey={celebratingPlan}
        onDone={() => { setCelebratingPlan(null); navigate({ to: "/profile" }); }}
      />
    </div>
  );
}