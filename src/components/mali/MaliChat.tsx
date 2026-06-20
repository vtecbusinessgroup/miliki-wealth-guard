// File location in your repo: src/components/mali/MaliChat.tsx

import { useEffect, useRef, useState } from 'react'
import { useRouter } from '@tanstack/react-router'
import {
  ArrowLeft,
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
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts'
import { supabase } from '@/integrations/supabase/client'

type InsightType = 'spending_alert' | 'goal_progress' | 'recommendation' | 'milestone'
type Severity = 'info' | 'warning' | 'positive'
type ActionType = 'add_goal' | 'log_transaction' | 'view_portfolio' | 'increase_savings'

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

interface ForecastPoint {
  month: string
  expected: number
  conservative: number
  optimistic: number
}

interface ChatMessage {
  id: string
  role: 'user' | 'assistant'
  content: string
  insights?: Insight[]
  suggestedActions?: SuggestedAction[]
  forecast?: ForecastPoint[]
}

const GOLD = '#D4AF6A'
const EMERALD = '#5FA875'
const COPPER = '#C97B5A'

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
}

const ACTION_ROUTES: Record<ActionType, string> = {
  add_goal: '/goals',
  log_transaction: '/transactions',
  view_portfolio: '/portfolio',
  increase_savings: '/goals',
}

