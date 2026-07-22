import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "./useAuth";

// 👇 CRITICAL SAFETY CHECK: Ensures the client actually loaded in the browser
if (!supabase || typeof supabase.from !== 'function') {
  console.error("CRITICAL ERROR: Supabase client is missing! Check Vite SSR noExternal settings.");
  // Throwing this prevents the app from silently hanging and helps catch the issue early.
  throw new Error("Supabase client failed to initialize. Please refresh or contact support.");
}
// 👆 END SAFETY CHECK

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
};

export function useProfile() {
  const { user } = useAuth();
  return useQuery({
    queryKey: ["profile", user?.id],
    enabled: !!user,
    queryFn: async (): Promise<Profile | null> => {
      const { data, error } = await supabase
        .from("profiles")
        .select("*")
        .eq("id", user!.id)
        .maybeSingle();
      if (error) throw error;
      return data as Profile | null;
    },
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

export function useGoals() {
  const { user } = useAuth();
  return useQuery({
    queryKey: ["goals", user?.id],
    enabled: !!user,
    queryFn: async (): Promise<Goal[]> => {
      const { data, error } = await supabase
        .from("goals")
        .select("*")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return (data ?? []) as Goal[];
    },
  });
}

export function useTransactions(limit?: number) {
  const { user } = useAuth();
  return useQuery({
    queryKey: ["transactions", user?.id, limit ?? "all"],
    enabled: !!user,
    queryFn: async (): Promise<Transaction[]> => {
      let q = supabase
        .from("transactions")
        .select("*")
        .order("date", { ascending: false })
        .order("created_at", { ascending: false });
      if (limit) q = q.limit(limit);
      const { data, error } = await q;
      if (error) throw error;
      return (data ?? []) as Transaction[];
    },
  });
}

export function useAssets() {
  const { user } = useAuth();
  return useQuery({
    queryKey: ["assets", user?.id],
    enabled: !!user,
    queryFn: async (): Promise<Asset[]> => {
      const { data, error } = await supabase
        .from("assets")
        .select("*")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return (data ?? []) as Asset[];
    },
  });
}

export function useInvalidate() {
  const qc = useQueryClient();
  return () => {
    qc.invalidateQueries({ queryKey: ["profile"] });
    qc.invalidateQueries({ queryKey: ["goals"] });
    qc.invalidateQueries({ queryKey: ["transactions"] });
    qc.invalidateQueries({ queryKey: ["assets"] });
  };
}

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
    }) => {
      if (!user) throw new Error("Not signed in");
      const { error } = await supabase.from("transactions").insert({
        user_id: user.id,
        ...input,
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

// ── Budget hooks ──────────────────────────────────────────────
export function useBudgets() {
  const { user } = useAuth();
  return useQuery({
    queryKey: ["budgets", user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("budgets")
        .select("*")
        .order("category");
      if (error) throw error;
      return data as { id: string; category: string; monthly_limit: number }[];
    },
  });
}

export function useUpsertBudget() {
  const { user } = useAuth();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ category, monthly_limit }: { category: string; monthly_limit: number }) => {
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
      const patch: Record<string, any> = {};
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