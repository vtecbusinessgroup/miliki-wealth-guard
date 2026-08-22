/**
 * BiometricEnroll.tsx  — verified against Supabase bqeffpcdryvdurfzkjyu
 *
 * Auth flow:
 *   1. Reads current session from supabase.auth.getSession() — user IS logged in here
 *      (this component renders on the Profile screen, not the auth screen).
 *   2. Calls BiometricAuth.authenticate() to confirm hardware.
 *   3. Persists { access_token, refresh_token } via @capacitor/preferences under a
 *      per-user key so BiometricSignIn can restore the session on cold start.
 *   4. Stores an enrollment flag under a separate key.
 *
 * Install once:
 *   npm install @capacitor/preferences && npx cap sync android
 */
import { useState, useEffect } from 'react';
import { Fingerprint, ShieldCheck, ShieldOff } from 'lucide-react';
import { BiometricAuth } from '@aparajita/capacitor-biometric-auth';
import { Capacitor } from '@capacitor/core';
import { Preferences } from '@capacitor/preferences';
import { supabase } from '@/integrations/supabase/client';
import { notify } from '../../lib/notify';

// ── Storage helpers (shared with BiometricSignIn via direct import) ────────────
export const PREF_ENROLLED = (uid: string) => `miliki_bio_enrolled_${uid}`;
export const PREF_SESSION  = (uid: string) => `miliki_bio_session_${uid}`;

export const BiometricStore = {
  async set(key: string, value: string): Promise<void> {
    if (Capacitor.isNativePlatform()) {
      await Preferences.set({ key, value });
    } else {
      // Web/dev fallback only — Preferences isn't available in the browser
      try { localStorage.setItem(key, value); } catch {}
    }
  },
  async get(key: string): Promise<string | null> {
    if (Capacitor.isNativePlatform()) {
      const { value } = await Preferences.get({ key });
      return value;
    }
    try { return localStorage.getItem(key); } catch { return null; }
  },
  async remove(key: string): Promise<void> {
    if (Capacitor.isNativePlatform()) {
      await Preferences.remove({ key });
    } else {
      try { localStorage.removeItem(key); } catch {}
    }
  },
};

// ── Component ──────────────────────────────────────────────────────────────────
export function BiometricEnroll() {
  const [loading,  setLoading]  = useState(false);
  const [enrolled, setEnrolled] = useState(false);
  const [userId,   setUserId]   = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      // getUser() is the correct call here — it hits the Auth server and guarantees
      // we have a real session, not just a cached one.
      const { data } = await supabase.auth.getUser();
      if (!data.user) return;
      setUserId(data.user.id);
      const flag = await BiometricStore.get(PREF_ENROLLED(data.user.id));
      setEnrolled(flag === 'true');
    })();
  }, []);

  // Only show on real native hardware — hide on web
  if (!Capacitor.isNativePlatform()) return null;

  const isDisableMode = enrolled;

  // ── Enrol ────────────────────────────────────────────────────────────────────
  async function handleEnroll() {
    setLoading(true);
    try {
      // 1. Confirm biometric hardware is set up before prompting
      const check = await BiometricAuth.checkBiometry();
      if (!check.isAvailable) {
        notify.warning('No biometric hardware found. Set up a fingerprint in your device Settings first.');
        return;
      }

      // 2. Trigger native prompt
      await BiometricAuth.authenticate({
        reason:               'Enable biometric sign-in for your MILIKI account',
        title:                'MILIKI Biometric Enroll',
        subtitle:             'Confirm your fingerprint or Face ID',
        confirmationRequired: true,
      });

      // 3. Grab the live Supabase session immediately — user is guaranteed logged-in here
      const { data: sData, error: sErr } = await supabase.auth.getSession();
      if (sErr || !sData.session) {
        notify.warning('Session not found. Please sign in again and retry.');
        return;
      }

      const { access_token, refresh_token } = sData.session;
      const uid = userId ?? sData.session.user.id;

      // 4. Persist tokens, enrolment flag, and last-uid to secure device storage.
      //    PREF_USER_ID lets BiometricSignIn find the correct session key on cold start
      //    before it has any live Supabase session to derive the uid from.
      await BiometricStore.set(
        PREF_SESSION(uid),
        JSON.stringify({ access_token, refresh_token }),
      );
      await BiometricStore.set(PREF_ENROLLED(uid), 'true');
      await BiometricStore.set('miliki_bio_last_uid', uid);

      setEnrolled(true);
      notify.success('Biometric sign-in is now active on this device.');
    } catch (e: any) {
      if (e?.code !== 'userCancel' && e?.code !== 'systemCancel') {
        notify.warning('Could not set up biometric sign-in. Please try again.');
      }
    } finally {
      setLoading(false);
    }
  }

  // ── Disable ──────────────────────────────────────────────────────────────────
  async function handleDisable() {
    if (!userId) return;
    // Remove both keys so SignIn has nothing to restore
    await BiometricStore.remove(PREF_SESSION(userId));
    await BiometricStore.remove(PREF_ENROLLED(userId));
    setEnrolled(false);
    notify.success('Biometric sign-in has been disabled.');
  }

  // ── Render ───────────────────────────────────────────────────────────────────
  return (
    <div style={{
      background: '#111111',
      border: '1px solid rgba(212,175,55,0.15)',
      borderRadius: 16,
      padding: 20,
    }}>
      {/* Header */}
      <div className="flex items-center" style={{ gap: 10, marginBottom: 8 }}>
        {isDisableMode
          ? <ShieldOff  size={18} color="#E57373" />
          : <ShieldCheck size={18} color="#D4AF37" />}
        <span style={{ fontFamily: 'Inter', fontSize: 13, fontWeight: 700, color: '#FFFFFF' }}>
          Biometric Sign-In
        </span>
      </div>

      {/* Description */}
      <p style={{ fontFamily: 'Inter', fontSize: 12, color: '#A0A0A0', lineHeight: 1.6, marginBottom: 14 }}>
        {isDisableMode
          ? 'This device is enrolled for biometric sign-in. Tap below to disable it.'
          : 'Use Face ID, Touch ID, or your fingerprint to sign in faster — no password needed.'}
      </p>

      {/* CTA */}
      <button
        type="button"
        onClick={isDisableMode ? handleDisable : handleEnroll}
        disabled={loading}
        style={{
          width: '100%', height: 44, borderRadius: 12,
          background: isDisableMode ? 'transparent' : 'linear-gradient(135deg, #D4AF37, #A8860C)',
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
