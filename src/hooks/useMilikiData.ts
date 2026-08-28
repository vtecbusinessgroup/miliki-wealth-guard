import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "./useAuth";

// ─── Offline Storage Helpers ──────────────────────────────────────────────────
const CACHE_KEY_PROFILE = "miliki_cached_profile";
const CACHE_KEY_GOALS = "miliki_cached_goals";
const CACHE_KEY_TRANSACTIONS = "miliki_cached_transactions";
const CACHE_KEY_ASSETS = "miliki_cached_assets";
const CACHE_KEY_BUDGETS = "miliki_cached_budgets";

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

// ─── Types ────────────────────────────────────────────────────────────────────

export type Goal = {
  id: string;
  user_id: string;
  name: string;
  category: string;
  target_amount: number;
  saved_amount: number;
  target_date: string | null;
  status: string;
  created_at: string;
};

export type Transaction = {
  id: string;
  user_id: string;
  type: "income" | "expense";
  amount: number;
  category: string;
  description: string | null;
  date: string;
  receipt_number?: string | null; // Added to capture M-Pesa receipt codes
  created_at: string;
};

export type Asset = {
  id: string;
  user_id: string;
  name: string;
  asset_type: string;
  current_value: number;
  purchase_value: number | null;
  notes: string | null;
  created_at: string;
};

export type NotificationPrefs = {
  goal_reminders: boolean;
  wealth_tips: boolean;
  transaction_alerts: boolean;
  miliki_updates: boolean;
  investment_alerts: boolean;
};

export type Profile = {
  id: string;
  full_name: string | null;
  nickname: string | null;
  phone: string | null;
  id_number: string | null;
  avatar_url: string | null;
  email: string | null;
  plan: string;
  rank: string;
  streak: number;
  notification_preferences: NotificationPrefs;
  mpesa_sync_enabled: boolean;
  mpesa_last_synced_at: string | null;
  deletion_requested_at: string | null;
  scheduled_deletion_at: string | null;
  created_at: string;
  miliki_id: string | null;
};

export type DeviceToken = {
  id:                 string
  user_id:            string
  token:              string
  platform:           'android' | 'ios' | 'web'
  device_fingerprint: string
  is_active:          boolean
  app_version:        string | null
  created_at:         string
  updated_at:         string
}

// ─── Read hooks ───────────────────────────────────────────────────────────────

/**
 * FIX: queryFn wraps the Supabase call in try/catch.
 * An RLS 403, a missing table, or a network blip returns the cached data
 * instead of throwing or returning null — keeping the Home tab alive with real user data.
 */
export function useProfile() {
  const { user } = useAuth();
  return useQuery({
    queryKey: ["profile", user?.id],
    enabled: !!user,
    initialData: () => getDiskCache<Profile>(CACHE_KEY_PROFILE),
    queryFn: async (): Promise<Profile | null> => {
      try {
        const { data, error } = await supabase
          .from("profiles")
          .select("*")
          .eq("id", user!.id)
          .maybeSingle();
        if (error) {
          console.error("[useProfile] Supabase error:", error.message, error.code);
          return getDiskCache<Profile>(CACHE_KEY_PROFILE) ?? null; // Degrade gracefully to cache
        }
        if (data) setDiskCache(CACHE_KEY_PROFILE, data);
        return data as Profile | null;
      } catch (e) {
        console.error("[useProfile] Unexpected error:", e);
        return getDiskCache<Profile>(CACHE_KEY_PROFILE) ?? null;
      }
    },
    networkMode: "offlineFirst",
    staleTime: 1000 * 60 * 5,
    gcTime: 1000 * 60 * 60 * 24 * 7,
  });
}

export function useUpdateProfile() {
  const { user } = useAuth();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (patch: Partial<Profile>) => {
      if (!user) throw new Error("Not signed in");
      const { error } = await supabase
        .from("profiles")
        .update(patch)
        .eq("id", user.id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["profile"] }),
  });
}

/**
 * FIX: Returns cached data on any error so the Home tab renders the actual
 * offline goals list rather than showing an empty state or throwing.
 */
export function useGoals() {
  const { user } = useAuth();
  return useQuery({
    queryKey: ["goals", user?.id],
    enabled: !!user,
    initialData: () => getDiskCache<Goal[]>(CACHE_KEY_GOALS),
    queryFn: async (): Promise<Goal[]> => {
      try {
        const { data, error } = await supabase
          .from("goals")
          .select("*")
          .order("created_at", { ascending: false });
        if (error) {
          console.error("[useGoals] Supabase error:", error.message, error.code);
          return getDiskCache<Goal[]>(CACHE_KEY_GOALS) ?? []; // RLS miss or missing table — use cache
        }
        if (data) setDiskCache(CACHE_KEY_GOALS, data);
        return (data ?? []) as Goal[];
      } catch (e) {
        console.error("[useGoals] Unexpected error:", e);
        return getDiskCache<Goal[]>(CACHE_KEY_GOALS) ?? [];
      }
    },
    networkMode: "offlineFirst",
    staleTime: 1000 * 60 * 5,
    gcTime: 1000 * 60 * 60 * 24 * 7,
  });
}

