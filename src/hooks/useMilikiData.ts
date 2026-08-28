import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

// ── Cache Storage Keys ──────────────────────────────────────────
const CACHE_KEY_PROFILE      = "miliki_cached_profile";
const CACHE_KEY_TRANSACTIONS = "miliki_cached_transactions";
const CACHE_KEY_GOALS        = "miliki_cached_goals";
const CACHE_KEY_BUDGETS      = "miliki_cached_budgets";

// ── Types ───────────────────────────────────────────────────────
export interface Profile {
  id: string;
  full_name: string | null;
  email: string | null;
  avatar_url: string | null;
  plan: string;
  rank: string;
  streak?: number;
  member_since?: string;
  account_id?: string;
  subscription_active?: boolean;
  notification_preferences?: Record<string, boolean>;
  created_at?: string;
  updated_at?: string;
}

export interface Transaction {
  id: string;
  user_id: string;
  amount: number;
  type: "income" | "expense";
  category: string;
  note?: string | null;
  date: string;
  created_at?: string;
}

export interface Goal {
  id: string;
  user_id: string;
  name: string;
  target_amount: number;
  current_amount: number;
  category?: string;
  deadline?: string | null;
  created_at?: string;
}

export interface Budget {
  id: string;
  user_id: string;
  category: string;
  amount: number;
  period: "monthly" | "weekly";
  created_at?: string;
}

// ── Synchronous Storage Helpers ─────────────────────────────────
function getDiskCache<T>(key: string): T | undefined {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return undefined;
    return JSON.parse(raw) as T;
  } catch {
    return undefined;
  }
}

function setDiskCache<T>(key: string, data: T): void {
  try {
    if (data === undefined || data === null) return;
    localStorage.setItem(key, JSON.stringify(data));
  } catch {}
}

// ── 1. useProfile Hook (Offline-Hydrated) ────────────────────────
export function useProfile() {
  const queryClient = useQueryClient();

  return useQuery({
    queryKey: ["profile"],
    // 1. Instant 0ms hydration from disk storage before network request
    initialData: () => getDiskCache<Profile>(CACHE_KEY_PROFILE),
    queryFn: async (): Promise<Profile | null> => {
      const { data: sessionData, error: sessionError } = await supabase.auth.getSession();
      if (sessionError || !sessionData?.session?.user) {
        // Fall back to disk cache if session retrieval is offline
        const cached = getDiskCache<Profile>(CACHE_KEY_PROFILE);
        return cached ?? null;
      }

      const userId = sessionData.session.user.id;

      const { data, error } = await supabase
        .from("profiles")
        .select("*")
        .eq("id", userId)
        .single();

      if (error) {
        console.warn("[useProfile] Fetch error, preserving local cache:", error.message);
        return getDiskCache<Profile>(CACHE_KEY_PROFILE) ?? null;
      }

      if (data) {
        setDiskCache(CACHE_KEY_PROFILE, data);
      }

      return data as Profile;
    },
    networkMode: "offlineFirst",
    staleTime: 1000 * 60 * 10,
    gcTime: 1000 * 60 * 60 * 24 * 7,
  });
}

// ── 2. useTransactions Hook (Offline-Hydrated) ───────────────────
export function useTransactions() {
  return useQuery({
    queryKey: ["transactions"],
    initialData: () => getDiskCache<Transaction[]>(CACHE_KEY_TRANSACTIONS) ?? [],
    queryFn: async (): Promise<Transaction[]> => {
      const { data: sessionData } = await supabase.auth.getSession();
      const userId = sessionData?.session?.user?.id;
      if (!userId) {
        return getDiskCache<Transaction[]>(CACHE_KEY_TRANSACTIONS) ?? [];
      }

      const { data, error } = await supabase
        .from("transactions")
        .select("*")
        .eq("user_id", userId)
        .order("date", { ascending: false });

      if (error) {
        console.warn("[useTransactions] Network error, using cache:", error.message);
        return getDiskCache<Transaction[]>(CACHE_KEY_TRANSACTIONS) ?? [];
      }

      if (data) {
        setDiskCache(CACHE_KEY_TRANSACTIONS, data);
      }

      return (data as Transaction[]) ?? [];
    },
    networkMode: "offlineFirst",
    staleTime: 1000 * 60 * 5,
    gcTime: 1000 * 60 * 60 * 24 * 7,
  });
}

// ── 3. useGoals Hook (Offline-Hydrated) ──────────────────────────
export function useGoals() {
  return useQuery({
    queryKey: ["goals"],
    initialData: () => getDiskCache<Goal[]>(CACHE_KEY_GOALS) ?? [],
    queryFn: async (): Promise<Goal[]> => {
      const { data: sessionData } = await supabase.auth.getSession();
      const userId = sessionData?.session?.user?.id;
      if (!userId) {
        return getDiskCache<Goal[]>(CACHE_KEY_GOALS) ?? [];
      }

      const { data, error } = await supabase
        .from("goals")
        .select("*")
        .eq("user_id", userId)
        .order("created_at", { ascending: false });

      if (error) {
        console.warn("[useGoals] Network error, using cache:", error.message);
        return getDiskCache<Goal[]>(CACHE_KEY_GOALS) ?? [];
      }

      if (data) {
        setDiskCache(CACHE_KEY_GOALS, data);
      }

      return (data as Goal[]) ?? [];
    },
    networkMode: "offlineFirst",
    staleTime: 1000 * 60 * 10,
    gcTime: 1000 * 60 * 60 * 24 * 7,
  });
}

