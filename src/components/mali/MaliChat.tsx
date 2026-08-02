// File location in your repo: src/components/mali/MaliChat.tsx
// MILIKI AI v2.6 — Context-Aware Intelligence & Email Reporting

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
  Trash2,
  Mail,
  Brain,
  ChevronRight,
  BarChart2,
  ShieldCheck,
} from 'lucide-react'
import {
  LineChart, Line, XAxis, YAxis,
  CartesianGrid, Tooltip, ResponsiveContainer,
} from 'recharts'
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
const NEON_GREEN = '#10B981'
const NEON_ORANGE = '#F97316'

const SEVERITY_COLOR: Record<Severity, string> = {
  info: '#6B98C9',
  warning: '#F97316',
  positive: '#10B981',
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
  { text: 'Where did my money go this month?', icon: TrendingDown },
  { text: 'What will my wealth look like in 6 months?', icon: BarChart2 },
  { text: 'Give me a table breakdown of my active goals.', icon: Target },
]

const CAPABILITIES = [
  { icon: BarChart2, label: 'Cashflow Analysis', desc: 'Live income vs expense diagnostics' },
  { icon: Target, label: 'Goal Intelligence', desc: 'Smart savings path recommendations' },
  { icon: TrendingUp, label: 'Wealth Forecasting', desc: 'Multi-scenario wealth projections' },
  { icon: ShieldCheck, label: 'Financial Health', desc: 'Institutional-grade score analysis' },
]