/**
 * FIX: Returns cached data on any error — maintains transaction history offline.
 */
export function useTransactions(limit?: number) {
  const { user } = useAuth();
  const cacheKey = `${CACHE_KEY_TRANSACTIONS}_${limit ?? "all"}`;
  
  return useQuery({
    queryKey: ["transactions", user?.id, limit ?? "all"],
    enabled: !!user,
    initialData: () => getDiskCache<Transaction[]>(cacheKey),
    queryFn: async (): Promise<Transaction[]> => {
      try {
        let q = supabase
          .from("transactions")
          .select("*")
          .order("date", { ascending: false })
          .order("created_at", { ascending: false });
        if (limit) q = q.limit(limit);
        const { data, error } = await q;
        if (error) {
          console.error("[useTransactions] Supabase error:", error.message, error.code);
          return getDiskCache<Transaction[]>(cacheKey) ?? [];
        }
        if (data) setDiskCache(cacheKey, data);
        return (data ?? []) as Transaction[];
      } catch (e) {
        console.error("[useTransactions] Unexpected error:", e);
        return getDiskCache<Transaction[]>(cacheKey) ?? [];
      }
    },
    networkMode: "offlineFirst",
    staleTime: 1000 * 60 * 5,
    gcTime: 1000 * 60 * 60 * 24 * 7,
  });
}

/**
 * FIX: Returns cached data on any error.
 */
export function useAssets() {
  const { user } = useAuth();
  return useQuery({
    queryKey: ["assets", user?.id],
    enabled: !!user,
    initialData: () => getDiskCache<Asset[]>(CACHE_KEY_ASSETS),
    queryFn: async (): Promise<Asset[]> => {
      try {
        const { data, error } = await supabase
          .from("assets")
          .select("*")
          .order("created_at", { ascending: false });
        if (error) {
          console.error("[useAssets] Supabase error:", error.message, error.code);
          return getDiskCache<Asset[]>(CACHE_KEY_ASSETS) ?? [];
        }
        if (data) setDiskCache(CACHE_KEY_ASSETS, data);
        return (data ?? []) as Asset[];
      } catch (e) {
        console.error("[useAssets] Unexpected error:", e);
        return getDiskCache<Asset[]>(CACHE_KEY_ASSETS) ?? [];
      }
    },
    networkMode: "offlineFirst",
    staleTime: 1000 * 60 * 5,
    gcTime: 1000 * 60 * 60 * 24 * 7,
  });
}

// ─── Invalidation helper ──────────────────────────────────────────────────────

export function useInvalidate() {
  const qc = useQueryClient();
  return () => {
    qc.invalidateQueries({ queryKey: ["profile"] });
    qc.invalidateQueries({ queryKey: ["goals"] });
    qc.invalidateQueries({ queryKey: ["transactions"] });
    qc.invalidateQueries({ queryKey: ["assets"] });
  };
}

// ─── Mutation hooks (unchanged — mutations should surface errors) ─────────────

export function useAddTransaction() {
  const { user } = useAuth();
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: async (input: {
      type: "income" | "expense";
      amount: number;
      category: string;
      description?: string;
      date: string;
      receipt_number?: string | null; // Passed securely to backend
    }) => {
      if (!user) throw new Error("Not signed in");
      const { error } = await supabase.from("transactions").insert({
        user_id: user.id,
        ...input, // receipt_number automatically injected into Supabase payload
      });
      if (error) throw error;
    },
    onSuccess: invalidate,
  });
}

export function useAddRecurring() {
  const { user } = useAuth();
  return useMutation({
    mutationFn: async (input: {
      type: "income" | "expense";
      amount: number;
      category: string;
      description?: string;
      day_of_month?: number;
    }) => {
      if (!user) throw new Error("Not signed in");
      const { error } = await supabase.from("recurring_transactions").insert({
        user_id: user.id,
        day_of_month: input.day_of_month ?? 1,
        ...input,
      });
      if (error) throw error;
    },
  });
}

export function useAddWaitlist() {
  const { user } = useAuth();
  return useMutation({
    mutationFn: async (input: {
      email: string;
      partner_name: string;
      interest_type: string;
    }) => {
      const { error } = await supabase.from("waitlist").insert({
        user_id: user?.id ?? null,
        ...input,
      });
      if (error) throw error;
    },
  });
}

export function useRecordTermsAcceptance() {
  const { user } = useAuth();
  return useMutation({
    mutationFn: async () => {
      if (!user) return;
      await supabase.from("terms_acceptance").insert({
        user_id: user.id,
        version: "2026-06",
      });
    },
  });
}

