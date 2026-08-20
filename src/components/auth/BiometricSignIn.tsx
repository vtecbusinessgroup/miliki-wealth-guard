// File location in your repo: src/components/auth/BiometricSignIn.tsx
//
// Native biometric sign-in using @aparajita/capacitor-biometric-auth.
// Replaces the previous WebAuthn/passkey implementation which throws
// "Browser does not support WebAuthn" inside the Capacitor hybrid container.
//
// Behaviour:
//   • Native (Capacitor Android/iOS): calls BiometricAuth.checkBiometry() then
//     BiometricAuth.authenticate() — triggers Face ID / Touch ID / fingerprint.
//   • Web (browser dev): hides itself gracefully (biometry not available).
//
// Usage inside SignInForm:
//   <BiometricSignIn onDone={onDone} isDay={isDay} />

import { useState, useEffect } from 'react'
import { Fingerprint } from 'lucide-react'
import { BiometricAuth } from '@aparajita/capacitor-biometric-auth'
import { Capacitor } from '@capacitor/core'
import { supabase } from '@/integrations/supabase/client'
import { notify } from '../../lib/notify'

// ── Supabase session restoration after biometric gate ────────────────────────
// We don't re-issue credentials via the OS biometric — the biometric is used
// as a *local access gate* to a persisted Supabase session.  If there is no
// existing session the button hides itself (user must sign in with password
// first to establish one).
async function getPersistedSession() {
  const { data } = await supabase.auth.getSession()
  return data.session
}

interface BiometricSignInProps {
  onDone: () => void
  /** Pass true when the auth screen is in Light/Cream Day mode. */
  isDay?: boolean
}

export function BiometricSignIn({ onDone, isDay = false }: BiometricSignInProps) {
  const [loading,   setLoading]   = useState(false)
  const [available, setAvailable] = useState(false)

  // On mount: check whether native biometrics are actually available and
  // whether the user already has a persisted Supabase session to restore.
  useEffect(() => {
    async function check() {
      // Only attempt on a real native device — avoids Capacitor plugin errors
      // when running in a plain browser.
      if (!Capacitor.isNativePlatform()) return

      try {
        const result = await BiometricAuth.checkBiometry()
        if (!result.isAvailable) return

        // Also require an existing session — no session means no credential to
        // restore, so the button is useless.
        const session = await getPersistedSession()
        if (session) setAvailable(true)
      } catch {
        // Plugin not installed or device has no biometric hardware — hide.
      }
    }
    check()
  }, [])

  if (!available) return null

  const goldBorder = isDay ? 'rgba(166,124,0,0.5)' : 'rgba(212,175,55,0.4)'
  const goldText   = isDay ? '#7A5C00'              : '#D4AF37'

  async function handleBiometricSignIn() {
    setLoading(true)
    try {
      await BiometricAuth.authenticate({
        reason:               'Authenticate to access your MILIKI secure financial vault',
        title:                'MILIKI Biometric Sign-In',
        subtitle:             'Use your fingerprint or Face ID',
        confirmationRequired: true,
      })

      // Biometric gate passed — the persisted Supabase session is already
      // valid; just signal success to the parent.
      notify.success('Welcome back!')
      onDone()
    } catch (e: any) {
      const code: string = e?.code ?? e?.message ?? ''

      // User cancelled — stay completely silent.
      if (
        code === 'userCancel' ||
        code === 'systemCancel' ||
        e?.name === 'NotAllowedError'
      ) {
        return
      }

      // Biometrics not enrolled on this device — hide button.
      if (code === 'biometryNotEnrolled' || code === 'noIdentityEnrolled') {
        setAvailable(false)
        return
      }

      notify.warning(e?.message ?? 'Biometric sign-in failed. Use your password instead.')
      setAvailable(false)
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