const QUICK_STARTS = [
  'How am I doing on my goals?',
  'Where did my money go this month?',
  'What will my wealth look like in 6 months?',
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
          forecast: row.insights?.forecast ?? [],
        })),
      )
      setLoadingHistory(false)
    }

    loadHistory()
    return () => { active = false }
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
          forecast: result.forecast ?? [],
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
      <div className="pointer-events-none absolute inset-0 z-0 bg-[linear-gradient(rgba(212,175,106,0.03)_1px,transparent_1px),linear-gradient(90deg,rgba(212,175,106,0.03)_1px,transparent_1px)] bg-[size:32px_32px]" />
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
        </header>

        <div ref={scrollRef} className="flex-1 space-y-4 overflow-y-auto px-4 py-4">
          {loadingHistory ? (
            <div className="flex h-full flex-col items-center justify-center gap-2 text-[#9A9A9F]">
              <Sparkles className="size-5 animate-pulse" style={{ color: GOLD }} />
              <span className="text-sm">Loading your analytics trajectory...</span>
            </div>
          ) : messages.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center gap-5 px-6 text-center">
              <Sparkles className="size-6" style={{ color: GOLD }} />
              <p className="font-serif text-xl" style={{ color: GOLD }}>MALI Portfolio Intelligence</p>
              <p className="max-w-xs text-sm leading-relaxed text-[#9A9A9F]">
                Ask about future projections to view market scenario modeling.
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
            placeholder="Ask MALI to run financial projections..."
            className="flex-1 rounded-full border border-[#23242b] bg-[#17181D] px-4 py-2.5 text-[15px] text-[#F1EEE6] placeholder-[#6b6b70] outline-none transition focus:border-[#D4AF6A]/60"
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
          @keyframes radar-ping { 0% { transform: scale(1); opacity: 0.6; } 75%, 100% { transform: scale(2.6); opacity: 0; } }
          .message-in { animation: message-in 0.22s ease-out; }
          @keyframes message-in { from { opacity: 0; transform: translateY(4px); } to { opacity: 1; transform: translateY(0); } }
          .dot-bounce { animation: dot-bounce 1.1s ease-in-out infinite; }
          @keyframes dot-bounce { 0%, 80%, 100% { transform: translateY(0); opacity: 0.4; } 40% { transform: translateY(-3px); opacity: 1; } }
        }
      `}</style>
    </div>
  )
}

function EmberField() {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    let width = (canvas.width = canvas.offsetWidth)
    let height = (canvas.height = canvas.offsetHeight)
    const embers = Array.from({ length: 15 }, () => ({
      x: Math.random() * width, y: Math.random() * height, r: 0.8 + Math.random(),
      speed: 0.1 + Math.random() * 0.2, alpha: 0.1 + Math.random() * 0.2,
    }))
    let frame: number
    function tick() {
      ctx.clearRect(0, 0, width, height)
      for (const e of embers) {
        e.y -= e.speed
        if (e.y < -4) { e.y = height + 4; e.x = Math.random() * width }
        ctx.beginPath(); ctx.arc(e.x, e.y, e.r, 0, Math.PI * 2); ctx.fillStyle = `rgba(212,175,106,${e.alpha})`; ctx.fill()
      }
      frame = requestAnimationFrame(tick)
    }
    tick()
    return () => cancelAnimationFrame(frame)
  }, [])
  return <canvas ref={canvasRef} className="pointer-events-none absolute inset-0 z-0 h-full w-full opacity-40" />
}

function Avatar() {
  return (
    <div className="flex size-6 shrink-0 items-center justify-center rounded-full" style={{ backgroundColor: `${GOLD}22` }}>
      <span className="size-1.5 rounded-full" style={{ backgroundColor: GOLD }} />
    </div>
  )
}

// PREMIUM CUSTOM FINANCIAL ANALYTICAL TOOLTIP
function CustomTooltip({ active, payload }: any) {
  if (!active || !payload || !payload.length) return null

  // Find targeted data records
  const data = payload[0].payload as ForecastPoint

  return (
    <div className="rounded-xl border border-[#23242b] bg-[#0E1015]/95 p-3 shadow-xl backdrop-blur-md min-w-[190px]">
      <p className="text-[11px] font-semibold text-[#9A9A9F] uppercase tracking-wider mb-2">{data.month} Forecast</p>
      <div className="space-y-1.5 text-[13px]">
        <div className="flex items-center justify-between gap-4">
          <span className="flex items-center gap-1.5 text-[#9A9A9F]">
            <span className="size-1.5 rounded-full" style={{ backgroundColor: EMERALD }} /> Optimistic
          </span>
          <span className="font-mono font-medium text-[#F1EEE6]">KES {data.optimistic.toLocaleString()}</span>
        </div>
        <div className="flex items-center justify-between gap-4">
          <span className="flex items-center gap-1.5 text-[#9A9A9F]">
            <span className="size-1.5 rounded-full" style={{ backgroundColor: GOLD }} /> Expected
          </span>
          <span className="font-mono font-medium text-[#F1EEE6]">KES {data.expected.toLocaleString()}</span>
        </div>
        <div className="flex items-center justify-between gap-4">
          <span className="flex items-center gap-1.5 text-[#9A9A9F]">
            <span className="size-1.5 rounded-full" style={{ backgroundColor: COPPER }} /> Conservative
          </span>
          <span className="font-mono font-medium text-[#F1EEE6]">KES {data.conservative.toLocaleString()}</span>
        </div>
      </div>
    </div>
  )
}

function MessageBubble({ message }: { message: ChatMessage }) {
  const router = useRouter()
  const isUser = message.role === 'user'

  if (isUser) {
    return (
      <div className="message-in ml-auto max-w-[80%] rounded-2xl rounded-br-sm px-4 py-2.5 text-[15px] leading-relaxed bg-[#D4AF6A] text-[#0B0C0F]">
        {message.content}
      </div>
    )
  }

  return (
    <div className="message-in space-y-3">
      <div className="flex items-end gap-2">
        <Avatar />
        <div className="mr-auto max-w-[85%] rounded-2xl rounded-bl-sm border border-[#23242b] bg-[#17181D] px-4 py-2.5 text-[15px] leading-relaxed text-[#F1EEE6]">
          {message.content}
        </div>
      </div>

      {/* MULTI-SCENARIO FINANCIAL FORECAST GRAPH */}
      {!!message.forecast?.length && (
        <div className="ml-8 mt-1 w-[90%] max-w-lg rounded-2xl border border-[#23242b] bg-[#14151B] p-4 shadow-2xl">
          <div className="mb-4 flex flex-col gap-1.5 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-[13px] font-medium tracking-wide text-[#F1EEE6]">Wealth Trajectory Modeling</p>
            {/* Legend indicators */}
            <div className="flex flex-wrap items-center gap-3 text-[11px] text-[#9A9A9F]">
              <span className="flex items-center gap-1"><span className="size-1.5 rounded-full" style={{ backgroundColor: EMERALD }} /> Optimistic</span>
              <span className="flex items-center gap-1"><span className="size-1.5 rounded-full" style={{ backgroundColor: GOLD }} /> Expected</span>
              <span className="flex items-center gap-1"><span className="size-1.5 rounded-full" style={{ backgroundColor: COPPER }} /> Conservative</span>
            </div>
          </div>
          
          <div className="h-[210px] w-full pr-2">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={message.forecast} margin={{ top: 5, right: 5, left: -20, bottom: 5 }}>
                <CartesianGrid stroke="#1F2026" strokeDasharray="4 4" vertical={false} />
                <XAxis dataKey="month" stroke="#52535A" fontSize={11} tickLine={false} axisLine={false} tickMargin={8} />
                <YAxis 
                  stroke="#52535A" 
                  fontSize={10} 
                  tickLine={false} 
                  axisLine={false}
                  tickFormatter={(val) => val >= 1000000 ? `${(val / 1000000).toFixed(1)}M` : val >= 1000 ? `${(val / 1000).toFixed(0)}k` : val}
                />
                <Tooltip content={<CustomTooltip />} cursor={{ stroke: '#23242b', strokeWidth: 1 }} />
                
                {/* 3 Analytics Trajectory Lines */}
                <Line type="monotone" dataKey="optimistic" stroke={EMERALD} strokeWidth={1.5} dot={false} activeDot={{ r: 4 }} />
                <Line type="monotone" dataKey="expected" stroke={GOLD} strokeWidth={2} dot={false} activeDot={{ r: 5 }} />
                <Line type="monotone" dataKey="conservative" stroke={COPPER} strokeWidth={1.5} strokeDasharray="3 3" dot={false} activeDot={{ r: 4 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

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
            return (
              <button key={i} type="button" onClick={() => router.navigate({ to: ACTION_ROUTES[action.action_type] ?? '/' })} className="inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[13px] transition active:scale-95 hover:bg-white/5" style={{ borderColor: `${GOLD}44`, color: GOLD }}>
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
