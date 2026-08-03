// File location in your repo: src/components/auth/BiometricEnroll.tsx
//
// A "Security" settings card letting a signed-in user register a passkey (Face ID,
// Touch ID, fingerprint) for faster future sign-ins. Drop this into your Profile screen
// near other account/security settings.
//
// Usage:
//   <BiometricEnroll />
//
// Requires: Passkeys enabled in Supabase dashboard (Authentication → Passkeys), and
// `experimental: { passkey: true }` in src/integrations/supabase/client.ts.

import { useState, useEffect } from 'react'
import { Fingerprint, ShieldCheck, ShieldOff } from 'lucide-react'
import { supabase } from '@/integrations/supabase/client'
import { notify } from '../../lib/notify' // adjust path if your notify util lives elsewhere

// ─── Device-local passkey tracking ──────────────────────────────────────────
// Supabase's passkey API doesn't expose a "is this specific device enrolled?"
// query, so we use a localStorage key scoped to the authenticated user ID.
// This is intentionally lightweight — a device wipe or browser data clear
// resets it, which correctly re-prompts the user to enrol again.
const ENROLLED_KEY = (userId: string) => `miliki_passkey_enrolled_${userId}`

function getLocalEnrolled(userId: string): boolean {
  try {
    return localStorage.getItem(ENROLLED_KEY(userId)) === 'true'
  } catch {
    return false
  }
}

function setLocalEnrolled(userId: string, value: boolean): void {
  try {
    if (value) {
      localStorage.setItem(ENROLLED_KEY(userId), 'true')
    } else {
      localStorage.removeItem(ENROLLED_KEY(userId))
    }
  } catch {
    // Silently ignore if localStorage is unavailable (private browsing, etc.)
  }
}

export function BiometricEnroll() {
  const [loading, setLoading]     = useState(false)
  const [enrolled, setEnrolled]   = useState(false)
  const [userId, setUserId]       = useState<string | null>(null)
  const [checking, setChecking]   = useState(true)

  // On mount: resolve the current user and check device-local passkey state.
  useEffect(() => {
    async function checkEnrollment() {
      try {
        const { data, error } = await supabase.auth.getUser()
        if (error || !data.user) {
          setChecking(false)
          return
        }
        const uid = data.user.id
        setUserId(uid)
        setEnrolled(getLocalEnrolled(uid))
      } catch {
        // Non-fatal — component still renders in the unenrolled state.
      } finally {
        setChecking(false)
      }
    }
    checkEnrollment()
  }, [])

  async function handleEnroll() {
    setLoading(true)
    try {
      const { error } = await (supabase.auth as any).registerPasskey()
      if (error) throw error
      if (userId) setLocalEnrolled(userId, true)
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

  async function handleDisable() {
    setLoading(true)
    try {
      // unregisterPasskey() removes the passkey credential from Supabase for this device.
      // If the API isn't available yet on your SDK version, fall back to clearing local state.
      if (typeof (supabase.auth as any).unregisterPasskey === 'function') {
        const { error } = await (supabase.auth as any).unregisterPasskey()
        if (error) throw error
      }
      if (userId) setLocalEnrolled(userId, false)
      setEnrolled(false)
      notify.success('Biometric sign-in has been disabled on this device.')
    } catch (e: any) {
      if (e?.name === 'NotAllowedError') {
        setLoading(false)
        return
      }
      notify.warning(e?.message ?? 'Could not disable biometric sign-in.')
    } finally {
      setLoading(false)
    }
  }

  // While resolving auth state, render nothing to avoid a flash.
  if (checking) return null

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
          ? <ShieldOff size={18} color="#E57373" strokeWidth={1.75} />
          : <ShieldCheck size={18} color="#D4AF37" strokeWidth={1.75} />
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
          // Enrolled (disable mode): red-tinted outline button as a visual warning.
          // Not enrolled: filled gold gradient — matches the Profile screen's primary CTA style.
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
          ? (isDisableMode ? 'Disabling...' : 'Setting up...')
          : (isDisableMode ? 'Disable Biometric Sign-In' : 'Enable Biometric Sign-In')
        }
      </button>
    </div>
  )
}
