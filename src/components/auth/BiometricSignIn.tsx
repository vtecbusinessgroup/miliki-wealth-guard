/**
 * BiometricSignIn.tsx  — verified against Supabase bqeffpcdryvdurfzkjyu
 *
 * Auth loop (cold-start scenario — user is NOT signed in):
 *   1. Try to read the stored { access_token, refresh_token } from @capacitor/preferences.
 *      - Key is derived from the user_id saved at enrolment time.
 *      - We store the uid separately as PREF_USER_ID so we can look up the session key
 *        before we have a live Supabase session.
 *   2. If nothing is stored → tell user to sign in with password first.
 *   3. Trigger BiometricAuth.authenticate() — native hardware prompt.
 *   4. On success, call supabase.auth.setSession() to restore the Supabase session.
 *   5. If setSession() fails (tokens expired/rotated) → prompt password re-link.
 *   6. Call onDone() → router navigates to /home.
 *
 * Warm-start scenario (session is still live in memory):
 *   - We detect the live session in step 1, skip setSession(), and just call onDone()
 *     after the hardware check passes. No unnecessary token refresh.
 */
import { useState } from 'react';
import { Fingerprint } from 'lucide-react';
import { BiometricAuth } from '@aparajita/capacitor-biometric-auth';
import { Capacitor } from '@capacitor/core';
import { supabase } from '@/integrations/supabase/client';
import { notify } from '@/lib/notify';  // Changed to absolute alias
import { BiometricStore, PREF_SESSION, PREF_ENROLLED } from "@/components/auth/BiometricEnroll";  // Changed to absolute alias

// Extra key: we persist the uid at enrolment so we can look up PREF_SESSION on cold start
const PREF_USER_ID = 'miliki_bio_last_uid';

interface BiometricSignInProps {
  onDone: () => void;
  /** Pass true when rendering against the light/day auth card background */
  isDay?: boolean;
}

export function BiometricSignIn({ onDone, isDay = false }: BiometricSignInProps) {
  const [loading, setLoading] = useState(false);

  // No-op in browser — biometrics are native-only
  if (!Capacitor.isNativePlatform()) return null;

  const goldBorder = isDay ? 'rgba(166,124,0,0.5)'  : 'rgba(212,175,55,0.4)';
  const goldText   = isDay ? '#7A5C00'               : '#D4AF37';

  async function handleBiometricSignIn() {
    setLoading(true);
    try {
      // ── Step 1: Resolve stored session ─────────────────────────────────────
      // Check if there's already a live Supabase session (warm start / app resume)
      const { data: liveSesh } = await supabase.auth.getSession();
      let storedRaw: string | null = null;
      let uid: string | null = null;

      if (liveSesh?.session?.user?.id) {
        // Warm start: session is live
        uid = liveSesh.session.user.id;
        storedRaw = await BiometricStore.get(PREF_SESSION(uid));
      } else {
        // Cold start: recover uid from the stored last-user key
        uid = await BiometricStore.get(PREF_USER_ID);
        if (uid) {
          storedRaw = await BiometricStore.get(PREF_SESSION(uid));
        }
      }

      // ── Step 2: Guard — no enrolment data found ─────────────────────────────
      if (!storedRaw && !liveSesh?.session) {
        notify.info('Please sign in with your email and password first to link your biometrics.');
        setLoading(false);
        return;
      }

      // Also check the enrolment flag for a clean UX message
      if (uid) {
        const enrolled = await BiometricStore.get(PREF_ENROLLED(uid));
        if (enrolled !== 'true' && !liveSesh?.session) {
          notify.info('Please sign in with your email and password first to link your biometrics.');
          setLoading(false);
          return;
        }
      }

      // ── Step 3: Native hardware prompt ─────────────────────────────────────
      await BiometricAuth.authenticate({
        reason:               'Authenticate to access your MILIKI secure financial vault',
        title:                'MILIKI Biometric Sign-In',
        subtitle:             'Use your fingerprint or Face ID',
        confirmationRequired: true,
      });

      // ── Step 4: Hardware verified ───────────────────────────────────────────
      if (liveSesh?.session) {
        // Session already alive — hardware check was the only gate needed
        notify.success('Welcome back!');
        onDone();
        return;
      }

      // Cold start: restore session from stored tokens
      let parsed: { access_token: string; refresh_token: string } | null = null;
      try {
        parsed = JSON.parse(storedRaw!);
      } catch {
        notify.warning('Stored credentials are corrupted. Please sign in with your password to re-link biometrics.');
        setLoading(false);
        return;
      }

      const { error: sessErr } = await supabase.auth.setSession({
        access_token:  parsed.access_token,
        refresh_token: parsed.refresh_token,
      });

      if (sessErr) {
        // Tokens have fully expired and can no longer be refreshed
        // Clean up stale storage so next enrol starts fresh
        if (uid) {
          await BiometricStore.remove(PREF_SESSION(uid));
          await BiometricStore.remove(PREF_ENROLLED(uid));
        }
        notify.warning('Your session expired. Please sign in with your password to re-activate biometrics.');
        setLoading(false);
        return;
      }

      // ── Step 5: Session restored — navigate ─────────────────────────────────
      notify.success('Welcome back!');
      onDone();
    } catch (e: any) {
      // Silently ignore intentional cancellations; surface all other errors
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

// Export the PREF_USER_ID key so BiometricEnroll can persist it at enrolment time
export { PREF_USER_ID };