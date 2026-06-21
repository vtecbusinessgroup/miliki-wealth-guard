// File location in your repo: src/components/auth/BiometricEnroll.tsx
//
// A "Security" settings card letting a signed-in user register a passkey (Face ID,
// Touch ID, fingerprint, Windows Hello) for faster future sign-ins. Drop this into your
// Profile screen, ideally near other account/security settings.
//
// Usage:
//   <BiometricEnroll />
//
// Requires the same two things as BiometricSignIn.tsx: Passkeys enabled in the Supabase
// dashboard, and `experimental: { passkey: true }` in src/integrations/supabase/client.ts.

import { useState } from 'react'
import { Fingerprint, ShieldCheck } from 'lucide-react'
import { supabase } from '@/integrations/supabase/client'
import { notify } from '../../lib/notify' // adjust path if your notify util lives elsewhere

export function BiometricEnroll() {
  const [loading, setLoading] = useState(false)
  const [enrolled, setEnrolled] = useState(false)

  async function handleEnroll() {
    setLoading(true)
    try {
      const { error } = await (supabase.auth as any).registerPasskey()
      if (error) throw error
      setEnrolled(true)
      notify.success('Biometric sign-in is now set up on this device.')
    } catch (e: any) {
      if (e?.name === 'NotAllowedError') {
        setLoading(false)
        return
      }
      notify.warning(e?.message ?? 'Could not set up biometric sign-in on this device.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div
      style={{
        background: '#111111',
        border: '1px solid rgba(212,175,55,0.15)',
        borderRadius: 16,
        padding: 20,
      }}
    >
      <div className="flex items-center" style={{ gap: 10, marginBottom: 8 }}>
        <ShieldCheck size={18} color="#D4AF37" strokeWidth={1.75} />
        <span style={{ fontFamily: 'Inter', fontSize: 13, fontWeight: 700, color: '#FFFFFF' }}>
          Biometric Sign-In
        </span>
      </div>
      <p style={{ fontFamily: 'Inter', fontSize: 12, color: '#A0A0A0', lineHeight: 1.6, marginBottom: 14 }}>
        {enrolled
          ? 'This device is set up for biometric sign-in. You can also enroll additional devices the same way.'
          : 'Use Face ID, Touch ID, or your fingerprint to sign in faster next time, without typing your password.'}
      </p>
      <button
        type="button"
        onClick={handleEnroll}
        disabled={loading}
        style={{
          width: '100%',
          height: 44,
          borderRadius: 12,
          background: enrolled ? 'transparent' : 'linear-gradient(135deg, #D4AF37, #A8860C)',
          border: enrolled ? '1px solid rgba(212,175,55,0.4)' : 'none',
          color: enrolled ? '#D4AF37' : '#0A0A0A',
          fontFamily: 'Inter',
          fontWeight: 700,
          fontSize: 13,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 8,
          cursor: loading ? 'not-allowed' : 'pointer',
          opacity: loading ? 0.6 : 1,
        }}
      >
        <Fingerprint size={16} strokeWidth={1.75} />
        {loading ? 'Setting up...' : enrolled ? 'Add Another Device' : 'Enable Biometric Sign-In'}
      </button>
    </div>
  )
}
