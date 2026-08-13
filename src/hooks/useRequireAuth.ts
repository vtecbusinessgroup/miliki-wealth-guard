import { useEffect, useRef } from "react";
import { useNavigate } from "@tanstack/react-router";
import { useAuth } from "./useAuth";

/**
 * useRequireAuth
 *
 * Fix: added isRedirecting guard so that a single redirect is fired
 * and — critically — nothing happens while loading is still true.
 * Without this, a slow Supabase session restore could trigger a
 * navigate({ to: "/auth" }) while the user IS authenticated, causing
 * the root ErrorComponent to fire on the next render.
 */
export function useRequireAuth() {
  const navigate = useNavigate();
  const { user, loading } = useAuth();
  const isRedirecting = useRef(false);

  useEffect(() => {
    // Do absolutely nothing until auth state is confirmed.
    if (loading) return;

    // User is signed in — clear any stale redirect flag.
    if (user) {
      isRedirecting.current = false;
      return;
    }

    // User is definitively signed out. Fire one redirect only.
    if (!isRedirecting.current) {
      isRedirecting.current = true;
      navigate({ to: "/auth" });
    }
  }, [user, loading, navigate]);

  return { user, loading };
}

