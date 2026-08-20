// File location in your repo: src/components/auth/BiometricEnroll.tsx
//
// Native biometric enrollment card using @aparajita/capacitor-biometric-auth.
// Replaces the previous Supabase passkey / WebAuthn implementation, which throws
// "Browser does not support WebAuthn" inside the Capacitor hybrid container.
//
// How it works:
//   • Enrollment  : calls BiometricAuth.authenticate() as a capability proof,
//     then records enrollment state in device-local storage (scoped to the
//     authenticated user ID).  We do not transmit biometric data — the OS
//     biometric is used as a local access gate only.
//   • Disabling   : clears the device-local flag; no server call needed.
//   • Web/browser : hides itself gracefully (BiometricAuth.checkBiometry()
//     reports unavailable or Capacitor.isNativePlatform() is false).
//
// Usage:
//   <BiometricEnroll />

import { useState, useEffect } from 'react'
import { Fingerprint, ShieldCheck, ShieldOff } from 'lucide-react'
import { BiometricAuth } from '@aparajita/capacitor-biometric-auth'
import { Capacitor } from '@capacitor/core'
import { supabase } from '@/integrations/supabase/client'
import { notify } from '../../lib/notify'

// ── Device-local enrollment tracking ─────────────────────────────────────────
// Scoped to the authenticated user ID so switching accounts works correctly.
// A device wipe or app data clear resets the flag — correctly re-prompting
// the user to enrol again.
const ENROLLED_KEY = (userId: string) => `miliki_biometric_enrolled_${userId}`

function getLocalEnrolled(userId: string): boolean {
  try { return localStorage.getItem(ENROLLED_KEY(userId)) === 'true' } catch { return false }
}

function setLocalEnrolled(userId: string, value: boolean): void {
  try {
    if (value) localStorage.setItem(ENROLLED_KEY(userId), 'true')
    else        localStorage.removeItem(ENROLLED_KEY(userId))
  } catch { /* private browsing / storage unavailable */ }
}

export function BiometricEnroll() {
  const [loading,         setLoading]         = useState(false)
  const [enrolled,        setEnrolled]         = useState(false)
  const [userId,          setUserId]           = useState<string | null>(null)
  const [checking,        setChecking]         = useState(true)
  const [nativeAvailable, setNativeAvailable] = useState(false)

  useEffect(() => {
    async function init() {
      try {
        // 1. Resolve authenticated user
        const { data, error } = await supabase.auth.getUser()
        if (error || !data.user) return

        const uid = data.user.id
        setUserId(uid)
        setEnrolled(getLocalEnrolled(uid))

        // 2. Check native biometric availability
        if (!Capacitor.isNativePlatform()) return
        const result = await BiometricAuth.checkBiometry()
        setNativeAvailable(result.isAvailable)
      } catch {
        // Non-fatal — component renders hidden when unavailable
      } finally {
        setChecking(false)
      }
    }
    init()
  }, [])

  async function handleEnroll() {
    setLoading(true)
    try {
      // Authenticate to prove the user's biometric works on this device
      await BiometricAuth.authenticate({
        reason:               'Enable biometric sign-in for your MILIKI account',
        title:                'MILIKI Biometric Enroll',
        subtitle:             'Confirm your fingerprint or Face ID',
        confirmationRequired: true,
      })

      if (userId) setLocalEnrolled(userId, true)
      setEnrolled(true)
      notify.success('Biometric sign-in is now set up on this device.')
    } catch (e: any) {
      const code: string = e?.code ?? e?.message ?? ''
      if (code === 'userCancel' || code === 'systemCancel') return
      notify.warning(e?.message ?? 'Could not set up biometric sign-in on this device.')
    } finally {
      setLoading(false)
    }
  }

  async function handleDisable() {
    setLoading(true)
    try {
      if (userId) setLocalEnrolled(userId, false)
      setEnrolled(false)
      notify.success('Biometric sign-in has been disabled on this device.')
    } catch (e: any) {
      notify.warning(e?.message ?? 'Could not disable biometric sign-in.')
    } finally {
      setLoading(false)
    }
  }

  // Hide during auth-state resolution, or when native biometry is unavailable
  if (checking || !nativeAvailable) return null

  const isDisableMode = enrolled

  return (
    <div
      style={{
        background: '#111111',
        border: '1px solid rgba(212,175,55,0.15)',
        borderRadius: 16,
        padding: 20,
      }}
    >
      {/* Header */}
      <div className="flex items-center" style={{ gap: 10, marginBottom: 8 }}>
        {isDisableMode
          ? <ShieldOff    size={18} color="#E57373" strokeWidth={1.75} />
          : <ShieldCheck  size={18} color="#D4AF37" strokeWidth={1.75} />
        }
        <span style={{ fontFamily: 'Inter', fontSize: 13, fontWeight: 700, color: '#FFFFFF' }}>
          Biometric Sign-In
        </span>
      </div>

      {/* Description */}
      <p style={{ fontFamily: 'Inter', fontSize: 12, color: '#A0A0A0', lineHeight: 1.6, marginBottom: 14 }}>
        {isDisableMode
          ? 'This device is enrolled for biometric sign-in. Tap below to disable it, or enroll another device by signing in on it and enabling this setting there.'
          : 'Use Face ID, Touch ID, or your fingerprint to sign in faster next time, without typing your password.'}
      </p>

      {/* CTA Button */}
      <button
        type="button"
        onClick={isDisableMode ? handleDisable : handleEnroll}
        disabled={loading}
        style={{
          width: '100%',
          height: 44,
          borderRadius: 12,
          background: isDisableMode
            ? 'transparent'
            : 'linear-gradient(135deg, #D4AF37, #A8860C)',
          border: isDisableMode
            ? '1px solid rgba(229,115,115,0.6)'
            : 'none',
          color: isDisableMode ? '#E57373' : '#0A0A0A',
          fontFamily: 'Inter',
          fontWeight: 700,
          fontSize: 13,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 8,
          cursor: loading ? 'not-allowed' : 'pointer',
          opacity: loading ? 0.6 : 1,
          transition: 'opacity 0.2s',
        }}
      >
        <Fingerprint
          size={16}
          strokeWidth={1.75}
          color={isDisableMode ? '#E57373' : '#0A0A0A'}
        />
        {loading
          ? (isDisableMode ? 'Disabling...'  : 'Setting up...')
          : (isDisableMode ? 'Disable Biometric Sign-In' : 'Enable Biometric Sign-In')}
      </button>
    </div>
  )
}
