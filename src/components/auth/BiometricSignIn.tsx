// File location in your repo: src/components/auth/BiometricSignIn.tsx
//
// A "Sign in with biometrics" button using Supabase's native WebAuthn passkey support.
// Drop this into your existing SignInForm component (in your auth route file), right
// below the regular "Sign In" button, as a faster alternative for returning users who've
// already enrolled a passkey via BiometricEnroll (see that file for enrollment).
//
// Usage inside SignInForm:
//   <BiometricSignIn onDone={onDone} />
//
// Requires: Passkeys enabled in Supabase dashboard (Authentication → Passkeys), and
// `experimental: { passkey: true }` added to the auth options in
// src/integrations/supabase/client.ts.

import { useState } from 'react'
import { Fingerprint } from 'lucide-react'
import { supabase } from '@/integrations/supabase/client'
import { notify } from '../../lib/notify' // adjust path if your notify util lives elsewhere

export function BiometricSignIn({ onDone }: { onDone: () => void }) {
  const [loading, setLoading] = useState(false)
  const [supported, setSupported] = useState(
    typeof window !== 'undefined' && !!window.PublicKeyCredential,
  )

  if (!supported) return null

  async function handleBiometricSignIn() {
    setLoading(true)
    try {
      const { error } = await (supabase.auth as any).signInWithPasskey()
      if (error) throw error
      notify.success('Welcome back!')
      onDone()
    } catch (e: any) {
      // User cancelling the OS biometric prompt is not a real error — stay quiet.
      if (e?.name === 'NotAllowedError') {
        setLoading(false)
        return
      }
      notify.warning(e?.message ?? 'Biometric sign-in failed. Use your password instead.')
      setSupported(false)
    } finally {
      setLoading(false)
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
        border: '1px solid rgba(212,175,55,0.4)',
        color: '#D4AF37',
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
      }}
    >
      <Fingerprint size={18} strokeWidth={1.75} />
      {loading ? 'Verifying...' : 'Sign in with Face ID / Fingerprint'}
    </button>
  )
}
