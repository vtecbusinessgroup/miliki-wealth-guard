// File location in your repo: src/components/mali/MaliChat.tsx
//
// Design notes: dark, gold-on-charcoal to match MILIKI's existing brand gold (the same
// tone used in your auth emails), built to feel like a private advisor texting you —
// not a generic chatbot. The signature element is the insight rail: a horizontally
// scrolling row of small cards under each MALI reply, each with a colored edge denoting
// type (alert / recommendation / milestone), so structured insights read as a distinct,
// scannable layer instead of just more bubble text.
//
// ADJUST BEFORE USE:
//   1. The Supabase client import below — point it at your app's existing singleton
//      (the one your goals/transactions/auth screens already use).
//   2. ACTION_ROUTES near the bottom — wire these to your real route paths so suggested
//      actions (e.g. "Upgrade to Premium") actually navigate somewhere.

import { useEffect, useRef, useState } from 'react'
import { useRouter } from '@tanstack/react-router'
import {
  ArrowLeft,
  Crown,
  Lightbulb,
  Loader2,
  PiggyBank,
  Send,
  Sparkles,
  Target,
  TrendingDown,
  TrendingUp,
  Trophy,
  Wallet,
} from 'lucide-react'
import { supabase } from '@/integrations/supabase/client'

type InsightType = 'spending_alert' | 'goal_progress' | 'recommendation' | 'milestone'
type Severity = 'info' | 'warning' | 'positive'
type ActionType = 'add_goal' | 'log_transaction' | 'view_portfolio' | 'increase_savings' | 'upgrade_plan'

interface Insight {
  type: InsightType
  title: string
  detail: string
  severity: Severity
}

interface SuggestedAction {
  label: string
  action_type: ActionType
}

interface ChatMessage {
  id: string
  role: 'user' | 'assistant'
  content: string
  insights?: Insight[]
  suggestedActions?: SuggestedAction[]
  upgradeRequired?: boolean
}

const GOLD = '#D4AF6A'
const SEVERITY_COLOR: Record<Severity, string> = {
  info: '#6B98C9',
  warning: '#C97B5A',
  positive: '#5FA875',
}

const INSIGHT_ICON: Record<InsightType, typeof Lightbulb> = {
  spending_alert: TrendingDown,
  goal_progress: Target,
  recommendation: Lightbulb,
  milestone: Trophy,
}

const ACTION_ICON: Record<ActionType, typeof Wallet> = {
  add_goal: Target,
  log_transaction: Wallet,
  view_portfolio: TrendingUp,
  increase_savings: PiggyBank,
  upgrade_plan: Crown,
}

// Adjust these to your actual routes.
const ACTION_ROUTES: Record<ActionType, string> = {
  add_goal: '/goals',
  log_transaction: '/transactions',
  view_portfolio: '/portfolio',
  increase_savings: '/goals',
  upgrade_plan: '/upgrade',
}

const QUICK_STARTS = [
  'How am I doing on my goals?',
  'Where did my money go this month?',
  'Should I top up my Sacco?',
]

