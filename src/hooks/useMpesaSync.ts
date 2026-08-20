// src/hooks/useMpesaSync.ts
// ─────────────────────────────────────────────────────────────────────────────
// Hybrid M-Pesa sync hook.
//
// • Web  : reads the system clipboard via navigator.clipboard.readText()
// • Native (Capacitor Android build):
//     – calls requestSmsPermissionForAutoSync() which logs the native state
//       via Capacitor.isNativePlatform()
//     – calls window.MilikiNative.readMpesaSms() to start background SMS scan
//     – listens for the "onMpesaMessageReceived" CustomEvent emitted by the
//       native bridge whenever a new M-Pesa SMS arrives
//
// Usage:
//   const { parsedTxs, isNative, readClipboard, clearParsed } = useMpesaSync();
// ─────────────────────────────────────────────────────────────────────────────

import { useState, useEffect, useCallback, useRef } from 'react'
import { Capacitor } from '@capacitor/core'
import { parseMpesaBlob, type ParsedTx } from '@/utils/mpesaParser'

// ── Native bridge type declaration ────────────────────────────────────────────
declare global {
  interface Window {
    MilikiNative?: {
      /** Triggers SMS-read permission request + starts background listener. */
      readMpesaSms?: () => Promise<void>
    }
  }
}

// ── CustomEvent payload emitted by the native bridge ─────────────────────────
interface MpesaMessageEvent extends CustomEvent {
  detail: {
    /** Raw SMS body string */
    smsBody: string
  }
}

// ── SMS permission helper ─────────────────────────────────────────────────────
// On Android native the READ_SMS permission is declared in the Manifest and
// granted at runtime by the OS prompt (triggered by MilikiNative.readMpesaSms).
// On web we log the fallback state so the UI can branch appropriately.
export async function requestSmsPermissionForAutoSync(): Promise<void> {
  if (Capacitor.isNativePlatform()) {
    // Native layer handles READ_SMS via Manifest + runtime prompt inside the
    // MilikiNative bridge.  Log confirmation so developers can trace the flow.
    console.log(
      '[useMpesaSync] Native platform detected. ' +
      'Auto-sync is active — listening for M-Pesa SMS notifications.'
    )
  } else {
    console.log(
      '[useMpesaSync] Running in browser. ' +
      'Falling back to clipboard / manual paste flow.'
    )
  }
}

// ── Hook return type ──────────────────────────────────────────────────────────
export interface UseMpesaSyncReturn {
  /** Parsed transactions accumulated from this session (native or clipboard). */
  parsedTxs: ParsedTx[]
  /** True when window.MilikiNative?.readMpesaSms is available. */
  isNative: boolean
  /** True while a clipboard read or native scan is in progress. */
  isLoading: boolean
  /**
   * Web path: reads the clipboard and appends any detected transactions.
   * Native path: no-op — events arrive passively via the CustomEvent listener.
   */
  readClipboard: () => Promise<{ found: number; error?: string }>
  /**
   * Starts the native background SMS listener (requests permission if needed).
   * Safe to call on web — will silently do nothing.
   */
  startNativeListener: () => Promise<void>
  /** Removes all parsed transactions from state (called on modal close). */
  clearParsed: () => void
  /** Replace the entire parsedTxs array (used by the modal's edit actions). */
  setParsedTxs: React.Dispatch<React.SetStateAction<ParsedTx[]>>
}

// ── Hook implementation ───────────────────────────────────────────────────────

export function useMpesaSync(): UseMpesaSyncReturn {
  const [parsedTxs, setParsedTxs] = useState<ParsedTx[]>([])
  const [isLoading, setIsLoading] = useState(false)

  // Stable ref so the event handler never closes over a stale parsedTxs value.
  const parsedTxsRef = useRef<ParsedTx[]>(parsedTxs)
  useEffect(() => { parsedTxsRef.current = parsedTxs }, [parsedTxs])

  const isNative =
    typeof window !== 'undefined' &&
    typeof window.MilikiNative?.readMpesaSms === 'function'

  // ── Native bridge: listen for incoming SMS messages ───────────────────────
  useEffect(() => {
    if (!isNative) return

    const handleNativeMessage = (e: Event) => {
      const { smsBody } = (e as MpesaMessageEvent).detail ?? {}
      if (!smsBody) return
      const incoming = parseMpesaBlob(smsBody)
      if (incoming.length === 0) return

      // De-duplicate against already-parsed IDs (bridge may fire multiple times
      // for the same message if it retries internally).
      setParsedTxs((prev) => {
        const existingIds = new Set(prev.map((t) => t.id))
        const fresh = incoming.filter((t) => !existingIds.has(t.id))
        return fresh.length > 0 ? [...prev, ...fresh] : prev
      })
    }

    window.addEventListener('onMpesaMessageReceived', handleNativeMessage)
    return () => {
      window.removeEventListener('onMpesaMessageReceived', handleNativeMessage)
    }
  }, [isNative])

  // ── startNativeListener ───────────────────────────────────────────────────
  const startNativeListener = useCallback(async () => {
    if (!isNative) return

    // Log the Capacitor platform state before triggering the bridge
    await requestSmsPermissionForAutoSync()

    try {
      await window.MilikiNative!.readMpesaSms!()
    } catch (err) {
      console.warn('[useMpesaSync] native readMpesaSms failed:', err)
    }
  }, [isNative])

  // ── readClipboard ─────────────────────────────────────────────────────────
  // On native devices this is a no-op (messages arrive via CustomEvent).
  // On web it reads the clipboard and appends any new transactions.
  const readClipboard = useCallback(
    async (): Promise<{ found: number; error?: string }> => {
      if (isNative) return { found: 0 }

      // Log the fallback state for web
      await requestSmsPermissionForAutoSync()

      setIsLoading(true)
      try {
        const raw = await navigator.clipboard.readText()
        if (!raw?.trim()) return { found: 0 }

        const results = parseMpesaBlob(raw)
        if (results.length === 0) return { found: 0 }

        setParsedTxs((prev) => {
          const existingIds = new Set(prev.map((t) => t.id))
          const fresh = results.filter((t) => !existingIds.has(t.id))
          return fresh.length > 0 ? [...prev, ...fresh] : prev
        })
        return { found: results.length }
      } catch (err: any) {
        return { found: 0, error: err?.message ?? 'Clipboard read failed' }
      } finally {
        setIsLoading(false)
      }
    },
    [isNative]
  )

  // ── clearParsed ───────────────────────────────────────────────────────────
  const clearParsed = useCallback(() => setParsedTxs([]), [])

  return {
    parsedTxs,
    isNative,
    isLoading,
    readClipboard,
    startNativeListener,
    clearParsed,
    setParsedTxs,
  }
}
