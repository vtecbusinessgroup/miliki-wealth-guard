// src/hooks/usePushNotifications.ts
// Registers this device for push while a user is signed in.
// No-op on web and on older APKs that were built without the push plugin.
import { useEffect } from 'react'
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

// TEMPORARY: shows where push setup stops. Remove once it works.
const report = (message: string) => notify.info(`Push: ${message}`, { duration: 15000 })

// ── Hook ──────────────────────────────────────────────────────────────────────

export function usePushNotifications(): void {
  const { user, loading } = useAuth()

  useEffect(() => {
    if (loading) return
    if (!Capacitor.isNativePlatform()) return
    if (!Capacitor.isPluginAvailable('PushNotifications')) {
      report('this APK has no push plugin')
      return
    }

    // Signed out: drop the device token so this phone stops receiving
    // the previous user's alerts.
    if (!user?.id) {
      PushNotifications.unregister().catch(() => {})
      return
    }

    const userId = user.id
    let cancelled = false

    async function bootstrap() {
      const { identifier } = await Device.getId()

      let perm = await PushNotifications.checkPermissions()
      if (perm.receive === 'prompt') perm = await PushNotifications.requestPermissions()
      if (cancelled) return
      if (perm.receive !== 'granted') return report(`permission is ${perm.receive}`)

      // Listeners go on before register(), so the token event is not missed.
      await PushNotifications.removeAllListeners()

      await PushNotifications.addListener('registration', async ({ value }) => {
        const { error } = await supabase.from('device_tokens').upsert(
          {
            user_id:            userId,
            token:              value,
            platform:           capacitorPlatform(),
            device_fingerprint: identifier,
            is_active:          true,
            app_version:        APP_VERSION,
          },
          { onConflict: 'user_id,device_fingerprint' }
        )
        report(error ? `token save failed: ${error.message}` : 'this phone is registered')
      })

      await PushNotifications.addListener('registrationError', (err) => {
        report(`Firebase registration error: ${err.error}`)
      })

      await PushNotifications.addListener('pushNotificationReceived', (n) => {
        notify.info(`${n.title ?? 'MILIKI'}: ${n.body ?? ''}`, { duration: 5000 })
      })

      report('asking Firebase for a token')
      await PushNotifications.register()
    }

    bootstrap().catch((e) => report(`setup failed: ${e?.message ?? e}`))

    return () => {
      cancelled = true
    }
  }, [user?.id, loading])
}
