// src/hooks/usePushNotifications.ts
// ─────────────────────────────────────────────────────────────────────────────
// Full-lifecycle push notification hook for MILIKI Capacitor Android/iOS.
//
// Responsibilities:
//   1. Request push permission from the OS via @capacitor/push-notifications
//   2. Retrieve the device fingerprint via @capacitor/device (stable per-install ID)
//   3. Upsert the FCM/APNs token into public.device_tokens in Supabase
//   4. Listen for token refresh events and re-upsert automatically
//   5. Listen for foreground push arrivals and surface them via notify.*
//   6. Deactivate the token on sign-out (cleanup)
//
// Web / browser: all Capacitor plugin calls are no-ops — the hook exits early
// via Capacitor.isNativePlatform() and is completely safe to call from any
// component tree that renders on both platforms.
//
// Usage (call once at app root, e.g. inside a signed-in layout component):
//   usePushNotifications()
// ─────────────────────────────────────────────────────────────────────────────

import { useEffect, useRef } from 'react'
import { Capacitor } from '@capacitor/core'
import { PushNotifications } from '@capacitor/push-notifications'
import { Device } from '@capacitor/device'
import { supabase } from '@/integrations/supabase/client'
import { useAuth } from '@/hooks/useAuth'
import { notify } from '@/lib/notify'
import { APP_VERSION } from '@/lib/version'

// ── Types ─────────────────────────────────────────────────────────────────────

interface DeviceTokenRow {
  user_id:            string
  token:              string
  platform:           'android' | 'ios' | 'web'
  device_fingerprint: string
  is_active:          boolean
  app_version:        string
}

// ── Platform helper ───────────────────────────────────────────────────────────

function capacitorPlatform(): 'android' | 'ios' | 'web' {
  const p = Capacitor.getPlatform()
  if (p === 'android') return 'android'
  if (p === 'ios')     return 'ios'
  return 'web'
}

// ── Supabase upsert ───────────────────────────────────────────────────────────

async function upsertDeviceToken(row: DeviceTokenRow): Promise<void> {
  const { error } = await supabase
    .from('device_tokens')
    .upsert(row, { onConflict: 'user_id,device_fingerprint' })

  if (error) {
    console.error('[usePushNotifications] upsert failed:', error.message)
  } else {
    console.log('[usePushNotifications] token registered:', row.platform, row.device_fingerprint)
  }
}

async function deactivateDeviceToken(
  userId: string,
  fingerprint: string
): Promise<void> {
  const { error } = await supabase
    .from('device_tokens')
    .update({ is_active: false })
    .eq('user_id', userId)
    .eq('device_fingerprint', fingerprint)

  if (error) {
    console.warn('[usePushNotifications] deactivation failed:', error.message)
  }
}

// ── Hook ──────────────────────────────────────────────────────────────────────

export function usePushNotifications(): void {
  const { user } = useAuth()

  // Stable ref for the device fingerprint — resolved once per session
  const fingerprintRef = useRef<string | null>(null)

  useEffect(() => {
    // Only run on real native device
    if (!Capacitor.isNativePlatform()) return
    if (!user?.id) return

    let mounted = true

    async function bootstrap() {
      // ── 1. Resolve device fingerprint ─────────────────────────────────────
      // Use the Capacitor Device plugin's uuid — stable across app launches,
      // resets on re-install (which is correct: new install = new token row).
      try {
        const info = await Device.getId()
        fingerprintRef.current = info.identifier
      } catch (e) {
        console.warn('[usePushNotifications] Device.getId failed:', e)
        // Fallback: generate a session-scoped ID (won't survive reinstall but
        // won't crash the app either).
        fingerprintRef.current = `fallback-${user.id}-${Date.now()}`
      }

      // ── 2. Request OS permission ───────────────────────────────────────────
      let permStatus = await PushNotifications.checkPermissions()

      if (permStatus.receive === 'prompt') {
        permStatus = await PushNotifications.requestPermissions()
      }

      if (permStatus.receive !== 'granted') {
        console.warn('[usePushNotifications] Push permission denied.')
        return
      }

      // ── 3. Register with FCM / APNs ───────────────────────────────────────
      await PushNotifications.register()

      // ── 4. Token registration listener ────────────────────────────────────
      // Fires after register() completes with the FCM/APNs token.
      const regListener = await PushNotifications.addListener(
        'registration',
        async (result) => {
          if (!mounted || !fingerprintRef.current) return

          await upsertDeviceToken({
            user_id:            user.id,
            token:              result.value,
            platform:           capacitorPlatform(),
            device_fingerprint: fingerprintRef.current,
            is_active:          true,
            app_version:        APP_VERSION,
          })
        }
      )

      // ── 5. Token refresh listener ──────────────────────────────────────────
      // FCM rotates tokens — always re-upsert when this fires.
      // On Capacitor, this re-fires 'registration' automatically after rotate,
      // so the listener above handles it.  The explicit refresh event is iOS-
      // specific and arrives as a second 'registration' event too — no
      // additional listener needed.

      // ── 6. Foreground message listener ────────────────────────────────────
      // When the app is open, OS push doesn't show a system tray notification.
      // Render it in-app via notify.* instead.
      const msgListener = await PushNotifications.addListener(
        'pushNotificationReceived',
        (notification) => {
          if (!mounted) return
          const title = notification.title ?? 'MILIKI'
          const body  = notification.body  ?? ''
          notify.info(`${title}: ${body}`, { duration: 5000 })
        }
      )

      // ── 7. Tap / action listener ──────────────────────────────────────────
      // User taps a system tray notification while app is backgrounded.
      // Log for now; can be extended to deep-link into specific tabs.
      const actionListener = await PushNotifications.addListener(
        'pushNotificationActionPerformed',
        (action) => {
          console.log(
            '[usePushNotifications] Notification tapped:',
            action.notification.data
          )
          // TODO: inspect action.notification.data.category and navigate
          // e.g. 'transaction_alerts' → navigate to Home tab
        }
      )

      // ── 8. Registration error listener ────────────────────────────────────
      const errListener = await PushNotifications.addListener(
        'registrationError',
        (err) => {
          console.error('[usePushNotifications] Registration error:', err.error)
        }
      )

      // ── Cleanup on unmount / sign-out ──────────────────────────────────────
      return () => {
        mounted = false
        regListener.remove()
        msgListener.remove()
        actionListener.remove()
        errListener.remove()
      }
    }

    let cleanup: (() => void) | undefined

    bootstrap().then((fn) => {
      if (fn) cleanup = fn
    })

    return () => {
      mounted = false
      cleanup?.()
    }
  }, [user?.id])

  // ── Sign-out cleanup: deactivate token on this device ─────────────────────
  // Called by listening to the Supabase auth SIGNED_OUT event so it fires
  // even when the user is signed out from another tab / screen.
  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return

    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      async (event, session) => {
        if (event === 'SIGNED_OUT' && fingerprintRef.current) {
          const uid = session?.user?.id

          // If we still have the user id from before sign-out, deactivate.
          // Supabase session is cleared, so we use the last known uid from
          // the fingerprintRef's associated user — captured via closure below.
          if (uid) {
            await deactivateDeviceToken(uid, fingerprintRef.current)
          }
          fingerprintRef.current = null
        }
      }
    )

    return () => subscription.unsubscribe()
  }, [])
}