export function MilikiChat() {
  const router = useRouter()
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [input, setInput] = useState('')
  const [loadingHistory, setLoadingHistory] = useState(true)
  const [sending, setSending] = useState(false)
  const [dispatchingEmail, setDispatchingEmail] = useState(false)
  const [emailStatus, setEmailStatus] = useState<'idle' | 'sent' | 'error'>('idle')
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
        setError('Could not load conversation ledger.')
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

  async function clearHistory() {
    if (!window.confirm("Delete your entire MILIKI AI conversation history?")) return
    setMessages([])
    try {
      const { data: session } = await supabase.auth.getSession()
      if (session?.session?.user?.id) {
        await supabase.from('mali_conversations').delete().eq('user_id', session.session.user.id)
      }
    } catch {
      setError("Failed to clear conversation history.")
    }
  }

  // ── EMAIL REPORT ─ wired to real backend endpoint ────────────
  async function requestEmailReport() {
    if (messages.length === 0) {
      alert("No conversation history to generate a report from.")
      return
    }
    setDispatchingEmail(true)
    setEmailStatus('idle')

    try {
      const { data: sessionData } = await supabase.auth.getSession()
      const token = sessionData.session?.access_token
      if (!token) throw new Error('No active session')

      const res = await fetch('/api/mali/send-report', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
      })

      if (!res.ok) {
        const body = await res.json().catch(() => ({}))
        throw new Error(body.error ?? `Server error (${res.status})`)
      }

      setEmailStatus('sent')
      setTimeout(() => setEmailStatus('idle'), 4000)
    } catch (err: any) {
      setEmailStatus('error')
      setError(`Report failed: ${err.message}`)
      setTimeout(() => setEmailStatus('idle'), 4000)
    } finally {
      setDispatchingEmail(false)
    }
  }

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
      if (!res.ok) throw new Error(`API error (${res.status})`)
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
      setError("MILIKI AI could not reach the wealth engine. Try again in a moment.")
    } finally {
      setSending(false)
    }
  }

  // ── Email button state helpers ───────────────────────────────
  const emailButtonTitle =
    emailStatus === 'sent' ? 'Report sent!' :
    emailStatus === 'error' ? 'Report failed — retry' :
    'Send Wealth Report to Email'

  const emailButtonColor =
    emailStatus === 'sent' ? 'hover:text-[#10B981] text-[#10B981]' :
    emailStatus === 'error' ? 'hover:text-[#F97316] text-[#F97316]' :
    'hover:text-[#10B981] text-[#9A9A9F]'

  return (
    <div className="relative flex h-screen flex-col overflow-hidden bg-[#07080B] font-sans text-[#F1EEE6]">
      <div className="pointer-events-none absolute inset-0 z-0 bg-[radial-gradient(ellipse_80%_80%_at_50%_-20%,rgba(212,175,106,0.12),rgba(255,255,255,0))]" />

      <div className="relative z-10 flex h-full flex-col">

        {/* ── HEADER ─────────────────────────────────── */}
        <header className="flex items-center justify-between border-b border-[#1C1D24] bg-[#0B0C10]/80 px-4 py-3 backdrop-blur-md">
          <div className="flex items-center gap-3">
            <button
              onClick={() => router.history.back()}
              className="flex size-8 items-center justify-center rounded-full text-[#9A9A9F] hover:bg-white/10 transition"
            >
              <ArrowLeft className="size-5" />
            </button>
            <div className="flex items-center gap-2">
              <span className="relative flex size-2.5">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#10B981] opacity-75" />
                <span className="relative inline-flex size-2.5 rounded-full bg-[#10B981]" />
              </span>
              <span className="font-serif text-lg font-semibold tracking-wider text-[#D4AF6A]">
                MILIKI AI{' '}
                <span className="text-[10px] font-mono tracking-normal text-[#10B981] px-1.5 py-0.5 rounded bg-[#10B981]/10 border border-[#10B981]/20">
                  v2.6
                </span>
              </span>
            </div>
          </div>

          <div className="flex items-center gap-1">
            {/* Email report button — now wired to /api/mali/send-report */}
            <button
              onClick={requestEmailReport}
              disabled={dispatchingEmail}
              title={emailButtonTitle}
              className={`flex size-9 items-center justify-center rounded-full hover:bg-[#10B981]/10 transition active:scale-90 ${emailButtonColor} ${dispatchingEmail ? 'opacity-40' : ''}`}
            >
              {dispatchingEmail
                ? <Sparkles className="size-4 animate-spin" />
                : <Mail className="size-4" />
              }
            </button>
            <button
              onClick={clearHistory}
              title="Clear Conversation History"
              className="flex size-9 items-center justify-center rounded-full text-[#9A9A9F] hover:bg-[#F97316]/10 hover:text-[#F97316] transition active:scale-90"
            >
              <Trash2 className="size-4" />
            </button>
          </div>
        </header>

        {/* ── EMAIL STATUS TOAST ──────────────────────── */}
        {emailStatus === 'sent' && (
          <div className="bg-[#10B981]/10 border-b border-[#10B981]/20 px-4 py-1.5 text-center text-[11px] font-mono text-[#10B981]">
            ✓ Your MILIKI AI Wealth Report has been dispatched to your email.
          </div>
        )}

        {/* ── CHAT FEED ──────────────────────────────── */}
        <div ref={scrollRef} className="flex-1 space-y-6 overflow-y-auto px-4 py-6">
          {loadingHistory ? (
            <div className="flex h-full flex-col items-center justify-center gap-2 text-[#9A9A9F]">
              <Sparkles className="size-5 animate-spin text-[#D4AF6A]" />
              <span className="text-sm font-mono">Synchronizing ledger...</span>
            </div>
          ) : messages.length === 0 ? (

            /* ── PREMIUM HOMEPAGE ──────────────────── */
            <div className="flex h-full flex-col items-center justify-start gap-0 pt-6 pb-4">

              {/* Logo + title */}
              <div className="flex flex-col items-center gap-3 mb-8">
                <div className="relative">
                  <div className="p-4 rounded-2xl bg-gradient-to-br from-[#D4AF6A]/20 to-[#D4AF6A]/5 border border-[#D4AF6A]/25 shadow-lg shadow-[#D4AF6A]/10">
                    <Brain className="size-8 text-[#D4AF6A]" />
                  </div>
                  <span className="absolute -top-1 -right-1 flex size-3">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#10B981] opacity-75" />
                    <span className="relative inline-flex size-3 rounded-full bg-[#10B981]" />
                  </span>
                </div>

                <div className="text-center">
                  <p className="font-serif text-2xl font-semibold text-[#D4AF6A] tracking-wide">
                    MILIKI AI
                  </p>
                  <p className="text-xs text-[#9A9A9F] mt-1 max-w-[220px] leading-relaxed">
                    Your personal financial intelligence engine — powered by live data.
                  </p>
                </div>
              </div>

              {/* Capabilities grid */}
              <div className="w-full grid grid-cols-2 gap-2.5 mb-7">
                {CAPABILITIES.map(({ icon: Icon, label, desc }) => (
                  <div
                    key={label}
                    className="rounded-xl border border-[#1C1D24] bg-[#0D0E12] p-3 flex flex-col gap-2"
                  >
                    <div className="flex size-7 items-center justify-center rounded-lg bg-[#D4AF6A]/10 border border-[#D4AF6A]/15">
                      <Icon className="size-3.5 text-[#D4AF6A]" />
                    </div>
                    <div>
                      <p className="text-xs font-semibold text-white">{label}</p>
                      <p className="text-[10px] text-[#9A9A9F] mt-0.5 leading-relaxed">{desc}</p>
                    </div>
                  </div>
                ))}
              </div>

              {/* Divider */}
              <div className="w-full flex items-center gap-3 mb-5">
                <div className="flex-1 h-px bg-[#1C1D24]" />
                <span className="text-[10px] font-mono text-[#555] uppercase tracking-widest">
                  Quick Start
                </span>
                <div className="flex-1 h-px bg-[#1C1D24]" />
              </div>

              {/* Quick start prompts */}
              <div className="flex flex-col gap-2.5 w-full">
                {QUICK_STARTS.map(({ text, icon: Icon }) => (
                  <button
                    key={text}
                    onClick={() => sendMessage(text)}
                    className="w-full flex items-center gap-3 rounded-xl border border-[#1C1D24] bg-[#111218] px-4 py-3 text-left hover:border-[#D4AF6A]/40 hover:bg-[#D4AF6A]/5 transition group"
                  >
                    <div className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-[#D4AF6A]/8 border border-[#D4AF6A]/15 group-hover:bg-[#D4AF6A]/15 transition">
                      <Icon className="size-3.5 text-[#D4AF6A]" />
                    </div>
                    <span className="flex-1 text-xs text-[#9A9A9F] group-hover:text-white transition">
                      {text}
                    </span>
                    <ChevronRight className="size-3.5 text-[#333] group-hover:text-[#D4AF6A] transition" />
                  </button>
                ))}
              </div>

              {/* Footer note */}
              <p className="text-[10px] text-[#333] text-center mt-6 leading-relaxed max-w-[260px]">
                MILIKI AI analyzes your live financial data. All insights are for informational purposes only.
              </p>
            </div>

          ) : (
            messages.map((m) => <MessageBubble key={m.id} message={m} />)
          )}

          {sending && (
            <div className="flex items-end gap-2">
              <Avatar />
              <div className="flex items-center gap-1.5 rounded-2xl rounded-bl-sm border border-[#1C1D24] bg-[#111218] px-4 py-3">
                <span className="size-1.5 rounded-full bg-[#D4AF6A] animate-bounce" />
                <span className="size-1.5 rounded-full bg-[#D4AF6A] animate-bounce [animation-delay:0.15s]" />
                <span className="size-1.5 rounded-full bg-[#D4AF6A] animate-bounce [animation-delay:0.3s]" />
              </div>
            </div>
          )}
        </div>

        {error && (
          <div className="bg-[#F97316]/10 border-t border-[#F97316]/20 px-4 py-1.5 text-center text-[11px] font-mono text-[#F97316]">
            {error}
          </div>
        )}

        {/* ── INPUT BAR ──────────────────────────────── */}
        <form
          onSubmit={(e) => { e.preventDefault(); sendMessage(input) }}
          className="border-t border-[#1C1D24] bg-[#0B0C10] p-3"
        >
          <div className="flex items-center gap-2 rounded-full border border-[#262832] bg-[#12131A] pl-4 pr-1.5 py-1 focus-within:border-[#D4AF6A]/60 focus-within:ring-1 focus-within:ring-[#D4AF6A]/30 transition">
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask MILIKI AI to run financial diagnostics..."
              className="flex-1 bg-transparent text-sm text-[#F1EEE6] placeholder-[#5E606A] outline-none"
            />
            <button
              type="submit"
              disabled={sending || !input.trim()}
              className="flex size-9 items-center justify-center rounded-full bg-[#D4AF6A] text-[#07080B] hover:bg-white transition disabled:opacity-30"
            >
              <Send className="size-4" />
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

// ── Legacy export alias so existing imports don't break ─────────
export { MilikiChat as MaliChat }

function Avatar() {
  return (
    <div className="flex size-7 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#D4AF6A]/20 to-[#D4AF6A]/5 border border-[#D4AF6A]/30 shadow">
      <span className="size-2 rounded-full bg-[#D4AF6A]" />
    </div>
  )
}

function CustomTooltip({ active, payload }: any) {
  if (!active || !payload || !payload.length) return null
  const data = payload[0].payload as ForecastPoint

  return (
    <div className="rounded-xl border border-[#2A2C38] bg-[#0B0C10]/95 p-3 shadow-2xl backdrop-blur-md min-w-[180px] font-sans">
      <p className="text-[10px] font-bold text-[#9A9A9F] uppercase tracking-wider mb-2 border-b border-[#1C1D24] pb-1">
        {data.month} Projection
      </p>
      <div className="space-y-1.5 text-xs">
        <div className="flex items-center justify-between gap-3">
          <span className="flex items-center gap-1.5 text-[#9A9A9F]">
            <span className="size-2 rounded-full bg-[#10B981]" /> Optimistic
          </span>
          <span className="font-mono font-semibold text-white">KES {data.optimistic.toLocaleString()}</span>
        </div>
        <div className="flex items-center justify-between gap-3">
          <span className="flex items-center gap-1.5 text-[#9A9A9F]">
            <span className="size-2 rounded-full bg-[#D4AF6A]" /> Expected
          </span>
          <span className="font-mono font-semibold text-white">KES {data.expected.toLocaleString()}</span>
        </div>
        <div className="flex items-center justify-between gap-3">
          <span className="flex items-center gap-1.5 text-[#9A9A9F]">
            <span className="size-2 rounded-full bg-[#F97316]" /> Base
          </span>
          <span className="font-mono font-semibold text-white">KES {data.conservative.toLocaleString()}</span>
        </div>
      </div>
    </div>
  )
}

function renderFormattedContent(rawText: string) {
  if (!rawText.includes('|')) {
    return rawText.split(/(\*\*.*?\*\*)/g).map((part, i) => {
      if (part.startsWith('**') && part.endsWith('**')) {
        return <strong key={i} className="font-semibold text-white">{part.slice(2, -2)}</strong>
      }
      return part
    })
  }

  const blocks = rawText.split(/(?=\|)/g)
  let insideTableBuffer: string[] = []
  const renderedElements: any[] = []

  blocks.forEach((block, idx) => {
    if (block.trim().startsWith('|') && block.trim().endsWith('|')) {
      insideTableBuffer.push(block.trim())
    } else {
      if (insideTableBuffer.length > 0) {
        renderedElements.push(buildReactTable(insideTableBuffer.join('\n'), idx))
        insideTableBuffer = []
      }
      renderedElements.push(
        <span key={`text-${idx}`} className="whitespace-pre-wrap leading-relaxed">{block}</span>
      )
    }
  })

  if (insideTableBuffer.length > 0) {
    renderedElements.push(buildReactTable(insideTableBuffer.join('\n'), 'last'))
  }

  return renderedElements
}

function buildReactTable(tableString: string, key: any) {
  const lines = tableString.split('\n').filter(l => l.includes('|'))
  if (lines.length < 2) return <span key={key}>{tableString}</span>

  const headers = lines[0].split('|').map(c => c.trim()).filter(Boolean)
  const rows = lines.slice(lines[1].includes('---') ? 2 : 1).map(
    line => line.split('|').map(c => c.trim()).filter(Boolean)
  )

  return (
    <div key={key} className="my-3 overflow-hidden rounded-xl border border-[#232530] bg-[#0D0E12] shadow-xl">
      <div className="bg-[#14151C] px-3 py-1.5 border-b border-[#232530] flex items-center gap-2 text-[10px] font-mono text-[#D4AF6A] uppercase tracking-wider">
        <Sparkles className="size-3" /> Financial Ledger
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse text-xs">
          <thead>
            <tr className="border-b border-[#232530] bg-[#111218] text-[#9A9A9F]">
              {headers.map((h, i) => <th key={i} className="p-2.5 font-medium">{h}</th>)}
            </tr>
          </thead>
          <tbody className="divide-y divide-[#1A1C24] font-mono">
            {rows.map((row, rIdx) => (
              <tr key={rIdx} className="hover:bg-white/[0.02] transition">
                {row.map((cell, cIdx) => (
                  <td key={cIdx} className="p-2.5 text-[#F1EEE6]">{cell}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

function MessageBubble({ message }: { message: ChatMessage }) {
  const router = useRouter()
  const isUser = message.role === 'user'

  if (isUser) {
    return (
      <div className="ml-auto max-w-[82%] rounded-2xl rounded-tr-xs bg-gradient-to-l from-[#D4AF6A] to-[#E3C388] px-4 py-3 text-sm font-medium text-[#07080B] shadow-md">
        {message.content}
      </div>
    )
  }

  return (
    <div className="space-y-3.5 pr-6">
      <div className="flex items-start gap-2.5">
        <Avatar />
        <div className="mr-auto max-w-[90%] rounded-2xl rounded-tl-xs border border-[#1E2029] bg-[#111218]/90 px-4 py-3 text-sm text-[#F1EEE6] shadow-xl">
          {renderFormattedContent(message.content)}
        </div>
      </div>

      {/* Forecast chart */}
      {!!message.forecast?.length && (
        <div className="ml-9 overflow-hidden rounded-2xl border border-[#232530] bg-[#0D0E12] shadow-2xl">
          <div className="border-b border-[#1E2029] bg-[#12131A] px-4 py-2.5 flex items-center justify-between">
            <span className="text-xs font-semibold tracking-wide text-[#F1EEE6]">
              Wealth Forecasting Trajectory
            </span>
            <div className="flex items-center gap-3 text-[10px] font-mono text-[#9A9A9F]">
              <span className="flex items-center gap-1"><span className="size-2 rounded-full bg-[#10B981]" /> Opt</span>
              <span className="flex items-center gap-1"><span className="size-2 rounded-full bg-[#D4AF6A]" /> Exp</span>
              <span className="flex items-center gap-1"><span className="size-2 rounded-full bg-[#F97316]" /> Base</span>
            </div>
          </div>
          <div className="h-52 w-full pt-3 pr-4 pb-1">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={message.forecast}>
                <CartesianGrid stroke="#181A22" vertical={false} />
                <XAxis dataKey="month" stroke="#686A75" fontSize={10} tickLine={false} axisLine={false} />
                <YAxis
                  domain={['auto', 'auto']}
                  stroke="#686A75"
                  fontSize={10}
                  tickLine={false}
                  axisLine={false}
                  tickFormatter={(val) => `KES ${val.toLocaleString()}`}
                />
                <Tooltip content={<CustomTooltip />} />
                <Line type="monotone" dataKey="optimistic" stroke={NEON_GREEN} strokeWidth={2.5} dot={false} />
                <Line type="monotone" dataKey="expected" stroke={GOLD} strokeWidth={2.5} dot={false} />
                <Line type="monotone" dataKey="conservative" stroke={NEON_ORANGE} strokeWidth={2} strokeDasharray="3 3" dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {/* Insight cards */}
      {!!message.insights?.length && (
        <div className="-mx-1 flex gap-2.5 overflow-x-auto px-1 pb-1 pl-9">
          {message.insights.map((insight, i) => {
            const Icon = INSIGHT_ICON[insight.type] ?? Lightbulb
            const color = SEVERITY_COLOR[insight.severity] ?? SEVERITY_COLOR.info
            return (
              <div key={i} className="relative w-48 shrink-0 rounded-xl border border-[#1E2029] bg-[#111218] p-3 shadow-lg">
                <span className="absolute left-0 top-0 h-full w-1 rounded-l-xl" style={{ backgroundColor: color }} />
                <Icon className="mb-2 size-4" style={{ color }} />
                <p className="text-xs font-semibold text-white">{insight.title}</p>
                <p className="mt-1 line-clamp-2 text-[11px] text-[#9A9A9F]">{insight.detail}</p>
              </div>
            )
          })}
        </div>
      )}

      {/* Action chips */}
      {!!message.suggestedActions?.length && (
        <div className="flex flex-wrap gap-2 pl-9">
          {message.suggestedActions.map((action, i) => {
            const Icon = ACTION_ICON[action.action_type] ?? Sparkles
            return (
              <button
                key={i}
                onClick={() => router.navigate({ to: ACTION_ROUTES[action.action_type] ?? '/' })}
                className="inline-flex items-center gap-1.5 rounded-full border border-[#D4AF6A]/30 bg-[#D4AF6A]/5 px-3 py-1.5 text-xs font-medium text-[#D4AF6A] hover:bg-[#D4AF6A]/15 hover:border-[#D4AF6A] transition active:scale-95"
              >
                <Icon className="size-3" />
                {action.label}
              </button>
            )
          })}
        </div>
      )}
    </div>
  )
}
