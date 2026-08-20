/**
 * BiometricSignIn.tsx
 *
 * Rendered inside the Sign-In card on native devices.
 *
 * Auth loop:
 *  1. Check that stored session tokens exist (user enrolled on this device).
 *  2. Trigger the native BiometricAuth prompt.
 *  3. On hardware success, restore the Supabase session via setSession().
 *  4. Call onDone() so the router navigates to /home.
 *
 * Requires:
 *   npm install @capacitor/preferences
 *   npx cap sync
 */
import { useState } from 'react';
import { Fingerprint } from 'lucide-react';
import { BiometricAuth } from '@aparajita/capacitor-biometric-auth';
import { Capacitor } from '@capacitor/core';
import { supabase } from '@/integrations/supabase/client';
import { notify } from '../../lib/notify';
import { BiometricStore, PREF_SESSION } from './BiometricEnroll';

interface BiometricSignInProps {
  onDone: () => void;
  /** Pass true when the auth card is rendered against the warm day-mode background */
  isDay?: boolean;
}

export function BiometricSignIn({ onDone, isDay = false }: BiometricSignInProps) {
  const [loading, setLoading] = useState(false);

  // Only render on real native devices — no-op on web
  if (!Capacitor.isNativePlatform()) return null;

  const goldBorder = isDay ? 'rgba(166,124,0,0.5)'  : 'rgba(212,175,55,0.4)';
  const goldText   = isDay ? '#7A5C00'               : '#D4AF37';

  async function handleBiometricSignIn() {
    setLoading(true);
    try {
      // ── Step 1: Look up stored tokens ─────────────────────────────────────
      // We cannot know the userId before authentication, so we scan the stored
      // current Supabase session (if any) OR fall back to a device-wide key
      // approach: try to get the active (possibly expired) session to derive uid.
      let storedRaw: string | null = null;

      // Try the active session user first (covers "app restarted but token cached")
      const { data: liveSesh } = await supabase.auth.getSession();
      if (liveSesh?.session?.user?.id) {
        storedRaw = await BiometricStore.get(PREF_SESSION(liveSesh.session.user.id));
      }

      // If there is already a valid live session, skip biometric and navigate
      if (liveSesh?.session && storedRaw) {
        // Session already alive — just verify with hardware and proceed
      } else if (!storedRaw) {
        // No stored credentials at all → user needs to do a password sign-in first
        notify.info('Please sign in with your email and password first to link your biometrics.');
        setLoading(false);
        return;
      }

      // ── Step 2: Trigger the native biometric prompt ───────────────────────
      await BiometricAuth.authenticate({
        reason:   'Authenticate to access your MILIKI secure financial vault',
        title:    'MILIKI Biometric Sign-In',
        subtitle: 'Use your fingerprint or Face ID',
        confirmationRequired: true,
      });

      // ── Step 3: Hardware verified — restore Supabase session ─────────────
      if (liveSesh?.session) {
        // Session is already valid; hardware check is the only gate needed
        notify.success('Welcome back!');
        onDone();
        return;
      }

      // Session is absent (app cold start, token expired) — restore from storage
      let parsed: { access_token: string; refresh_token: string } | null = null;
      try {
        parsed = JSON.parse(storedRaw!);
      } catch {
        notify.warning('Stored biometric credentials are corrupted. Please sign in with your password.');
        setLoading(false);
        return;
      }

      const { error } = await supabase.auth.setSession({
        access_token:  parsed.access_token,
        refresh_token: parsed.refresh_token,
      });

      if (error) {
        // Tokens have expired completely — guide user back to password sign-in
        notify.warning('Your session has expired. Please sign in with your password to re-link biometrics.');
        setLoading(false);
        return;
      }

      // ── Step 4: Session restored — navigate ───────────────────────────────
      notify.success('Welcome back!');
      onDone();
    } catch (e: any) {
      // Silently swallow user/system cancellations; surface any other failure
      if (e?.code !== 'userCancel' && e?.code !== 'systemCancel') {
        notify.warning('Biometric sign-in failed. Use your password instead.');
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <button
      type="button"
      onClick={handleBiometricSignIn}
      disabled={loading}
      style={{
        width: '100%',
        height: 48,
        borderRadius: 12,
        background: 'transparent',
        border: `1px solid ${goldBorder}`,
        color: goldText,
        fontFamily: 'Inter',
        fontWeight: 600,
        fontSize: 13,
        marginTop: 10,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 8,
        cursor: loading ? 'not-allowed' : 'pointer',
        opacity: loading ? 0.6 : 1,
        transition: 'opacity 0.2s ease',
      }}
    >
      <Fingerprint size={18} strokeWidth={1.75} />
      {loading ? 'Verifying…' : 'Sign in with Face ID / Fingerprint'}
    </button>
  );
}
