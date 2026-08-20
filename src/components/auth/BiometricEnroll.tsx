/**
 * BiometricEnroll.tsx
 *
 * Shown on the Profile screen. When the user enrolls, we capture their current
 * Supabase session tokens and persist them to secure device storage via
 * @capacitor/preferences so BiometricSignIn can restore the session later.
 *
 * Install dep (once):
 *   npm install @capacitor/preferences
 *   npx cap sync
 */
import { useState, useEffect } from 'react';
import { Fingerprint, ShieldCheck, ShieldOff } from 'lucide-react';
import { BiometricAuth } from '@aparajita/capacitor-biometric-auth';
import { Capacitor } from '@capacitor/core';
import { Preferences } from '@capacitor/preferences';
import { supabase } from '@/integrations/supabase/client';
import { notify } from '../../lib/notify';

// ── Storage key helpers ───────────────────────────────────────────────────────
// We store two values per user so BiometricSignIn can call setSession() later.
const PREF_ENROLLED  = (uid: string) => `miliki_bio_enrolled_${uid}`;
const PREF_SESSION   = (uid: string) => `miliki_bio_session_${uid}`;

/** Lightweight wrapper — falls back to localStorage on web (dev only). */
const store = {
  async set(key: string, value: string) {
    if (Capacitor.isNativePlatform()) {
      await Preferences.set({ key, value });
    } else {
      localStorage.setItem(key, value);
    }
  },
  async get(key: string): Promise<string | null> {
    if (Capacitor.isNativePlatform()) {
      const { value } = await Preferences.get({ key });
      return value;
    }
    return localStorage.getItem(key);
  },
  async remove(key: string) {
    if (Capacitor.isNativePlatform()) {
      await Preferences.remove({ key });
    } else {
      localStorage.removeItem(key);
    }
  },
};

export { store as BiometricStore }; // exported so BiometricSignIn can import it

// ── Component ─────────────────────────────────────────────────────────────────
export function BiometricEnroll() {
  const [loading,  setLoading]  = useState(false);
  const [enrolled, setEnrolled] = useState(false);
  const [userId,   setUserId]   = useState<string | null>(null);

  // Initialise: resolve current user and read persisted enrolment flag
  useEffect(() => {
    async function init() {
      const { data } = await supabase.auth.getUser();
      if (!data.user) return;
      setUserId(data.user.id);
      const flag = await store.get(PREF_ENROLLED(data.user.id));
      setEnrolled(flag === 'true');
    }
    init();
  }, []);

  // Hide completely in a web browser — biometric hardware is native-only
  if (!Capacitor.isNativePlatform()) return null;

  const isDisableMode = enrolled;

  // ── Enrol ─────────────────────────────────────────────────────────────────
  async function handleEnroll() {
    setLoading(true);
    try {
      // 1. Verify hardware is available before prompting
      const check = await BiometricAuth.checkBiometry();
      if (!check.isAvailable) {
        notify.warning('Biometrics not set up. Please add a fingerprint in your device Settings first.');
        return;
      }

      // 2. Trigger the native biometric prompt
      await BiometricAuth.authenticate({
        reason: 'Enable biometric sign-in for your MILIKI account',
        title: 'MILIKI Biometric Enroll',
        subtitle: 'Confirm your fingerprint or Face ID',
        confirmationRequired: true,
      });

      // 3. Capture the live Supabase session IMMEDIATELY after hardware success
      //    (the user is definitely authenticated at this point)
      const { data: sessionData, error } = await supabase.auth.getSession();
      if (error || !sessionData.session) {
        notify.warning('Could not read your session. Please sign in again and retry.');
        return;
      }

      const { access_token, refresh_token } = sessionData.session;

      // 4. Persist tokens + enrolment flag to device secure storage
      const uid = userId ?? sessionData.session.user.id;
      await store.set(PREF_SESSION(uid), JSON.stringify({ access_token, refresh_token }));
      await store.set(PREF_ENROLLED(uid),  'true');

      setEnrolled(true);
      notify.success('Biometric sign-in is now active on this device.');
    } catch (e: any) {
      // Ignore user-cancelled or system-cancelled prompts silently
      if (e?.code !== 'userCancel' && e?.code !== 'systemCancel') {
        notify.warning('Could not set up biometric sign-in. Try again.');
      }
    } finally {
      setLoading(false);
    }
  }

  // ── Disable ───────────────────────────────────────────────────────────────
  async function handleDisable() {
    if (!userId) return;
    await store.remove(PREF_SESSION(userId));
    await store.remove(PREF_ENROLLED(userId));
    setEnrolled(false);
    notify.success('Biometric sign-in has been disabled.');
  }

  // ── Render ────────────────────────────────────────────────────────────────
  return (
    <div
      style={{
        background: '#111111',
        border: '1px solid rgba(212,175,55,0.15)',
        borderRadius: 16,
        padding: 20,
      }}
    >
      {/* Header row */}
      <div className="flex items-center" style={{ gap: 10, marginBottom: 8 }}>
        {isDisableMode
          ? <ShieldOff  size={18} color="#E57373" />
          : <ShieldCheck size={18} color="#D4AF37" />}
        <span
          style={{ fontFamily: 'Inter', fontSize: 13, fontWeight: 700, color: '#FFFFFF' }}
        >
          Biometric Sign-In
        </span>
      </div>

      {/* Description */}
      <p
        style={{
          fontFamily: 'Inter', fontSize: 12, color: '#A0A0A0',
          lineHeight: 1.6, marginBottom: 14,
        }}
      >
        {isDisableMode
          ? 'This device is enrolled for biometric sign-in. Tap below to disable it.'
          : 'Use Face ID, Touch ID, or your fingerprint to sign in faster — no password needed.'}
      </p>

      {/* Action button */}
      <button
        type="button"
        onClick={isDisableMode ? handleDisable : handleEnroll}
        disabled={loading}
        style={{
          width: '100%', height: 44, borderRadius: 12,
          background: isDisableMode
            ? 'transparent'
            : 'linear-gradient(135deg, #D4AF37, #A8860C)',
          border: isDisableMode ? '1px solid rgba(229,115,115,0.6)' : 'none',
          color: isDisableMode ? '#E57373' : '#0A0A0A',
          fontFamily: 'Inter', fontWeight: 700, fontSize: 13,
          display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
          cursor: loading ? 'not-allowed' : 'pointer',
          opacity: loading ? 0.6 : 1,
          transition: 'opacity 0.2s ease',
        }}
      >
        <Fingerprint size={16} color={isDisableMode ? '#E57373' : '#0A0A0A'} />
        {loading
          ? 'Setting up…'
          : isDisableMode
            ? 'Disable Biometric Sign-In'
            : 'Enable Biometric Sign-In'}
      </button>
    </div>
  );
}

// Export storage key helpers so BiometricSignIn can derive the same keys
export { PREF_ENROLLED, PREF_SESSION };
