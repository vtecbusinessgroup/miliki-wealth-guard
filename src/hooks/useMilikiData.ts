import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

// ── Types ─────────────────────────────────────────────────────────────
export interface Profile {
  id: string;
  full_name: string | null;
  email: string | null;
  avatar_url: string | null;
  account_id?: string | null;
  plan: string;
  rank: string;
  subscription_active: boolean;
  member_since?: string | null;
  created_at?: string;
  notification_preferences?: Record<string, any>;
  [key: string]: any;
}

export interface Transaction {
  id: string;
  user_id: string;
  type: "income" | "expense";
  amount: number;
  category: string;
  description?: string | null;
  date: string;
  created_at: string;
}

export interface Goal {
  id: string;
  user_id: string;
  name: string;
  target_amount: number;
  current_amount: number;
  deadline?: string | null;
  category?: string | null;
  is_completed?: boolean;
}

export interface Budget {
  id: string;
  user_id: string;
  category: string;
  allocated_amount: number;
  spent_amount?: number;
  period?: string;
}

// ── Storage Keys for Synchronous Offline Hydration ────────────────────
const CACHE_KEYS = {
  PROFILE: "miliki_cache_profile",
  TRANSACTIONS: "miliki_cache_transactions",
  GOALS: "miliki_cache_goals",
  BUDGETS: "miliki_cache_budgets",
  SNAPSHOT: "miliki_cache_snapshot",
};

