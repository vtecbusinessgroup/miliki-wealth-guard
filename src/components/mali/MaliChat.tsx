// File location in your repo: src/components/mali/MaliChat.tsx
//
// v2 — visual refresh on top of the working v1 logic. Same data flow (history load,
// send, insights, suggested actions); the additions are purely visual/animated:
//   - EmberField: a quiet canvas of gold particles drifting upward behind the chat,
//     reading as "value compounding" rather than decoration for its own sake.
//   - A thin shimmering line under the header (market-ticker nod).
//   - A radar-style pulse on the MALI status dot (reads as "listening/online").
//   - Messages and insight cards animate in; a real three-dot typing indicator.
//   - All custom animations are scoped inside a <style> tag at the bottom of this file
//     and wrapped in a prefers-reduced-motion guard, so nothing here touches your
//     global stylesheet or Tailwind config.
//
// IMPORTANT: double-check the Supabase import below matches whatever path you
// actually landed on when fixing the build earlier — replace it if different.
//
// ADJUST BEFORE USE:
//   1. The Supabase client import below.
//   2. ACTION_ROUTES near the bottom — wire these to your real route paths.

import { useEffect, useRef, useState } from 'react'
import { useRouter } from '@tanstack/react-router'
import {
  ArrowLeft,
  Crown,
  Lightbulb,
  PiggyBank,
  Send,
  Sparkles,
  Target,
  TrendingDown,
  TrendingUp,
  Trophy,
  Wallet,
} from 'lucide-react'
import { supabase } from '@/integrations/supabase/client' // VERIFY: replace with your actual client path if different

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
    <div className="relative flex h-screen flex-col overflow-hidden bg-[#0B0C0F]">
      {/* Background layers: faint tech grid, warm radial glow, rising embers */}
      <div className="pointer-events-none absolute inset-0 z-0 bg-[linear-gradient(rgba(212,175,106,0.05)_1px,transparent_1px),linear-gradient(90deg,rgba(212,175,106,0.05)_1px,transparent_1px)] bg-[size:28px_28px]" />
      <div className="pointer-events-none absolute inset-0 z-0 bg-[radial-gradient(circle_at_50%_0%,rgba(212,175,106,0.08),transparent_60%)]" />
      <EmberField />

      <div className="relative z-10 flex h-full flex-col">
        <header className="flex flex-col border-b border-[#23242b]">
          <div className="flex items-center gap-3 px-4 py-3">
            <button
              type="button"
              onClick={() => router.history.back()}
              className="flex size-8 items-center justify-center rounded-full text-[#9A9A9F] transition active:scale-90 hover:bg-white/5"
            >
              <ArrowLeft className="size-5" />
            </button>
            <div className="flex items-center gap-2">
              <span className="relative flex size-2.5 items-center justify-center">
                <span className="radar-ping absolute inline-flex h-full w-full rounded-full" style={{ backgroundColor: GOLD }} />
                <span className="relative inline-flex size-2.5 rounded-full" style={{ backgroundColor: GOLD }} />
              </span>
              <span className="font-serif text-lg tracking-wide" style={{ color: GOLD }}>
                MALI
              </span>
            </div>
          </div>
          <div className="relative h-[2px] w-full overflow-hidden bg-[#1c1d22]">
            <div className="ticker-shimmer absolute inset-0" />
          </div>
        </header>

        <div ref={scrollRef} className="flex-1 space-y-4 overflow-y-auto px-4 py-4">
          {loadingHistory ? (
            <div className="flex h-full flex-col items-center justify-center gap-2 text-[#9A9A9F]">
              <Sparkles className="size-5 animate-pulse" style={{ color: GOLD }} />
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
                    className="rounded-full border border-[#23242b] px-3 py-1.5 text-[13px] text-[#9A9A9F] transition active:scale-95 hover:border-[#D4AF6A]/40 hover:text-[#F1EEE6]"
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
            <div className="message-in flex items-end gap-2">
              <Avatar />
              <div className="flex items-center gap-1 rounded-2xl rounded-bl-sm border border-[#23242b] bg-[#17181D] px-4 py-3">
                <span className="dot-bounce size-1.5 rounded-full" style={{ backgroundColor: GOLD, animationDelay: '0ms' }} />
                <span className="dot-bounce size-1.5 rounded-full" style={{ backgroundColor: GOLD, animationDelay: '150ms' }} />
                <span className="dot-bounce size-1.5 rounded-full" style={{ backgroundColor: GOLD, animationDelay: '300ms' }} />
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
            className="flex-1 rounded-full border border-[#23242b] bg-[#17181D] px-4 py-2.5 text-[15px] text-[#F1EEE6] placeholder-[#6b6b70] outline-none transition focus:border-[#D4AF6A]/60 focus:shadow-[0_0_0_3px_rgba(212,175,106,0.12)]"
          />
          <button
            type="submit"
            disabled={sending || !input.trim()}
            className="flex size-10 shrink-0 items-center justify-center rounded-full transition active:scale-90 disabled:opacity-40"
            style={{ backgroundColor: GOLD }}
          >
            <Send className="size-4 text-[#0B0C0F]" />
          </button>
        </form>
      </div>

      <style>{`
        @media (prefers-reduced-motion: no-preference) {
          .radar-ping { animation: radar-ping 2.4s cubic-bezier(0,0,0.2,1) infinite; }
          @keyframes radar-ping {
            0% { transform: scale(1); opacity: 0.6; }
            75%, 100% { transform: scale(2.6); opacity: 0; }
          }

          .ticker-shimmer {
            width: 40%;
            background: linear-gradient(90deg, transparent, rgba(212,175,106,0.9), transparent);
            animation: ticker-move 3.2s linear infinite;
          }
          @keyframes ticker-move {
            0% { transform: translateX(-120%); }
            100% { transform: translateX(280%); }
          }

          .message-in { animation: message-in 0.28s ease-out; }
          @keyframes message-in {
            from { opacity: 0; transform: translateY(6px); }
            to { opacity: 1; transform: translateY(0); }
          }

          .insight-in { animation: insight-in 0.32s ease-out both; }
          @keyframes insight-in {
            from { opacity: 0; transform: translateY(8px) scale(0.96); }
            to { opacity: 1; transform: translateY(0) scale(1); }
          }

          .dot-bounce { animation: dot-bounce 1.1s ease-in-out infinite; }
          @keyframes dot-bounce {
            0%, 80%, 100% { transform: translateY(0); opacity: 0.4; }
            40% { transform: translateY(-4px); opacity: 1; }
          }
        }
      `}</style>
    </div>
  )
}

