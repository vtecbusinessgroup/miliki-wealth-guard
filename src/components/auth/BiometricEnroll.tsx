import { useState, useEffect } from 'react';
import { ShieldCheck, ShieldOff } from 'lucide-react';
import { BiometricAuth } from '@aparajita/capacitor-biometric-auth';
import { Capacitor } from '@capacitor/core';
import { Preferences } from '@capacitor/preferences';
import { notify } from '../../lib/notify';

export function BiometricEnroll() {
  const [loading, setLoading] = useState(false);
  const [enrolled, setEnrolled] = useState(false);

  useEffect(() => {
    if (Capacitor.isNativePlatform()) {
      Preferences.get({ key: 'miliki_bio_enrolled' }).then(({ value }) => {
        setEnrolled(value === 'true');
      });
    }
  }, []);

  if (!Capacitor.isNativePlatform()) return null;

  async function handleEnroll() {
    setLoading(true);
    try {
      const check = await BiometricAuth.checkBiometry();
      if (!check.isAvailable) {
        notify.warning('No biometric hardware found. Set up a fingerprint first.');
        return;
      }

      await BiometricAuth.authenticate({
        reason: 'Enable biometric sign-in for your MILIKI account',
        title: 'MILIKI Biometric Enroll',
      });

      await Preferences.set({ key: 'miliki_bio_enrolled', value: 'true' });
      setEnrolled(true);
      notify.success('Biometric sign-in is now active on this device.');
    } catch (e: any) {
      if (e?.code !== 'userCancel' && e?.code !== 'systemCancel') notify.warning('Could not set up biometrics.');
    } finally {
      setLoading(false);
    }
  }

  async function handleDisable() {
    await Preferences.remove({ key: 'miliki_bio_enrolled' });
    setEnrolled(false);
    notify.success('Biometric sign-in has been disabled.');
  }

  return (
    <div style={{ background: '#111111', border: '1px solid rgba(212,175,55,0.15)', borderRadius: 16, padding: 20 }}>
      <div className="flex items-center" style={{ gap: 10, marginBottom: 8 }}>
        {enrolled ? <ShieldOff size={18} color="#E57373" /> : <ShieldCheck size={18} color="#D4AF37" />}
        <span style={{ fontFamily: 'Inter', fontSize: 13, fontWeight: 700, color: '#FFFFFF' }}>Biometric Sign-In</span>
      </div>
      <p style={{ fontFamily: 'Inter', fontSize: 12, color: '#A0A0A0', lineHeight: 1.6, marginBottom: 14 }}>
        {enrolled ? 'This device is enrolled for biometric sign-in. Tap below to disable it.' : 'Sign in instantly with your fingerprint or Face ID instead of typing your password.'}
      </p>
      <button onClick={enrolled ? handleDisable : handleEnroll} disabled={loading} style={{ width: '100%', height: 40, borderRadius: 10, border: `1px solid ${enrolled ? 'rgba(229,115,115,0.3)' : 'rgba(212,175,55,0.3)'}`, background: enrolled ? 'rgba(229,115,115,0.1)' : 'rgba(212,175,55,0.1)', color: enrolled ? '#E57373' : '#D4AF37', fontFamily: 'Inter', fontSize: 13, fontWeight: 700, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        {loading ? 'Processing...' : enrolled ? 'Disable Biometric Sign-In' : 'Enable Biometric Sign-In'}
      </button>
    </div>
  );
}