export function useAddGoal() {
  const { user } = useAuth();
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: async (input: {
      name: string;
      category: string;
      target_amount: number;
      target_date?: string | null;
      saved_amount?: number;
    }) => {
      if (!user) throw new Error("Not signed in");
      const { error } = await supabase.from("goals").insert({
        user_id: user.id,
        name: input.name,
        category: input.category,
        target_amount: input.target_amount,
        target_date: input.target_date ?? null,
        saved_amount: input.saved_amount ?? 0,
      });
      if (error) throw error;
    },
    onSuccess: invalidate,
  });
}

export function useAddAsset() {
  const { user } = useAuth();
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: async (input: {
      name: string;
      asset_type: string;
      current_value: number;
      purchase_value?: number | null;
      notes?: string | null;
    }) => {
      if (!user) throw new Error("Not signed in");
      const { error } = await supabase.from("assets").insert({
        user_id: user.id,
        ...input,
      });
      if (error) throw error;
    },
    onSuccess: invalidate,
  });
}

export function useAddFeedback() {
  const { user } = useAuth();
  return useMutation({
    mutationFn: async (input: {
      rating: number;
      categories: string[];
      message?: string;
    }) => {
      const { error } = await supabase.from("feedback").insert({
        user_id: user?.id ?? null,
        rating: input.rating,
        categories: input.categories,
        message: input.message ?? null,
      });
      if (error) throw error;
    },
  });
}

// ── Budget hooks ──────────────────────────────────────────────────────────────

export function useBudgets() {
  const { user } = useAuth();
  return useQuery({
    queryKey: ["budgets", user?.id],
    enabled: !!user,
    initialData: () => getDiskCache<{ id: string; category: string; monthly_limit: number }[]>(CACHE_KEY_BUDGETS),
    queryFn: async () => {
      try {
        const { data, error } = await supabase
          .from("budgets")
          .select("*")
          .order("category");
        if (error) {
          console.error("[useBudgets] Supabase error:", error.message, error.code);
          return getDiskCache<{ id: string; category: string; monthly_limit: number }[]>(CACHE_KEY_BUDGETS) ?? [];
        }
        if (data) setDiskCache(CACHE_KEY_BUDGETS, data);
        return data as { id: string; category: string; monthly_limit: number }[];
      } catch (e) {
        console.error("[useBudgets] Unexpected error:", e);
        return getDiskCache<{ id: string; category: string; monthly_limit: number }[]>(CACHE_KEY_BUDGETS) ?? [];
      }
    },
    networkMode: "offlineFirst",
    staleTime: 1000 * 60 * 5,
    gcTime: 1000 * 60 * 60 * 24 * 7,
  });
}

export function useUpsertBudget() {
  const { user } = useAuth();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({
      category,
      monthly_limit,
    }: {
      category: string;
      monthly_limit: number;
    }) => {
      if (!user) throw new Error("Not signed in");
      const { error } = await supabase
        .from("budgets")
        .upsert(
          { user_id: user.id, category, monthly_limit },
          { onConflict: "user_id,category" }
        );
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["budgets"] });
    },
  });
}

// ── Push notification / device token hooks ────────────────────────────────────

/**
 * Upserts an FCM/APNs token for the current user + device fingerprint.
 * Called by usePushNotifications on every registration event (including
 * token refreshes).  Uses onConflict: user_id,device_fingerprint so
 * re-installs update the existing row rather than creating duplicates.
 */
export function useUpsertDeviceToken() {
  const { user } = useAuth()
  return useMutation({
    mutationFn: async (input: {
      token:              string
      platform:           'android' | 'ios' | 'web'
      device_fingerprint: string
      app_version?:       string
    }) => {
      if (!user) throw new Error('Not signed in')
      const { error } = await supabase
        .from('device_tokens')
        .upsert(
          {
            user_id:            user.id,
            token:              input.token,
            platform:           input.platform,
            device_fingerprint: input.device_fingerprint,
            is_active:          true,
            app_version:        input.app_version ?? null,
          },
          { onConflict: 'user_id,device_fingerprint' }
        )
      if (error) throw error
    },
  })
}

/**
 * Marks a device token as inactive (e.g. on sign-out or when FCM reports
 * the token is stale).  Does not delete the row — preserves audit history.
 */
export function useDeactivateDeviceToken() {
  const { user } = useAuth()
  return useMutation({
    mutationFn: async (device_fingerprint: string) => {
      if (!user) throw new Error('Not signed in')
      const { error } = await supabase
        .from('device_tokens')
        .update({ is_active: false })
        .eq('user_id', user.id)
        .eq('device_fingerprint', device_fingerprint)
      if (error) throw error
    },
  })
}

export function useUpdateGoal() {
  const { user } = useAuth();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({
      id,
      saved_amount,
      status,
    }: {
      id: string;
      saved_amount?: number;
      status?: string;
    }) => {
      if (!user) throw new Error("Not signed in");
      const patch: Record<string, unknown> = {};
      if (saved_amount !== undefined) patch.saved_amount = saved_amount;
      if (status !== undefined) patch.status = status;
      const { error } = await supabase
        .from("goals")
        .update(patch)
        .eq("id", id)
        .eq("user_id", user.id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["goals"] }),
  });
}
