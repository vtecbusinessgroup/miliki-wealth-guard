import { useState } from 'react';
import { Fingerprint } from 'lucide-react';
import { BiometricAuth } from '@aparajita/capacitor-biometric-auth';
import { Capacitor } from '@capacitor/core';
import { supabase } from '@/integrations/supabase/client';
import { notify } from '../../lib/notify';

interface BiometricSignInProps {
  onDone: () => void;
  isDay?: boolean;
}

export function BiometricSignIn({ onDone, isDay = false }: BiometricSignInProps) {
  const [loading, setLoading] = useState(false);

  // Only hide on web browsers
  if (!Capacitor.isNativePlatform()) return null;

  const goldBorder = isDay ? 'rgba(166,124,0,0.5)' : 'rgba(212,175,55,0.4)';
  const goldText   = isDay ? '#7A5C00' : '#D4AF37';

  async function handleBiometricSignIn() {
    setLoading(true);
    try {
      // 1. Check if user is logged out
      const { data } = await supabase.auth.getSession();
      if (!data.session) {
        notify.info("Please sign in with your email and password first to link your biometrics.");
        setLoading(false);
        return;
      }

      // 2. Trigger Biometric Prompt
      await BiometricAuth.authenticate({
        reason: 'Authenticate to access your MILIKI secure financial vault',
        title: 'MILIKI Biometric Sign-In',
        subtitle: 'Use your fingerprint or Face ID',
        confirmationRequired: true,
      });

      notify.success('Welcome back!');
      onDone();
    } catch (e: any) {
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
        width: '100%', height: 48, borderRadius: 12, background: 'transparent',
        border: `1px solid ${goldBorder}`, color: goldText,
        fontFamily: 'Inter', fontWeight: 600, fontSize: 13, marginTop: 10,
        display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, cursor: 'pointer'
      }}
    >
      <Fingerprint size={18} strokeWidth={1.75} />
      {loading ? 'Verifying...' : 'Sign in with Face ID / Fingerprint'}
    </button>
  );
}