// ── Synchronous Storage Utilities ──────────────────────────────────────
function getLocalCache<T>(key: string): T | null {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return null;
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

function setLocalCache<T>(key: string, data: T): void {
  try {
    if (data !== undefined && data !== null) {
      localStorage.setItem(key, JSON.stringify(data));
    }
  } catch {}
}

// ── Profile Hook ──────────────────────────────────────────────────────
export function useProfile() {
  return useQuery({
    queryKey: ["profile"],
    // 0ms instant hydration from device storage
    initialData: () => getLocalCache<Profile>(CACHE_KEYS.PROFILE) ?? undefined,
    queryFn: async () => {
      try {
        const { data: { session }, error: sessionError } = await supabase.auth.getSession();
        if (sessionError || !session?.user) {
          return getLocalCache<Profile>(CACHE_KEYS.PROFILE) ?? null;
        }

        const { data, error } = await supabase
          .from("profiles")
          .select("*")
          .eq("id", session.user.id)
          .single();

        if (error) {
          console.warn("[useProfile] Falling back to offline profile cache:", error.message);
          return getLocalCache<Profile>(CACHE_KEYS.PROFILE) ?? null;
        }

        if (data) {
          setLocalCache(CACHE_KEYS.PROFILE, data);
        }
        return data as Profile;
      } catch (err) {
        return getLocalCache<Profile>(CACHE_KEYS.PROFILE) ?? null;
      }
    },
    networkMode: "offlineFirst",
    staleTime: 1000 * 60 * 10, // 10 mins
  });
}

// ── Transactions Hook ──────────────────────────────────────────────────
export function useTransactions() {
  return useQuery({
    queryKey: ["transactions"],
    initialData: () => getLocalCache<Transaction[]>(CACHE_KEYS.TRANSACTIONS) ?? [],
    queryFn: async () => {
      try {
        const { data: { session } } = await supabase.auth.getSession();
        if (!session?.user) return getLocalCache<Transaction[]>(CACHE_KEYS.TRANSACTIONS) ?? [];

        const { data, error } = await supabase
          .from("transactions")
          .select("*")
          .eq("user_id", session.user.id)
          .order("date", { ascending: false });

        if (error) {
          return getLocalCache<Transaction[]>(CACHE_KEYS.TRANSACTIONS) ?? [];
        }

        if (data) {
          setLocalCache(CACHE_KEYS.TRANSACTIONS, data);
        }
        return (data as Transaction[]) ?? [];
      } catch {
        return getLocalCache<Transaction[]>(CACHE_KEYS.TRANSACTIONS) ?? [];
      }
    },
    networkMode: "offlineFirst",
    staleTime: 1000 * 60 * 5,
  });
}

// ── Goals Hook ────────────────────────────────────────────────────────
export function useGoals() {
  return useQuery({
    queryKey: ["goals"],
    initialData: () => getLocalCache<Goal[]>(CACHE_KEYS.GOALS) ?? [],
    queryFn: async () => {
      try {
        const { data: { session } } = await supabase.auth.getSession();
        if (!session?.user) return getLocalCache<Goal[]>(CACHE_KEYS.GOALS) ?? [];

        const { data, error } = await supabase
          .from("goals")
          .select("*")
          .eq("user_id", session.user.id)
          .order("created_at", { ascending: false });

        if (error) return getLocalCache<Goal[]>(CACHE_KEYS.GOALS) ?? [];

        if (data) setLocalCache(CACHE_KEYS.GOALS, data);
        return (data as Goal[]) ?? [];
      } catch {
        return getLocalCache<Goal[]>(CACHE_KEYS.GOALS) ?? [];
      }
    },
    networkMode: "offlineFirst",
    staleTime: 1000 * 60 * 10,
  });
}

// ── Budgets Hook ──────────────────────────────────────────────────────
export function useBudgets() {
  return useQuery({
    queryKey: ["budgets"],
    initialData: () => getLocalCache<Budget[]>(CACHE_KEYS.BUDGETS) ?? [],
    queryFn: async () => {
      try {
        const { data: { session } } = await supabase.auth.getSession();
        if (!session?.user) return getLocalCache<Budget[]>(CACHE_KEYS.BUDGETS) ?? [];

        const { data, error } = await supabase
          .from("budgets")
          .select("*")
          .eq("user_id", session.user.id);

        if (error) return getLocalCache<Budget[]>(CACHE_KEYS.BUDGETS) ?? [];

        if (data) setLocalCache(CACHE_KEYS.BUDGETS, data);
        return (data as Budget[]) ?? [];
      } catch {
        return getLocalCache<Budget[]>(CACHE_KEYS.BUDGETS) ?? [];
      }
    },
    networkMode: "offlineFirst",
    staleTime: 1000 * 60 * 10,
  });
}

// ── Consolidated Miliki Financial Data Hook ───────────────────────────
export function useMilikiData() {
  const profileQuery = useProfile();
  const txQuery = useTransactions();
  const goalsQuery = useGoals();
  const budgetsQuery = useBudgets();

  const profile = profileQuery.data ?? null;
  const transactions = txQuery.data ?? [];
  const goals = goalsQuery.data ?? [];
  const budgets = budgetsQuery.data ?? [];

  // Compute Current Month Totals
  const now = new Date();
  const currentYear = now.getFullYear();
  const currentMonth = now.getMonth();

  const currentMonthTxs = transactions.filter((tx) => {
    const d = new Date(tx.date || tx.created_at);
    return d.getFullYear() === currentYear && d.getMonth() === currentMonth;
  });

  const totalIncome = currentMonthTxs
    .filter((tx) => tx.type === "income")
    .reduce((sum, tx) => sum + Number(tx.amount || 0), 0);

  const totalSpent = currentMonthTxs
    .filter((tx) => tx.type === "expense")
    .reduce((sum, tx) => sum + Number(tx.amount || 0), 0);

  const remaining = totalIncome - totalSpent;
  const budgetUsedPercent = totalIncome > 0 ? Math.min(Math.round((totalSpent / totalIncome) * 100), 100) : 0;

  const goalsMetCount = goals.filter((g) => g.is_completed || (g.current_amount >= g.target_amount)).length;

  return {
    profile,
    transactions,
    goals,
    budgets,
    snapshot: {
      income: totalIncome,
      spent: totalSpent,
      remaining,
      budgetUsedPercent,
      goalsMet: goalsMetCount,
      totalGoals: goals.length,
    },
    // True loading state only applies if there is zero cached data
    isLoading: profileQuery.isLoading && !profile,
    isRefetching: profileQuery.isFetching || txQuery.isFetching,
    error: profileQuery.error || txQuery.error,
  };
}
