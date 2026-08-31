/**
 * useSubscription.ts
 * ──────────────────────────────────────────────────────────────────
 * Central subscription & 14-day Premium Trial state management for MILIKI.
 *
 * HOW THE TRIAL WORKS (v2 — Trial Rank):
 *  • On signup, plan = 'starter' and created_at set by Supabase.
 *  • If within 14 days AND plan is still 'starter' → effectivePlan = 'trial'.
 *  • Trial Rank gives access to ALL features (identical to financial_free).
 *  • Trial expires at midnight of day 14 (start of day 15).
 *  • After expiry with no upgrade → reverts to starter limits automatically.
 *  • User can upgrade to wealth_builder or financial_free at any point
 *    during the trial — storedPlan changes and trial logic no longer applies.
 *
 * HOW PAID PLANS WORK:
 *  • The smartpay-webhook sets subscription_active = true and
 *    subscription_expires_at = now + 30 days on the profile row.
 *  • We validate BOTH: plan must match AND subscription_active must be true
 *    AND the subscription must not be expired.
 *
 * PLAN LIMITS:
 *  • starter:        2 goals,    100 tx/month,  1-yr  Projector
 *  • wealth_builder: 5 goals,    200 tx/month,  5-yr  Projector
 *  • financial_free: ∞ goals,    ∞   tx/month,  10-yr Projector, AI, Portfolio
 *  • trial:          ∞ goals,    ∞   tx/month,  10-yr Projector, AI, Portfolio
 *                    (identical to financial_free — full features, time-limited)
 *
 * USAGE:
 *   const sub = useSubscription();
 *   sub.effectivePlan          → 'trial' | 'starter' | 'wealth_builder' | 'financial_free'
 *   sub.isTrialActive          → boolean
 *   sub.trialDaysLeft          → number (0 when expired)
 *   sub.trialInsightValue      → string e.g. "KES 3,200"
 *   sub.goalLimit              → number | null (null = unlimited)
 *   sub.txLimit                → number | null
 *   sub.mpesaSyncLimit         → number | null (M-Pesa SMS imported tx/month)
 *   sub.canAccessAI            → boolean
 *   sub.canAccessPortfolio     → boolean
 *   sub.canAccessProjector5yr  → boolean
 *   sub.showScoreBreakdown     → boolean
 *   sub.showFullReport         → boolean
 *   sub.subscriptionActive     → boolean (true = paid & not expired)
 *   sub.subscriptionDaysLeft   → number | null (days until paid plan expires)
 * ──────────────────────────────────────────────────────────────────
 */

import { useMemo, useEffect } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useProfile, useGoals, useTransactions } from "@/hooks/useMilikiData";

// ── Plan limits ────────────────────────────────────────────────────
// txLimit        = manual transaction entries per month
// mpesaSyncLimit = M-Pesa SMS imported transactions per month
// trial          = financial_free level (all features unlocked, time-limited)
export const PLAN_LIMITS = {
  starter: {
    goalLimit:      2,
    txLimit:        100,
    mpesaSyncLimit: 100,
    projectorYears: 1,
  },
  wealth_builder: {
    goalLimit:      5,
    txLimit:        200,
    mpesaSyncLimit: 200,
    projectorYears: 5,
  },
  financial_free: {
    goalLimit:      null,  // unlimited
    txLimit:        null,  // unlimited
    mpesaSyncLimit: null,  // unlimited
    projectorYears: 10,
  },
  trial: {
    goalLimit:      null,  // unlimited — full financial_free level
    txLimit:        null,  // unlimited
    mpesaSyncLimit: null,  // unlimited
    projectorYears: 10,
  },
} as const;

export type EffectivePlan = "trial" | "starter" | "wealth_builder" | "financial_free";

const TRIAL_DAYS = 14;

/**
 * Returns the number of whole days remaining in the trial.
 * Trial expires at midnight (00:00:00) on day 15 — i.e. the
 * start of the 15th day after signup.
 * Returns 0 once expired.
 */
function computeTrialDaysLeft(createdAt: string | null | undefined): number {
  if (!createdAt) return 0;
  try {
    const created = new Date(createdAt);
    // Expiry = midnight at the start of day 15 (14 full days after signup day)
    const expiry  = new Date(created);
    expiry.setDate(expiry.getDate() + TRIAL_DAYS);
    expiry.setHours(0, 0, 0, 0); // midnight of day 15
    const now     = Date.now();
    const msLeft  = expiry.getTime() - now;
    return Math.max(0, Math.ceil(msLeft / (24 * 60 * 60 * 1000)));
  } catch { return 0; }
}

function computeSubscriptionDaysLeft(expiresAt: string | null | undefined): number | null {
  if (!expiresAt) return null;
  try {
    const expiry = new Date(expiresAt).getTime();
    const now    = Date.now();
    return Math.max(0, Math.ceil((expiry - now) / (24 * 60 * 60 * 1000)));
  } catch { return null; }
}

function isPaidPlanActive(
  subscriptionActive: boolean | null | undefined,
  expiresAt: string | null | undefined,
): boolean {
  if (!subscriptionActive) return false;
  if (!expiresAt) return true; // legacy row — trust the flag
  const daysLeft = computeSubscriptionDaysLeft(expiresAt);
  return daysLeft === null || daysLeft > 0;
}

