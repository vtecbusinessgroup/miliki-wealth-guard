import { useState } from 'react';
import { Fingerprint } from 'lucide-react';
import { BiometricAuth } from '@aparajita/capacitor-biometric-auth';
import { Capacitor } from '@capacitor/core';
import { Preferences } from '@capacitor/preferences';
import { supabase } from '@/integrations/supabase/client';
import { notify } from '../../lib/notify';

export function BiometricSignIn({ onDone, isDay = false }: { onDone: () => void, isDay?: boolean }) {
  const [loading, setLoading] = useState(false);

  if (!Capacitor.isNativePlatform()) return null;

  async function handleBiometricSignIn() {
    setLoading(true);
    try {
      const enrolled = await Preferences.get({ key: 'miliki_bio_enrolled' });
      if (enrolled.value !== 'true') {
        notify.info('Please sign in with password first to link biometrics.');
        setLoading(false);
        return;
      }

      await BiometricAuth.authenticate({
        reason: 'Authenticate to access your MILIKI vault',
        title: 'MILIKI Biometric Sign-In',
      });

      const emailObj = await Preferences.get({ key: 'miliki_bio_email' });
      const passObj = await Preferences.get({ key: 'miliki_bio_password' });

      if (!emailObj.value || !passObj.value) {
        notify.warning('Credentials lost. Please sign in manually to re-link.');
        setLoading(false);
        return;
      }

      const { error } = await supabase.auth.signInWithPassword({
        email: emailObj.value,
        password: passObj.value,
      });

      if (error) throw error;
      notify.success('Welcome back!');
      onDone();

    } catch (e: any) {
      if (e?.code !== 'userCancel' && e?.code !== 'systemCancel') {
        notify.warning('Biometric authentication failed.');
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <button
      onClick={handleBiometricSignIn}
      disabled={loading}
      style={{
        width: '100%', background: isDay ? 'rgba(139,105,20,0.06)' : 'rgba(212,175,55,0.05)',
        border: `1px solid ${isDay ? 'rgba(139,105,20,0.3)' : 'rgba(212,175,55,0.35)'}`,
        color: isDay ? '#8B6914' : '#D4AF37', fontFamily: 'Inter, sans-serif', fontWeight: 600,
        fontSize: 14, borderRadius: 14, padding: '12px 0', cursor: 'pointer',
        display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
      }}
    >
      <Fingerprint size={18} />
      {loading ? 'Authenticating...' : 'Sign in with Face ID / Fingerprint'}
    </button>
  );
}