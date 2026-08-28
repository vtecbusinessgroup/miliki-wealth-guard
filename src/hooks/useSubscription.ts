/**
 * useSubscription.ts
 * ──────────────────────────────────────────────────────────────────
 * Central subscription & 14-day Premium Trial state management for MILIKI.
 *
 * HOW THE TRIAL WORKS:
 *  • On signup, the profile row already has `plan = 'starter'` and `created_at`
 *    from Supabase. We compute trial status by comparing created_at + 14 days
 *    to today (server-of-record; we use the Supabase `now()` indirectly via
 *    the profile fetch timestamp).
 *  • If within 14 days AND plan is still 'starter' → treat as TRIAL.
 *  • After 14 days or once the user upgrades → use actual plan field.
 *  • No credit card is ever required to start the trial.
 *
 * PLAN LIMITS:
 *  • starter:        2 goals, 20 tx/month, Basic Projector
 *  • wealth_builder: 5 goals, 50 tx/month, 5-year Projector
 *  • financial_free: ∞ goals, ∞ tx/month, 10-year Projector, AI, Portfolio
 *  • trial:          FINANCIAL_FREE features, no payment
 *
 * USAGE:
 *   const sub = useSubscription();
 *   sub.effectivePlan        → 'trial' | 'starter' | 'wealth_builder' | 'financial_free'
 *   sub.isTrialActive        → boolean
 *   sub.trialDaysLeft        → number (0 when expired)
 *   sub.trialInsightValue    → string e.g. "KES 3,200"
 *   sub.goalLimit            → number | null (null = unlimited)
 *   sub.txLimit              → number | null
 *   sub.canAccessAI          → boolean
 *   sub.canAccessPortfolio   → boolean
 *   sub.canAccessProjector5yr→ boolean
 *   sub.showScoreBreakdown   → boolean
 *   sub.showFullReport       → boolean
 * ──────────────────────────────────────────────────────────────────
 */

import { useMemo, useEffect } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useProfile, useGoals, useTransactions } from "@/hooks/useMilikiData";

// ── Plan constants ────────────────────────────────────────────────
export const PLAN_LIMITS = {
  starter:        { goalLimit: 2,    txLimit: 20,   projectorYears: 1  },
  wealth_builder: { goalLimit: 5,    txLimit: 50,   projectorYears: 5  },
  financial_free: { goalLimit: null, txLimit: null, projectorYears: 10 },
  trial:          { goalLimit: null, txLimit: null, projectorYears: 10 },
} as const;

export type EffectivePlan = "trial" | "starter" | "wealth_builder" | "financial_free";

const TRIAL_DAYS = 14;

function computeTrialDaysLeft(createdAt: string | null | undefined): number {
  if (!createdAt) return 0;
  try {
    const created = new Date(createdAt).getTime();
    const now     = Date.now();
    const expiry  = created + TRIAL_DAYS * 24 * 60 * 60 * 1000;
    return Math.max(0, Math.ceil((expiry - now) / (24 * 60 * 60 * 1000)));
  } catch { return 0; }
}

/**
 * Compute a "value delivered" figure for the trial countdown.
 * We estimate the worth of insights unlocked: each transaction = KES 160,
 * each goal = KES 500, any AI usage = KES 1,000 flat.
 */
function computeInsightValue(txCount: number, goalCount: number): string {
  const val = txCount * 160 + goalCount * 500 + (txCount > 0 ? 1000 : 0);
  if (val >= 1_000_000) return `KES ${(val / 1_000_000).toFixed(1)}M`;
  if (val >= 1_000)     return `KES ${Math.round(val / 100) * 100 >= 1000 ? `${(val / 1_000).toFixed(1)}K` : Math.round(val).toLocaleString("en-US")}`;
  return `KES ${Math.round(val).toLocaleString("en-US")}`;
}

export function useSubscription() {
  const { data: profile }        = useProfile();
  const { data: goals = [] }     = useGoals();
  const { data: transactions = [] } = useTransactions(200);

  // ── Auto‑refresh on app resume or window focus ─────────────────
  const queryClient = useQueryClient();
  useEffect(() => {
    const invalidate = () => {
      queryClient.invalidateQueries({ queryKey: ["profile"] });
      queryClient.invalidateQueries({ queryKey: ["subscription"] });
    };

    // For Capacitor native app and web (visibilitychange works in WebView)
    const handleVisibility = () => {
      if (document.visibilityState === "visible") invalidate();
    };
    document.addEventListener("visibilitychange", handleVisibility);

    // For web / PWA (focus might not fire in WebView, but visibilitychange does)
    window.addEventListener("focus", invalidate);
    
    return () => {
      document.removeEventListener("visibilitychange", handleVisibility);
      window.removeEventListener("focus", invalidate);
    };
  }, [queryClient]);

  return useMemo(() => {
    const storedPlan  = (profile?.plan ?? "starter") as string;
    const createdAt   = profile?.created_at ?? null;
    const daysLeft    = computeTrialDaysLeft(createdAt);
    const isTrialActive = daysLeft > 0 && storedPlan === "starter";

    // effective plan drives all feature gates
    const effectivePlan: EffectivePlan = isTrialActive
      ? "trial"
      : (storedPlan as EffectivePlan);

    const isPremium =
      effectivePlan === "trial"          ||
      effectivePlan === "wealth_builder" ||
      effectivePlan === "financial_free";

    const limits = PLAN_LIMITS[effectivePlan] ?? PLAN_LIMITS.starter;

    // insight value for the trial banner
    const now = new Date();
    const currentMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
    const monthTxCount = transactions.filter((t) => t.date?.startsWith(currentMonth)).length;
    const insightValue = computeInsightValue(transactions.length, goals.length);

    // usage counters (month-scoped for transactions)
    const monthlyTxCount = monthTxCount;
    const activeGoalCount = goals.filter((g) => g.status !== "completed").length;

    // gate flags
    const canAccessAI           = isPremium;
    const canAccessPortfolio    = effectivePlan === "trial" || effectivePlan === "financial_free";
    const canAccessProjector5yr = effectivePlan !== "starter";
    const showScoreBreakdown    = isPremium;
    const showFullReport        = isPremium;

    // looming-loss: warn when 2 days remain
    const showLoomingLoss = isTrialActive && daysLeft <= 2;

    // usage bar — only relevant for starter post-trial
    const txUsagePct  = limits.txLimit ? Math.min(100, Math.round((monthlyTxCount / limits.txLimit) * 100)) : 0;
    const goalUsagePct = limits.goalLimit ? Math.min(100, Math.round((activeGoalCount / limits.goalLimit) * 100)) : 0;
    const goalLimitHit = limits.goalLimit !== null && activeGoalCount >= limits.goalLimit;

    return {
      effectivePlan,
      storedPlan,
      isTrialActive,
      trialDaysLeft:     daysLeft,
      trialInsightValue: insightValue,
      showLoomingLoss,
      goalLimit:         limits.goalLimit,
      txLimit:           limits.txLimit,
      projectorYears:    limits.projectorYears,
      monthlyTxCount,
      activeGoalCount,
      txUsagePct,
      goalUsagePct,
      goalLimitHit,
      isPremium,
      canAccessAI,
      canAccessPortfolio,
      canAccessProjector5yr,
      showScoreBreakdown,
      showFullReport,
    };
  }, [profile, goals, transactions]);
}