// ── 4. useBudgets Hook (Offline-Hydrated) ────────────────────────
export function useBudgets() {
  return useQuery({
    queryKey: ["budgets"],
    initialData: () => getDiskCache<Budget[]>(CACHE_KEY_BUDGETS) ?? [],
    queryFn: async (): Promise<Budget[]> => {
      const { data: sessionData } = await supabase.auth.getSession();
      const userId = sessionData?.session?.user?.id;
      if (!userId) {
        return getDiskCache<Budget[]>(CACHE_KEY_BUDGETS) ?? [];
      }

      const { data, error } = await supabase
        .from("budgets")
        .select("*")
        .eq("user_id", userId);

      if (error) {
        console.warn("[useBudgets] Network error, using cache:", error.message);
        return getDiskCache<Budget[]>(CACHE_KEY_BUDGETS) ?? [];
      }

      if (data) {
        setDiskCache(CACHE_KEY_BUDGETS, data);
      }

      return (data as Budget[]) ?? [];
    },
    networkMode: "offlineFirst",
    staleTime: 1000 * 60 * 10,
    gcTime: 1000 * 60 * 60 * 24 * 7,
  });
}

// ── 5. Consolidated useMilikiData Hook (Offline Computation) ────
export function useMilikiData() {
  const { data: profile, isLoading: isProfileLoading, refetch: refetchProfile } = useProfile();
  const { data: transactions = [], isLoading: isTxLoading, refetch: refetchTx } = useTransactions();
  const { data: goals = [], isLoading: isGoalsLoading, refetch: refetchGoals } = useGoals();
  const { data: budgets = [], isLoading: isBudgetsLoading, refetch: refetchBudgets } = useBudgets();

  // ── Compute Active Month Metrics Dynamically Offline ──────────
  const now = new Date();
  const currentYear = now.getFullYear();
  const currentMonth = now.getMonth();

  const monthlyTransactions = transactions.filter((tx) => {
    const d = new Date(tx.date);
    return d.getFullYear() === currentYear && d.getMonth() === currentMonth;
  });

  const totalIncome = monthlyTransactions
    .filter((tx) => tx.type === "income")
    .reduce((acc, tx) => acc + Number(tx.amount || 0), 0);

  const totalSpent = monthlyTransactions
    .filter((tx) => tx.type === "expense")
    .reduce((acc, tx) => acc + Number(tx.amount || 0), 0);

  const netBalance = totalIncome - totalSpent;

  // Monthly Budget Aggregate
  const totalMonthlyBudget = budgets.reduce((acc, b) => acc + Number(b.amount || 0), 0);
  const budgetUsedPercentage = totalMonthlyBudget > 0
    ? Math.min(100, Math.round((totalSpent / totalMonthlyBudget) * 100))
    : totalIncome > 0
    ? Math.min(100, Math.round((totalSpent / totalIncome) * 100))
    : 0;

  // Goals progress
  const goalsMetCount = goals.filter((g) => Number(g.current_amount) >= Number(g.target_amount)).length;

  // Net worth computation
  const totalSavings = goals.reduce((acc, g) => acc + Number(g.current_amount || 0), 0);
  const netWorth = Math.max(0, netBalance + totalSavings);

  const refetchAll = async () => {
    await Promise.all([
      refetchProfile(),
      refetchTx(),
      refetchGoals(),
      refetchBudgets(),
    ]);
  };

  return {
    profile,
    transactions,
    goals,
    budgets,
    metrics: {
      totalIncome,
      totalSpent,
      netBalance,
      totalMonthlyBudget,
      budgetUsedPercentage,
      goalsMetCount,
      totalGoalsCount: goals.length,
      monthlyTxCount: monthlyTransactions.length,
      totalSavings,
      netWorth,
    },
    isLoading: isProfileLoading || isTxLoading || isGoalsLoading || isBudgetsLoading,
    refetchAll,
  };
}

// ── 6. Mutations with Optimistic Disk Sync ───────────────────────
export function useUpdateProfile() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (updated: Partial<Profile>) => {
      const { data: sessionData } = await supabase.auth.getSession();
      const userId = sessionData?.session?.user?.id;
      if (!userId) throw new Error("Unauthorized");

      const { data, error } = await supabase
        .from("profiles")
        .update(updated)
        .eq("id", userId)
        .select()
        .single();

      if (error) throw error;
      return data as Profile;
    },
    onSuccess: (newProfile) => {
      if (newProfile) {
        setDiskCache(CACHE_KEY_PROFILE, newProfile);
        queryClient.setQueryData(["profile"], newProfile);
      }
    },
  });
}

export function useAddTransaction() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (newTx: Omit<Transaction, "id" | "user_id" | "created_at">) => {
      const { data: sessionData } = await supabase.auth.getSession();
      const userId = sessionData?.session?.user?.id;
      if (!userId) throw new Error("Unauthorized");

      const payload = { ...newTx, user_id: userId };

      const { data, error } = await supabase
        .from("transactions")
        .insert(payload)
        .select()
        .single();

      if (error) throw error;
      return data as Transaction;
    },
    onSuccess: (createdTx) => {
      const prev = getDiskCache<Transaction[]>(CACHE_KEY_TRANSACTIONS) ?? [];
      const updated = [createdTx, ...prev];
      setDiskCache(CACHE_KEY_TRANSACTIONS, updated);
      queryClient.setQueryData(["transactions"], updated);
    },
  });
}