function computeInsightValue(txCount: number, goalCount: number): string {
  const val = txCount * 160 + goalCount * 500 + (txCount > 0 ? 1000 : 0);
  if (val >= 1_000_000) return `KES ${(val / 1_000_000).toFixed(1)}M`;
  if (val >= 1_000) {
    const k = val / 1_000;
    return `KES ${k.toFixed(1)}K`;
  }
  return `KES ${Math.round(val).toLocaleString("en-US")}`;
}

export function useSubscription() {
  const { data: profile }           = useProfile();
  const { data: goals = [] }        = useGoals();
  const { data: transactions = [] } = useTransactions(200);

  // ── Auto-refresh on app resume or window focus ──────────────────
  const queryClient = useQueryClient();
  useEffect(() => {
    const invalidate = () => {
      queryClient.invalidateQueries({ queryKey: ["profile"] });
      queryClient.invalidateQueries({ queryKey: ["subscription"] });
    };
    const handleVisibility = () => {
      if (document.visibilityState === "visible") invalidate();
    };
    document.addEventListener("visibilitychange", handleVisibility);
    window.addEventListener("focus", invalidate);
    return () => {
      document.removeEventListener("visibilitychange", handleVisibility);
      window.removeEventListener("focus", invalidate);
    };
  }, [queryClient]);

  return useMemo(() => {
    const storedPlan         = (profile?.plan ?? "starter") as string;
    const createdAt          = profile?.created_at ?? null;
    const subscriptionActive = (profile as any)?.subscription_active ?? false;
    const expiresAt          = (profile as any)?.subscription_expires_at ?? null;

    // ── Trial logic ──────────────────────────────────────────────
    const daysLeft = computeTrialDaysLeft(createdAt);

    // Trial is active if:
    //   1. Within 14 days of signup (daysLeft > 0), AND
    //   2. User is still on starter plan (hasn't upgraded to a paid plan yet).
    // Once a user pays, storedPlan changes and trial logic no longer applies.
    const isTrialActive = daysLeft > 0 && storedPlan === "starter";

    // ── Paid plan validation ─────────────────────────────────────
    const isPaidAndActive = storedPlan !== "starter"
      ? isPaidPlanActive(subscriptionActive, expiresAt)
      : false;

    const subscriptionDaysLeft = storedPlan !== "starter"
      ? computeSubscriptionDaysLeft(expiresAt)
      : null;

    // ── Effective plan ────────────────────────────────────────────
    // Priority: paid-and-active > trial > starter (fallback)
    // After trial expires with no payment → falls back to starter limits.
    const effectivePlan: EffectivePlan = isPaidAndActive
      ? (storedPlan as EffectivePlan)
      : isTrialActive
        ? "trial"
        : "starter";

    const isPremium =
      effectivePlan === "trial"          ||
      effectivePlan === "wealth_builder" ||
      effectivePlan === "financial_free";

    const limits = PLAN_LIMITS[effectivePlan] ?? PLAN_LIMITS.starter;

    // ── Usage counters ───────────────────────────────────────────
    const now          = new Date();
    const currentMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
    const monthTxCount = transactions.filter((t) => t.date?.startsWith(currentMonth)).length;
    const insightValue = computeInsightValue(transactions.length, goals.length);
    const monthlyTxCount  = monthTxCount;
    const activeGoalCount = goals.filter((g) => g.status !== "completed").length;

    // ── Feature gates ────────────────────────────────────────────
    // Trial Rank unlocks ALL features at financial_free level
    const canAccessAI            = isPremium;
    const canAccessPortfolio     = effectivePlan === "trial" || effectivePlan === "financial_free";
    const canAccessProjector5yr  = effectivePlan !== "starter";
    const canAccessProjector10yr = effectivePlan === "trial" || effectivePlan === "financial_free";
    const showScoreBreakdown     = isPremium;
    const showFullReport         = isPremium;
    const canAccessEmailReports  = effectivePlan === "trial" || effectivePlan === "financial_free";

    // ── Trial urgency ────────────────────────────────────────────
    const showLoomingLoss = isTrialActive && daysLeft <= 2;

    // ── Usage bars ───────────────────────────────────────────────
    const txUsagePct   = limits.txLimit   ? Math.min(100, Math.round((monthlyTxCount  / limits.txLimit)   * 100)) : 0;
    const goalUsagePct = limits.goalLimit ? Math.min(100, Math.round((activeGoalCount / limits.goalLimit) * 100)) : 0;
    const goalLimitHit = limits.goalLimit !== null && activeGoalCount >= limits.goalLimit;

    return {
      // Plan identity
      effectivePlan,
      storedPlan,

      // Trial
      isTrialActive,
      trialDaysLeft:        daysLeft,
      trialInsightValue:    insightValue,
      showLoomingLoss,

      // Paid subscription status
      subscriptionActive:   isPaidAndActive,
      subscriptionDaysLeft,

      // Limits
      goalLimit:            limits.goalLimit,
      txLimit:              limits.txLimit,
      mpesaSyncLimit:       limits.mpesaSyncLimit,
      projectorYears:       limits.projectorYears,

      // Usage
      monthlyTxCount,
      activeGoalCount,
      txUsagePct,
      goalUsagePct,
      goalLimitHit,

      // Feature flags
      isPremium,
      canAccessAI,
      canAccessPortfolio,
      canAccessProjector5yr,
      canAccessProjector10yr,
      showScoreBreakdown,
      showFullReport,
      canAccessEmailReports,
    };
  }, [profile, goals, transactions]);
}