// Rising-ember canvas: gold particles drifting upward, reading as "value compounding"
// rather than decoration. Renders one calm static frame if reduced motion is preferred.
function EmberField() {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    let width = (canvas.width = canvas.offsetWidth)
    let height = (canvas.height = canvas.offsetHeight)

    const onResize = () => {
      width = canvas.width = canvas.offsetWidth
      height = canvas.height = canvas.offsetHeight
    }
    window.addEventListener('resize', onResize)

    const embers = Array.from({ length: 26 }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      r: 0.6 + Math.random() * 1.6,
      speed: 0.15 + Math.random() * 0.35,
      drift: (Math.random() - 0.5) * 0.2,
      alpha: 0.15 + Math.random() * 0.35,
    }))

    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (reduceMotion) {
      for (const e of embers) {
        ctx.beginPath()
        ctx.arc(e.x, e.y, e.r, 0, Math.PI * 2)
        ctx.fillStyle = `rgba(212,175,106,${e.alpha})`
        ctx.fill()
      }
      return () => window.removeEventListener('resize', onResize)
    }

    let frame: number
    function tick() {
      ctx.clearRect(0, 0, width, height)
      for (const e of embers) {
        e.y -= e.speed
        e.x += e.drift
        if (e.y < -4) {
          e.y = height + 4
          e.x = Math.random() * width
        }
        ctx.beginPath()
        ctx.arc(e.x, e.y, e.r, 0, Math.PI * 2)
        ctx.fillStyle = `rgba(212,175,106,${e.alpha})`
        ctx.fill()
      }
      frame = requestAnimationFrame(tick)
    }
    tick()

    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('resize', onResize)
    }
  }, [])

  return <canvas ref={canvasRef} className="pointer-events-none absolute inset-0 z-0 h-full w-full opacity-70" />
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
      <div
        className="message-in ml-auto max-w-[80%] rounded-2xl rounded-br-sm px-4 py-2.5 text-[15px] leading-relaxed"
        style={{ backgroundColor: GOLD, color: '#0B0C0F' }}
      >
        {message.content}
      </div>
    )
  }

  return (
    <div className="message-in space-y-2">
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
              <div
                key={i}
                className="insight-in relative w-[180px] shrink-0 overflow-hidden rounded-xl border border-[#23242b] bg-[#17181D] p-3"
                style={{ animationDelay: `${i * 70}ms` }}
              >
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
                    ? 'inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[13px] font-medium transition active:scale-95'
                    : 'inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[13px] transition active:scale-95 hover:bg-white/5'
                }
                style={isUpgrade ? { backgroundColor: GOLD, color: '#0B0C0F' } : { borderColor: `${GOLD}66`, color: GOLD }}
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
