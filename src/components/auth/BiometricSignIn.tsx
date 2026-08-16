// File location in your repo: src/components/auth/BiometricSignIn.tsx
//
// A "Sign in with biometrics" button using Supabase's native WebAuthn passkey support.
// Drop this into your existing SignInForm component (in your auth route file), right
// below the regular "Sign In" button, as a faster alternative for returning users who've
// already enrolled a passkey via BiometricEnroll (see that file for enrollment).
//
// Usage inside SignInForm:
//   <BiometricSignIn onDone={onDone} isDay={isDay} />
//
// Requires: Passkeys enabled in Supabase dashboard (Authentication → Passkeys), and
// `experimental: { passkey: true }` added to the auth options in
// src/integrations/supabase/client.ts.

import { useState } from 'react'
import { Fingerprint } from 'lucide-react'
import { supabase } from '@/integrations/supabase/client'
import { notify } from '../../lib/notify' // adjust path if your notify util lives elsewhere

// Checks whether the current environment can support WebAuthn passkeys.
// window.PublicKeyCredential alone returns false on plain HTTP (except localhost),
// so we also allow localhost explicitly to keep web dev testing unblocked.
function isPasskeyEnvironmentSupported(): boolean {
  if (typeof window === 'undefined') return false
  const isSecureContext =
    window.location.protocol === 'https:' ||
    window.location.hostname === 'localhost' ||
    window.location.hostname === '127.0.0.1'
  return isSecureContext && !!window.PublicKeyCredential
}

interface BiometricSignInProps {
  onDone: () => void
  /** Pass true when the auth screen is in Light/Cream Day mode so the button adapts its gold tone. */
  isDay?: boolean
}

export function BiometricSignIn({ onDone, isDay = false }: BiometricSignInProps) {
  const [loading, setLoading] = useState(false)
  const [supported, setSupported] = useState(isPasskeyEnvironmentSupported)

  if (!supported) return null

  // Gold border/text color adapts to the current theme mode.
  // Day (light/cream): use a more muted gold-dim so it reads on the light card background.
  // Night (dark):      use the standard semi-transparent gold.
  const goldBorder = isDay ? 'rgba(166,124,0,0.5)' : 'rgba(212,175,55,0.4)'
  const goldText   = isDay ? '#7A5C00'              : '#D4AF37'

  async function handleBiometricSignIn() {
    setLoading(true)
    try {
      // Suppress the Supabase SDK experimental passkey console warning from
      // reaching the user — it's informational only and fires even when working.
      const originalWarn = console.warn
      console.warn = (...args: any[]) => {
        const msg = args[0]?.toString?.() ?? ''
        if (msg.includes('passkey') && msg.includes('experimental')) return
        originalWarn(...args)
      }

      const { error } = await (supabase.auth as any).signInWithPasskey()

      console.warn = originalWarn // restore immediately after

      if (error) throw error
      notify.success('Welcome back!')
      onDone()
    } catch (e: any) {
      // User cancelled the OS biometric prompt — stay completely silent.
      if (e?.name === 'NotAllowedError') return

      // Passkey not registered on this device — hide button, don't alarm the user.
      if (
        e?.name === 'InvalidStateError' ||
        e?.message?.toLowerCase().includes('no passkey') ||
        e?.message?.toLowerCase().includes('not registered') ||
        e?.message?.toLowerCase().includes('passkey api is experimental')
      ) {
        setSupported(false)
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
        transition: 'opacity 0.2s, border-color 0.2s',
      }}
    >
      <Fingerprint size={18} strokeWidth={1.75} />
      {loading ? 'Verifying...' : 'Sign in with Face ID / Fingerprint'}
    </button>
  )
}
