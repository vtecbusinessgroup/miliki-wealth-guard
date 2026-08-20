import { useState, useEffect } from 'react';
import { Fingerprint, ShieldCheck, ShieldOff } from 'lucide-react';
import { BiometricAuth } from '@aparajita/capacitor-biometric-auth';
import { Capacitor } from '@capacitor/core';
import { supabase } from '@/integrations/supabase/client';
import { notify } from '../../lib/notify';

const ENROLLED_KEY = (userId: string) => `miliki_biometric_enrolled_${userId}`;

function getLocalEnrolled(userId: string): boolean {
  try { return localStorage.getItem(ENROLLED_KEY(userId)) === 'true'; } catch { return false; }
}

function setLocalEnrolled(userId: string, value: boolean): void {
  try {
    if (value) localStorage.setItem(ENROLLED_KEY(userId), 'true');
    else localStorage.removeItem(ENROLLED_KEY(userId));
  } catch { }
}

export function BiometricEnroll() {
  const [loading, setLoading] = useState(false);
  const [enrolled, setEnrolled] = useState(false);
  const [userId, setUserId] = useState<string | null>(null);

  useEffect(() => {
    async function init() {
      const { data } = await supabase.auth.getUser();
      if (data.user) {
        setUserId(data.user.id);
        setEnrolled(getLocalEnrolled(data.user.id));
      }
    }
    init();
  }, []);

  // Only hide if we are strictly in a web browser
  if (!Capacitor.isNativePlatform()) return null;

  const isDisableMode = enrolled;

  async function handleEnroll() {
    setLoading(true);
    try {
      // Check if phone actually has fingerprint setup before prompting
      const check = await BiometricAuth.checkBiometry();
      if (!check.isAvailable) {
        notify.warning("Biometrics not available. Please set up a fingerprint in your phone settings first.");
        setLoading(false);
        return;
      }

      await BiometricAuth.authenticate({
        reason: 'Enable biometric sign-in for your MILIKI account',
        title: 'MILIKI Biometric Enroll',
        subtitle: 'Confirm your fingerprint or Face ID',
        confirmationRequired: true,
      });

      if (userId) setLocalEnrolled(userId, true);
      setEnrolled(true);
      notify.success('Biometric sign-in is now set up on this device.');
    } catch (e: any) {
      if (e?.code !== 'userCancel' && e?.code !== 'systemCancel') {
        notify.warning('Could not set up biometric sign-in on this device.');
      }
    } finally {
      setLoading(false);
    }
  }

  async function handleDisable() {
    if (userId) setLocalEnrolled(userId, false);
    setEnrolled(false);
    notify.success('Biometric sign-in has been disabled.');
  }

  return (
    <div style={{ background: '#111111', border: '1px solid rgba(212,175,55,0.15)', borderRadius: 16, padding: 20 }}>
      <div className="flex items-center" style={{ gap: 10, marginBottom: 8 }}>
        {isDisableMode ? <ShieldOff size={18} color="#E57373" /> : <ShieldCheck size={18} color="#D4AF37" />}
        <span style={{ fontFamily: 'Inter', fontSize: 13, fontWeight: 700, color: '#FFFFFF' }}>Biometric Sign-In</span>
      </div>
      <p style={{ fontFamily: 'Inter', fontSize: 12, color: '#A0A0A0', lineHeight: 1.6, marginBottom: 14 }}>
        {isDisableMode
          ? 'This device is enrolled for biometric sign-in. Tap below to disable it.'
          : 'Use Face ID, Touch ID, or your fingerprint to sign in faster next time, without typing your password.'}
      </p>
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
          display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, cursor: 'pointer',
        }}
      >
        <Fingerprint size={16} color={isDisableMode ? '#E57373' : '#0A0A0A'} />
        {isDisableMode ? 'Disable Biometric Sign-In' : 'Enable Biometric Sign-In'}
      </button>
    </div>
  );
}