export function MaliChat() {
  const router = useRouter()
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [input, setInput] = useState('')
  const [loadingHistory, setLoadingHistory] = useState(true)
  const [sending, setSending] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const scrollRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    let active = true

    async function loadHistory() {
      const { data, error: fetchError } = await supabase
        .from('mali_conversations')
        .select('id, role, content, insights, created_at')
        .order('created_at', { ascending: true })
        .limit(50)

      if (!active) return

      if (fetchError) {
        setError('Could not load your conversation history.')
        setLoadingHistory(false)
        return
      }

      setMessages(
        (data ?? []).map((row: any) => ({
          id: row.id,
          role: row.role,
          content: row.content,
          insights: row.insights?.insights ?? [],
          suggestedActions: row.insights?.suggested_actions ?? [],
        })),
      )
      setLoadingHistory(false)
    }

    loadHistory()
    return () => {
      active = false
    }
  }, [])

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' })
  }, [messages, sending])

  async function sendMessage(text: string) {
    const trimmed = text.trim()
    if (!trimmed || sending) return

    setInput('')
    setError(null)
    setMessages((prev) => [...prev, { id: crypto.randomUUID(), role: 'user', content: trimmed }])
    setSending(true)

    try {
      const { data: sessionData } = await supabase.auth.getSession()
      const token = sessionData.session?.access_token
      if (!token) throw new Error('No active session')

      const res = await fetch('/api/mali/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ message: trimmed }),
      })
      if (!res.ok) throw new Error(`MALI request failed (${res.status})`)
      const result = await res.json()

      setMessages((prev) => [
        ...prev,
        {
          id: crypto.randomUUID(),
          role: 'assistant',
          content: result.reply,
          insights: result.insights ?? [],
          suggestedActions: result.suggested_actions ?? [],
          upgradeRequired: result.upgrade_required,
        },
      ])
    } catch {
      setError("MALI couldn't respond just now — try again in a moment.")
    } finally {
      setSending(false)
    }
  }

  return (
    <div className="flex h-screen flex-col bg-[#0B0C0F]">
      <header className="flex items-center gap-3 border-b border-[#23242b] px-4 py-3">
        <button
          type="button"
          onClick={() => router.history.back()}
          className="flex size-8 items-center justify-center rounded-full text-[#9A9A9F] hover:bg-white/5"
        >
          <ArrowLeft className="size-5" />
        </button>
        <div className="flex items-center gap-2">
          <span className="relative flex size-2.5">
            <span className="absolute inline-flex size-full animate-pulse rounded-full" style={{ backgroundColor: GOLD }} />
          </span>
          <span className="font-serif text-lg tracking-wide" style={{ color: GOLD }}>
            MALI
          </span>
        </div>
      </header>

      <div ref={scrollRef} className="flex-1 space-y-4 overflow-y-auto px-4 py-4">
        {loadingHistory ? (
          <div className="flex h-full flex-col items-center justify-center gap-2 text-[#9A9A9F]">
            <Loader2 className="size-5 animate-spin" />
            <span className="text-sm">Loading your conversation...</span>
          </div>
        ) : messages.length === 0 ? (
          <div className="flex h-full flex-col items-center justify-center gap-5 px-6 text-center">
            <Sparkles className="size-6" style={{ color: GOLD }} />
            <p className="font-serif text-xl" style={{ color: GOLD }}>
              MALI
            </p>
            <p className="max-w-xs text-sm leading-relaxed text-[#9A9A9F]">
              Tell me what's on your mind about money, and I'll ground it in your real numbers.
            </p>
            <div className="flex flex-wrap justify-center gap-2">
              {QUICK_STARTS.map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => sendMessage(q)}
                  className="rounded-full border border-[#23242b] px-3 py-1.5 text-[13px] text-[#9A9A9F] transition hover:border-[#D4AF6A]/40 hover:text-[#F1EEE6]"
                >
                  {q}
                </button>
              ))}
            </div>
          </div>
        ) : (
          messages.map((m) => <MessageBubble key={m.id} message={m} />)
        )}

        {sending && (
          <div className="flex items-end gap-2">
            <Avatar />
            <div className="rounded-2xl rounded-bl-sm border border-[#23242b] bg-[#17181D] px-4 py-2.5">
              <Loader2 className="size-4 animate-spin text-[#9A9A9F]" />
            </div>
          </div>
        )}
      </div>

      {error && <p className="px-4 pb-2 text-[12px] text-[#C97B5A]">{error}</p>}

      <form
        onSubmit={(e) => {
          e.preventDefault()
          sendMessage(input)
        }}
        className="flex items-center gap-2 border-t border-[#23242b] bg-[#0B0C0F] px-4 py-3"
      >
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask MALI about your money..."
          className="flex-1 rounded-full border border-[#23242b] bg-[#17181D] px-4 py-2.5 text-[15px] text-[#F1EEE6] placeholder-[#6b6b70] outline-none focus:border-[#D4AF6A]/50"
        />
        <button
          type="submit"
          disabled={sending || !input.trim()}
          className="flex size-10 shrink-0 items-center justify-center rounded-full disabled:opacity-40"
          style={{ backgroundColor: GOLD }}
        >
          <Send className="size-4 text-[#0B0C0F]" />
        </button>
      </form>
    </div>
  )
}

function Avatar() {
  return (
    <div className="flex size-6 shrink-0 items-center justify-center rounded-full" style={{ backgroundColor: `${GOLD}33` }}>
      <span className="size-2 animate-pulse rounded-full" style={{ backgroundColor: GOLD }} />
    </div>
  )
}

function MessageBubble({ message }: { message: ChatMessage }) {
  const router = useRouter()
  const isUser = message.role === 'user'

  if (isUser) {
    return (
      <div className="ml-auto max-w-[80%] rounded-2xl rounded-br-sm px-4 py-2.5 text-[15px] leading-relaxed" style={{ backgroundColor: GOLD, color: '#0B0C0F' }}>
        {message.content}
      </div>
    )
  }

  return (
    <div className="space-y-2">
      <div className="flex items-end gap-2">
        <Avatar />
        <div className="mr-auto max-w-[85%] rounded-2xl rounded-bl-sm border border-[#23242b] bg-[#17181D] px-4 py-2.5 text-[15px] leading-relaxed text-[#F1EEE6]">
          {message.content}
        </div>
      </div>

      {!!message.insights?.length && (
        <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1 pl-8">
          {message.insights.map((insight, i) => {
            const Icon = INSIGHT_ICON[insight.type] ?? Lightbulb
            const color = SEVERITY_COLOR[insight.severity] ?? SEVERITY_COLOR.info
            return (
              <div key={i} className="relative w-[180px] shrink-0 overflow-hidden rounded-xl border border-[#23242b] bg-[#17181D] p-3">
                <span className="absolute left-0 top-0 h-full w-[3px]" style={{ backgroundColor: color }} />
                <Icon className="mb-1.5 size-4" style={{ color }} />
                <p className="text-[13px] font-medium text-[#F1EEE6]">{insight.title}</p>
                <p className="mt-0.5 line-clamp-3 text-[12px] text-[#9A9A9F]">{insight.detail}</p>
              </div>
            )
          })}
        </div>
      )}

      {!!message.suggestedActions?.length && (
        <div className="flex flex-wrap gap-2 pl-8">
          {message.suggestedActions.map((action, i) => {
            const Icon = ACTION_ICON[action.action_type] ?? Sparkles
            const isUpgrade = action.action_type === 'upgrade_plan'
            return (
              <button
                key={i}
                type="button"
                onClick={() => router.navigate({ to: ACTION_ROUTES[action.action_type] ?? '/' })}
                className={
                  isUpgrade
                    ? 'inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[13px] font-medium'
                    : 'inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[13px] transition hover:bg-white/5'
                }
                style={
                  isUpgrade
                    ? { backgroundColor: GOLD, color: '#0B0C0F' }
                    : { borderColor: `${GOLD}66`, color: GOLD }
                }
              >
                <Icon className="size-3.5" />
                {action.label}
              </button>
            )
          })}
        </div>
      )}
    </div>
  )
}
