// File location in your repo: src/components/mali/MaliChat.tsx
// MILIKI AI v2027.1 — Context-Aware Intelligence & Email Reporting
// Theme: light (day) + dark (night) via useTheme()

import { useEffect, useRef, useState } from 'react'
import { useRouter } from '@tanstack/react-router'
import {
  ArrowLeft, Lightbulb, PiggyBank, Send, Sparkles,
  Target, TrendingDown, TrendingUp, Trophy, Wallet,
  Trash2, Mail, Brain, ChevronRight, BarChart2, ShieldCheck,
} from 'lucide-react'
import {
  LineChart, Line, XAxis, YAxis,
  CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, Legend,
} from 'recharts'
import { supabase } from '@/integrations/supabase/client'
import { useTheme } from '@/hooks/useTheme'

type InsightType = 'spending_alert' | 'goal_progress' | 'recommendation' | 'milestone'
type Severity    = 'info' | 'warning' | 'positive'
type ActionType  = 'add_goal' | 'log_transaction' | 'view_portfolio' | 'increase_savings'

interface Insight {
  type: InsightType; title: string; detail: string; severity: Severity
}
interface SuggestedAction {
  label: string; action_type: ActionType
}
interface ForecastPoint {
  month: string; expected: number; conservative: number; optimistic: number
}
interface ChatMessage {
  id: string; role: 'user' | 'assistant'; content: string
  insights?: Insight[]; suggestedActions?: SuggestedAction[]; forecast?: ForecastPoint[]; pie?: { name: string; value: number }[]
}

// ── Fixed accent colours that work on both themes ──────────────────────────
const NEON_GREEN  = '#10B981'
const NEON_ORANGE = '#F97316'

const SEVERITY_COLOR: Record<Severity, string> = {
  info: '#6B98C9', warning: '#F97316', positive: '#10B981',
}
const INSIGHT_ICON: Record<InsightType, typeof Lightbulb> = {
  spending_alert: TrendingDown, goal_progress: Target, recommendation: Lightbulb, milestone: Trophy,
}
const ACTION_ICON: Record<ActionType, typeof Wallet> = {
  add_goal: Target, log_transaction: Wallet, view_portfolio: TrendingUp, increase_savings: PiggyBank,
}
const ACTION_ROUTES: Record<ActionType, string> = {
  add_goal: '/goals', log_transaction: '/transactions',
  view_portfolio: '/portfolio', increase_savings: '/goals',
}

const QUICK_STARTS = [
  { text: 'Where did my money go this month?',        icon: TrendingDown },
  { text: 'What will my wealth look like in 6 months?', icon: BarChart2 },
  { text: 'Give me a table breakdown of my active goals.', icon: Target },
]
const CAPABILITIES = [
  { icon: BarChart2,   label: 'Cashflow Analysis',  desc: 'Live income vs expense diagnostics' },
  { icon: Target,      label: 'Goal Intelligence',   desc: 'Smart savings path recommendations' },
  { icon: TrendingUp,  label: 'Wealth Forecasting',  desc: 'Multi-scenario wealth projections' },
  { icon: ShieldCheck, label: 'Financial Health',    desc: 'Institutional-grade score analysis' },
]

// ── Theme-aware colour palette hook ───────────────────────────────────────
function useColors() {
  const theme = useTheme()
  const d = theme.mode === 'day'
  return {
    isDay: d,
    // Chart gold line – brighter in night, richer in day
    gold:               d ? '#B8941A' : '#D4AF6A',
    // Page / layout
    pageBg:             d ? '#EDE0C4' : '#07080B',
    radialGlow:         d
      ? 'radial-gradient(ellipse 80% 80% at 50% -20%, rgba(139,105,20,0.09), transparent)'
      : 'radial-gradient(ellipse 80% 80% at 50% -20%, rgba(212,175,106,0.12), transparent)',
    // Header
    headerBg:           d ? 'rgba(237,224,196,0.96)' : 'rgba(11,12,16,0.80)',
    headerBorder:       d ? 'rgba(168,134,12,0.22)'  : '#1C1D24',
    headerIconColor:    d ? '#6B5A2A' : '#9A9A9F',
    headerIconHoverBg:  d ? 'rgba(139,105,20,0.10)' : 'rgba(255,255,255,0.10)',
    // Typography
    textPrimary:        d ? '#1A1400' : '#F1EEE6',
    textBold:           d ? '#1A1400' : '#FFFFFF',
    textMuted:          d ? '#6B5A2A' : '#9A9A9F',
    textFaint:          d ? '#9A8250' : '#555555',
    // Gold accents
    goldAccent:         d ? '#8B6914' : '#D4AF6A',
    goldFaint:          d ? 'rgba(139,105,20,0.09)' : 'rgba(212,175,106,0.08)',
    goldBorder:         d ? 'rgba(139,105,20,0.22)' : 'rgba(212,175,106,0.30)',
    goldIconBg:         d ? 'rgba(139,105,20,0.10)' : 'rgba(212,175,106,0.10)',
    goldIconBorder:     d ? 'rgba(139,105,20,0.15)' : 'rgba(212,175,106,0.15)',
    // Cards / surfaces
    cardBg:             d ? '#FBF6E9' : '#0D0E12',
    cardBorder:         d ? 'rgba(168,134,12,0.18)' : '#1C1D24',
    // Chat bubbles
    botBubbleBg:        d ? '#FBF6E9' : 'rgba(17,18,24,0.90)',
    botBubbleBorder:    d ? 'rgba(168,134,12,0.15)' : '#1E2029',
    userBubbleFrom:     d ? '#C9A227' : '#D4AF6A',
    userBubbleTo:       d ? '#8B6914' : '#E3C388',
    userBubbleText:     d ? '#FFFCEC' : '#07080B',
    // Input bar
    inputBarBg:         d ? '#E2D0A0' : '#0B0C10',
    inputBarBorder:     d ? 'rgba(168,134,12,0.20)' : '#1C1D24',
    inputFieldBg:       d ? '#F5ECD7' : '#12131A',
    inputFieldBorder:   d ? 'rgba(139,105,20,0.28)' : '#262832',
    inputFocusBorder:   d ? 'rgba(139,105,20,0.65)' : 'rgba(212,175,106,0.60)',
    inputFocusRing:     d ? 'rgba(139,105,20,0.12)' : 'rgba(212,175,106,0.30)',
    inputPlaceholder:   d ? '#9A8250' : '#5E606A',
    sendBtnBg:          d ? '#8B6914' : '#D4AF6A',
    sendBtnText:        d ? '#FFFCEC' : '#07080B',
    // Dividers
    divider:            d ? 'rgba(168,134,12,0.18)' : '#1C1D24',
    dividerLabel:       d ? '#9A8250' : '#555555',
    // Insight / action chips
    chipBorder:         d ? 'rgba(139,105,20,0.30)' : 'rgba(212,175,106,0.30)',
    chipBg:             d ? 'rgba(139,105,20,0.06)' : 'rgba(212,175,106,0.05)',
    chipText:           d ? '#8B6914' : '#D4AF6A',
    chipHoverBg:        d ? 'rgba(139,105,20,0.14)' : 'rgba(212,175,106,0.15)',
    // Forecast chart
    chartBg:            d ? '#F5ECD7' : '#0D0E12',
    chartBorder:        d ? 'rgba(168,134,12,0.18)' : '#232530',
    chartHeaderBg:      d ? '#EDE0C4' : '#14151C',
    chartHeaderBorder:  d ? 'rgba(168,134,12,0.18)' : '#232530',
    chartGrid:          d ? 'rgba(168,134,12,0.09)' : '#181A22',
    chartAxis:          d ? '#9A8250' : '#686A75',
    chartLegendText:    d ? '#6B5A2A' : '#9A9A9F',
    // Insight cards
    insightCardBg:      d ? '#FBF6E9' : '#111218',
    insightCardBdr:     d ? 'rgba(168,134,12,0.18)' : '#1E2029',
    insightTitle:       d ? '#1A1400' : '#FFFFFF',
    insightDetail:      d ? '#6B5A2A' : '#9A9A9F',
    // Table
    tableBg:            d ? '#FBF6E9' : '#0D0E12',
    tableBorder:        d ? 'rgba(168,134,12,0.18)' : '#232530',
    tableHeaderBg:      d ? '#F5ECD7' : '#111218',
    tableHeaderBorder:  d ? 'rgba(168,134,12,0.18)' : '#232530',
    tableHeaderTitleBg: d ? '#EDE0C4' : '#14151C',
    tableHeaderText:    d ? '#6B5A2A' : '#9A9A9F',
    tableRowText:       d ? '#1A1400' : '#F1EEE6',
    tableRowDivider:    d ? 'rgba(168,134,12,0.12)' : '#1A1C24',
    // Thinking indicator
    thinkingBubbleBg:   d ? '#FBF6E9' : '#111218',
    thinkingBubbleBdr:  d ? 'rgba(168,134,12,0.18)' : '#1C1D24',
    // Avatar
    avatarOuterBg:      d ? 'rgba(139,105,20,0.12)' : 'rgba(212,175,106,0.20)',
    avatarOuterBorder:  d ? 'rgba(139,105,20,0.22)' : 'rgba(212,175,106,0.30)',
    // Toasts
    toastSuccessBg:     d ? 'rgba(16,185,129,0.08)' : 'rgba(16,185,129,0.10)',
    toastSuccessBrd:    d ? 'rgba(16,185,129,0.18)' : 'rgba(16,185,129,0.20)',
    toastErrBg:         d ? 'rgba(249,115,22,0.08)' : 'rgba(249,115,22,0.10)',
    toastErrBrd:        d ? 'rgba(249,115,22,0.18)' : 'rgba(249,115,22,0.20)',
    // Brain hero
    brainBg:            d ? 'rgba(139,105,20,0.10)' : 'rgba(212,175,106,0.20)',
    brainBorder:        d ? 'rgba(139,105,20,0.20)' : 'rgba(212,175,106,0.25)',
    brainGlow:          d ? 'rgba(139,105,20,0.10)' : 'rgba(212,175,106,0.10)',
    // Capability grid
    capCardBg:          d ? '#FBF6E9' : '#0D0E12',
    capCardBorder:      d ? 'rgba(168,134,12,0.18)' : '#1C1D24',
    // Quick-start prompts
    promptBg:           d ? '#FBF6E9' : '#111218',
    promptBorder:       d ? 'rgba(168,134,12,0.18)' : '#1C1D24',
    promptHoverBorder:  d ? 'rgba(139,105,20,0.50)' : 'rgba(212,175,106,0.40)',
    promptHoverBg:      d ? 'rgba(139,105,20,0.06)' : 'rgba(212,175,106,0.05)',
    promptText:         d ? '#6B5A2A' : '#9A9A9F',
    promptArrow:        d ? 'rgba(139,105,20,0.30)' : '#333333',
    // Footer disclaimer
    footerText:         d ? 'rgba(107,90,42,0.45)' : '#333333',
  }
}

// ── Tooltip for the Recharts forecast chart ────────────────────────────────
function CustomTooltip({ active, payload }: any) {
  const c = useColors()
  if (!active || !payload?.length) return null
  const data = payload[0].payload as ForecastPoint
  return (
    <div style={{
      borderRadius: 12,
      border: `1px solid ${c.tableBorder}`,
      background: c.tableBg,
      padding: '12px',
      boxShadow: '0 8px 32px rgba(0,0,0,0.18)',
      minWidth: 180,
      fontFamily: 'Inter, sans-serif',
    }}>
      <p style={{
        fontSize: 10, fontWeight: 700, color: c.tableHeaderText,
        textTransform: 'uppercase', letterSpacing: '0.1em',
        marginBottom: 8, borderBottom: `1px solid ${c.tableRowDivider}`, paddingBottom: 4,
      }}>
        {data.month} Projection
      </p>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
        {[
          { label: 'Optimistic', color: NEON_GREEN,  val: data.optimistic },
          { label: 'Expected',   color: c.gold,       val: data.expected },
          { label: 'Base',       color: NEON_ORANGE,  val: data.conservative },
        ].map(({ label, color, val }) => (
          <div key={label} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
            <span style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 11, color: c.tableHeaderText }}>
              <span style={{ width: 7, height: 7, borderRadius: '50%', background: color, flexShrink: 0 }} />
              {label}
            </span>
            <span style={{ fontSize: 11, fontWeight: 600, fontFamily: 'monospace', color: c.textPrimary }}>
              KES {val.toLocaleString()}
            </span>
          </div>
        ))}
      </div>
    </div>
  )
}

// ── Avatar dot ─────────────────────────────────────────────────────────────
function Avatar() {
  const c = useColors()
  return (
    <div style={{
      width: 28, height: 28, flexShrink: 0,
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      borderRadius: '50%',
      background: c.avatarOuterBg,
      border: `1px solid ${c.avatarOuterBorder}`,
      boxShadow: '0 2px 8px rgba(0,0,0,0.08)',
    }}>
      <span style={{ width: 8, height: 8, borderRadius: '50%', background: c.goldAccent }} />
    </div>
  )
}

// ── Markdown-lite + table renderer ────────────────────────────────────────
function renderFormattedContent(rawText: string, c: ReturnType<typeof useColors>) {
  if (!rawText.includes('|')) {
    return rawText.split(/(\*\*.*?\*\*)/g).map((part, i) => {
      if (part.startsWith('**') && part.endsWith('**')) {
        return (
          <strong key={i} style={{ fontWeight: 600, color: c.textBold }}>
            {part.slice(2, -2)}
          </strong>
        )
      }
      return part
    })
  }

  const blocks = rawText.split(/(?=\|)/g)
  let buf: string[] = []
  const els: any[] = []

  blocks.forEach((block, idx) => {
    if (block.trim().startsWith('|') && block.trim().endsWith('|')) {
      buf.push(block.trim())
    } else {
      if (buf.length) { els.push(buildReactTable(buf.join('\n'), idx, c)); buf = [] }
      els.push(<span key={`t-${idx}`} style={{ whiteSpace: 'pre-wrap', lineHeight: 1.65 }}>{block}</span>)
    }
  })
  if (buf.length) els.push(buildReactTable(buf.join('\n'), 'last', c))
  return els
}

function buildReactTable(tableString: string, key: any, c: ReturnType<typeof useColors>) {
  const lines = tableString.split('\n').filter(l => l.includes('|'))
  if (lines.length < 2) return <span key={key}>{tableString}</span>

  const headers = lines[0].split('|').map(x => x.trim()).filter(Boolean)
  const rows = lines.slice(lines[1].includes('---') ? 2 : 1)
    .map(line => line.split('|').map(x => x.trim()).filter(Boolean))

  return (
    <div key={key} style={{
      margin: '12px 0', borderRadius: 12,
      border: `1px solid ${c.tableBorder}`,
      background: c.tableBg,
      overflow: 'hidden', boxShadow: '0 4px 16px rgba(0,0,0,0.08)',
    }}>
      <div style={{
        background: c.tableHeaderTitleBg,
        padding: '6px 12px',
        borderBottom: `1px solid ${c.tableHeaderBorder}`,
        display: 'flex', alignItems: 'center', gap: 7,
        fontSize: 10, fontFamily: 'monospace',
        color: c.goldAccent, textTransform: 'uppercase', letterSpacing: '0.12em',
      }}>
        <Sparkles size={12} /> Financial Ledger
      </div>
      <div style={{ overflowX: 'auto' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12 }}>
          <thead>
            <tr style={{ borderBottom: `1px solid ${c.tableHeaderBorder}`, background: c.tableHeaderBg }}>
              {headers.map((h, i) => (
                <th key={i} style={{ padding: '8px 10px', textAlign: 'left', fontWeight: 500, color: c.tableHeaderText }}>
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row, rIdx) => (
              <tr key={rIdx} style={{ borderBottom: `1px solid ${c.tableRowDivider}` }}>
                {row.map((cell, cIdx) => (
                  <td key={cIdx} style={{ padding: '8px 10px', color: c.tableRowText, fontFamily: 'monospace' }}>
                    {cell}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

// ── Single message bubble ──────────────────────────────────────────────────
function MessageBubble({ message }: { message: ChatMessage }) {
  const router = useRouter()
  const c = useColors()
  const isUser = message.role === 'user'

  if (isUser) {
    return (
      <div style={{
        marginLeft: 'auto', maxWidth: '82%',
        borderRadius: '16px 3px 16px 16px',
        background: `linear-gradient(135deg, ${c.userBubbleFrom}, ${c.userBubbleTo})`,
        padding: '10px 14px',
        fontSize: 13.5, fontWeight: 500, lineHeight: 1.55,
        color: c.userBubbleText,
        boxShadow: '0 2px 12px rgba(0,0,0,0.12)',
        wordBreak: 'break-word',
      }}>
        {message.content}
      </div>
    )
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12, paddingRight: 20 }}>
      {/* Bot bubble */}
      <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10 }}>
        <Avatar />
        <div style={{
          maxWidth: '90%',
          borderRadius: '3px 16px 16px 16px',
          border: `1px solid ${c.botBubbleBorder}`,
          background: c.botBubbleBg,
          padding: '10px 14px',
          fontSize: 13.5, lineHeight: 1.68,
          color: c.textPrimary,
          boxShadow: '0 2px 16px rgba(0,0,0,0.08)',
          wordBreak: 'break-word',
        }}>
          {renderFormattedContent(message.content, c)}
        </div>
      </div>

      {/* Forecast chart */}
      {!!message.forecast?.length && (
        <div style={{
          marginLeft: 38, borderRadius: 16,
          border: `1px solid ${c.chartBorder}`,
          background: c.chartBg,
          overflow: 'hidden',
          boxShadow: '0 4px 24px rgba(0,0,0,0.10)',
        }}>
          <div style={{
            borderBottom: `1px solid ${c.chartHeaderBorder}`,
            background: c.chartHeaderBg,
            padding: '10px 14px',
            display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          }}>
            <span style={{ fontSize: 11.5, fontWeight: 600, color: c.textPrimary, letterSpacing: '0.02em' }}>
              Wealth Forecasting Trajectory
            </span>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: 10, fontFamily: 'monospace', color: c.chartLegendText }}>
              {[['Opt', NEON_GREEN], ['Exp', c.gold], ['Base', NEON_ORANGE]].map(([label, color]) => (
                <span key={label} style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                  <span style={{ width: 7, height: 7, borderRadius: '50%', background: color as string }} />
                  {label}
                </span>
              ))}
            </div>
          </div>
          <div style={{ height: 200, width: '100%', paddingTop: 12, paddingRight: 16, paddingBottom: 4 }}>
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={message.forecast}>
                <CartesianGrid stroke={c.chartGrid} vertical={false} />
                <XAxis dataKey="month" stroke={c.chartAxis} fontSize={10} tickLine={false} axisLine={false} />
                <YAxis
                  domain={['auto', 'auto']}
                  stroke={c.chartAxis} fontSize={10} tickLine={false} axisLine={false}
                  tickFormatter={(v) => `KES ${v.toLocaleString()}`}
                />
                <Tooltip content={<CustomTooltip />} />
                <Line type="monotone" dataKey="optimistic"   stroke={NEON_GREEN}  strokeWidth={2.5} dot={false} />
                <Line type="monotone" dataKey="expected"     stroke={c.gold}       strokeWidth={2.5} dot={false} />
                <Line type="monotone" dataKey="conservative" stroke={NEON_ORANGE}  strokeWidth={2}   dot={false} strokeDasharray="3 3" />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {/* Insight cards */}
        {!!message.pie?.length && (
          <div style={{ marginTop: 10, border: `1px solid ${c.chartBorder}`, background: c.chartBg, borderRadius: 16, padding: 10, height: 250 }}>
            <p style={{ fontSize: 12, fontWeight: 700, color: c.tableRowText }}>Spending this month (KES)</p>
            <ResponsiveContainer width="100%" height="90%">
              <PieChart>
                <Pie data={message.pie} dataKey="value" nameKey="name" innerRadius={45} outerRadius={75} paddingAngle={2}>
                  {message.pie.map((p, i) => <Cell key={p.name} fill={['#B08C14', '#12835C', '#6A4AA8', '#A83A4A', '#24628F', '#8C8C8C'][i % 6]} />)}
                </Pie>
                <Tooltip formatter={(v: number) => `KES ${Math.round(v).toLocaleString()}`} />
                <Legend wrapperStyle={{ fontSize: 11 }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        )}
      {!!message.insights?.length && (
        <div style={{ marginLeft: 38, display: 'flex', gap: 10, overflowX: 'auto', paddingBottom: 4 }}>
          {message.insights.map((insight, i) => {
            const Icon  = INSIGHT_ICON[insight.type] ?? Lightbulb
            const color = SEVERITY_COLOR[insight.severity] ?? SEVERITY_COLOR.info
            return (
              <div key={i} style={{
                position: 'relative', width: 192, flexShrink: 0,
                borderRadius: 12, border: `1px solid ${c.insightCardBdr}`,
                background: c.insightCardBg, padding: '10px 12px',
                boxShadow: '0 2px 12px rgba(0,0,0,0.07)',
              }}>
                <span style={{
                  position: 'absolute', left: 0, top: 0, bottom: 0, width: 4,
                  borderRadius: '12px 0 0 12px', background: color,
                }} />
                <Icon size={15} style={{ color, marginBottom: 8 }} />
                <p style={{ fontSize: 11.5, fontWeight: 600, color: c.insightTitle, margin: '0 0 4px' }}>{insight.title}</p>
                <p style={{ fontSize: 10.5, color: c.insightDetail, lineHeight: 1.5, margin: 0, WebkitLineClamp: 2, overflow: 'hidden', display: '-webkit-box', WebkitBoxOrient: 'vertical' }}>
                  {insight.detail}
                </p>
              </div>
            )
          })}
        </div>
      )}

      {/* Action chips */}
      {!!message.suggestedActions?.length && (
        <div style={{ marginLeft: 38, display: 'flex', flexWrap: 'wrap', gap: 8 }}>
          {message.suggestedActions.map((action, i) => {
            const Icon = ACTION_ICON[action.action_type] ?? Sparkles
            return (
              <button
                key={i}
                onClick={() => router.navigate({ to: ACTION_ROUTES[action.action_type] ?? '/' })}
                style={{
                  display: 'inline-flex', alignItems: 'center', gap: 6,
                  borderRadius: 999, border: `1px solid ${c.chipBorder}`,
                  background: c.chipBg, padding: '6px 12px',
                  fontSize: 11.5, fontWeight: 500, color: c.chipText,
                  cursor: 'pointer', fontFamily: 'Inter, sans-serif',
                  transition: 'all 0.15s',
                }}
              >
                <Icon size={12} />
                {action.label}
              </button>
            )
          })}
        </div>
      )}
    </div>
  )
}

// ═══════════════════════════════════════════════════════════════════════════
export function MilikiChat() {
  const router = useRouter()
  const c = useColors()

  const [messages,          setMessages]          = useState<ChatMessage[]>([])
  const [input,             setInput]             = useState('')
  const [loadingHistory,    setLoadingHistory]    = useState(true)
  const [sending,           setSending]           = useState(false)
  const [dispatchingEmail,  setDispatchingEmail]  = useState(false)
  const [emailStatus,       setEmailStatus]       = useState<'idle'|'sent'|'error'>('idle')
  const [error,             setError]             = useState<string|null>(null)
  const scrollRef = useRef<HTMLDivElement>(null)

  // ── Load history ────────────────────────────────────────────────────────
  useEffect(() => {
    let active = true
    async function loadHistory() {
      const { data, error: fetchError } = await supabase
        .from('mali_conversations')
        .select('id, role, content, insights, created_at')
        .order('created_at', { ascending: true })
        .limit(50)

      if (!active) return
      if (fetchError) { setError('Could not load conversation ledger.'); setLoadingHistory(false); return }

      setMessages((data ?? []).map((row: any) => ({
        id: row.id, role: row.role, content: row.content,
        insights:         row.insights?.insights        ?? [],
        suggestedActions: row.insights?.suggested_actions ?? [],
        forecast:         row.insights?.forecast          ?? [],
          pie:              row.insights?.pie ?? [],
      })))
      setLoadingHistory(false)
    }
    loadHistory()
    return () => { active = false }
  }, [])

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' })
  }, [messages, sending])

  // ── Clear history ───────────────────────────────────────────────────────
  async function clearHistory() {
    if (!window.confirm('Delete your entire MILIKI AI conversation history?')) return
    setMessages([])
    try {
      const { data: session } = await supabase.auth.getSession()
      if (session?.session?.user?.id) {
        await supabase.from('mali_conversations').delete().eq('user_id', session.session.user.id)
      }
    } catch { setError('Failed to clear conversation history.') }
  }

  // ── Email report ────────────────────────────────────────────────────────
  async function requestEmailReport() {
    if (messages.length === 0) { alert('No conversation history to generate a report from.'); return }
    setDispatchingEmail(true); setEmailStatus('idle')
    try {
      const { data: sessionData } = await supabase.auth.getSession()
      const token = sessionData.session?.access_token
      if (!token) throw new Error('No active session')

      const res = await fetch('/api/mali/send-report', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      })
      if (!res.ok) {
        const body = await res.json().catch(() => ({}))
        throw new Error(body.error ?? `Server error (${res.status})`)
      }
      setEmailStatus('sent'); setTimeout(() => setEmailStatus('idle'), 4000)
    } catch (err: any) {
      setEmailStatus('error'); setError(`Report failed: ${err.message}`)
      setTimeout(() => setEmailStatus('idle'), 4000)
    } finally { setDispatchingEmail(false) }
  }

  // ── Send message ────────────────────────────────────────────────────────
  async function sendMessage(text: string) {
    const trimmed = text.trim()
    if (!trimmed || sending) return
    setInput(''); setError(null)
    setMessages(prev => [...prev, { id: crypto.randomUUID(), role: 'user', content: trimmed }])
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

      setMessages(prev => [...prev, {
        id:               crypto.randomUUID(),
        role:             'assistant',
        content:          result.reply,
        insights:         result.insights         ?? [],
        suggestedActions: result.suggested_actions ?? [],
        forecast:         result.forecast          ?? [],
        pie:              result.pie ?? [],
      }])
    } catch {
      setError('MILIKI AI could not reach the wealth engine. Try again in a moment.')
    } finally { setSending(false) }
  }

  // ── Email button state ──────────────────────────────────────────────────
  const emailColor =
    emailStatus === 'sent'  ? NEON_GREEN  :
    emailStatus === 'error' ? NEON_ORANGE :
    c.headerIconColor

  // ── Render ──────────────────────────────────────────────────────────────
  return (
    <div style={{
      position: 'relative', display: 'flex', flexDirection: 'column',
      height: '100dvh', overflow: 'hidden',
      background: c.pageBg, fontFamily: 'Inter, sans-serif',
      color: c.textPrimary,
    }}>
      {/* Radial glow overlay */}
      <div style={{
        pointerEvents: 'none', position: 'absolute', inset: 0, zIndex: 0,
        background: c.radialGlow,
      }} />

      <div style={{ position: 'relative', zIndex: 1, display: 'flex', flexDirection: 'column', height: '100%' }}>

        {/* ── HEADER ──────────────────────────────────────────────────── */}
        <header style={{
          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          borderBottom: `1px solid ${c.headerBorder}`,
          background: c.headerBg,
          padding: '10px 14px',
          backdropFilter: 'blur(14px)', WebkitBackdropFilter: 'blur(14px)',
          flexShrink: 0,
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <button
              onClick={() => router.history.back()}
              style={{
                width: 32, height: 32, borderRadius: '50%', border: 'none',
                background: 'transparent', cursor: 'pointer',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                color: c.headerIconColor,
              }}
            >
              <ArrowLeft size={18} />
            </button>

            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <span style={{ position: 'relative', display: 'flex', width: 10, height: 10 }}>
                <span style={{
                  position: 'absolute', inset: 0, borderRadius: '50%',
                  background: NEON_GREEN, opacity: 0.75,
                  animation: 'ping 1s cubic-bezier(0,0,0.2,1) infinite',
                }} />
                <span style={{ width: 10, height: 10, borderRadius: '50%', background: NEON_GREEN, flexShrink: 0 }} />
              </span>
              <span style={{
                fontFamily: 'Playfair Display, serif',
                fontSize: 17, fontWeight: 700, letterSpacing: '0.05em',
                color: c.goldAccent,
              }}>
                MILIKI AI{' '}
                <span style={{
                  fontSize: 10, fontFamily: 'monospace', letterSpacing: '0.02em',
                  color: NEON_GREEN,
                  padding: '2px 6px', borderRadius: 4,
                  background: 'rgba(16,185,129,0.10)',
                  border: '1px solid rgba(16,185,129,0.20)',
                }}>
                  v2027.1
                </span>
              </span>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
            <button
              onClick={requestEmailReport}
              disabled={dispatchingEmail}
              title={emailStatus === 'sent' ? 'Report sent!' : emailStatus === 'error' ? 'Report failed — retry' : 'Send Wealth Report to Email'}
              style={{
                width: 34, height: 34, borderRadius: '50%', border: 'none',
                background: 'transparent', cursor: dispatchingEmail ? 'not-allowed' : 'pointer',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                color: emailColor, opacity: dispatchingEmail ? 0.4 : 1,
                transition: 'all 0.15s',
              }}
            >
              {dispatchingEmail
                ? <Sparkles size={15} style={{ animation: 'spin 1s linear infinite' }} />
                : <Mail size={15} />
              }
            </button>
            <button
              onClick={clearHistory}
              title="Clear Conversation History"
              style={{
                width: 34, height: 34, borderRadius: '50%', border: 'none',
                background: 'transparent', cursor: 'pointer',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                color: c.headerIconColor, transition: 'all 0.15s',
              }}
            >
              <Trash2 size={15} />
            </button>
          </div>
        </header>

        {/* ── EMAIL STATUS TOAST ──────────────────────────────────────── */}
        {emailStatus === 'sent' && (
          <div style={{
            background: c.toastSuccessBg, borderBottom: `1px solid ${c.toastSuccessBrd}`,
            padding: '6px 16px', textAlign: 'center',
            fontSize: 11, fontFamily: 'monospace', color: NEON_GREEN,
            flexShrink: 0,
          }}>
            ✓ Your MILIKI AI Wealth Report has been dispatched to your email.
          </div>
        )}

        {/* ── CHAT FEED ───────────────────────────────────────────────── */}
        <div
          ref={scrollRef}
          style={{
            flex: 1, overflowY: 'auto', padding: '20px 14px',
            display: 'flex', flexDirection: 'column', gap: 20,
          }}
        >
          {loadingHistory ? (
            <div style={{
              display: 'flex', flexDirection: 'column', alignItems: 'center',
              justifyContent: 'center', height: '100%', gap: 8, color: c.textMuted,
            }}>
              <Sparkles size={18} style={{ color: c.goldAccent, animation: 'spin 1s linear infinite' }} />
              <span style={{ fontSize: 12, fontFamily: 'monospace' }}>Synchronizing ledger...</span>
            </div>

          ) : messages.length === 0 ? (

            /* ── PREMIUM HOMEPAGE ───────────────────────────────────── */
            <div style={{
              display: 'flex', flexDirection: 'column', alignItems: 'center',
              paddingTop: 20, paddingBottom: 16, gap: 0,
            }}>

              {/* Brain hero */}
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12, marginBottom: 28 }}>
                <div style={{ position: 'relative' }}>
                  <div style={{
                    padding: 16, borderRadius: 18,
                    background: c.brainBg,
                    border: `1px solid ${c.brainBorder}`,
                    boxShadow: `0 8px 32px ${c.brainGlow}`,
                  }}>
                    <Brain size={32} style={{ color: c.goldAccent }} />
                  </div>
                  <span style={{
                    position: 'absolute', top: -4, right: -4,
                    display: 'flex', width: 12, height: 12,
                  }}>
                    <span style={{
                      position: 'absolute', inset: 0, borderRadius: '50%',
                      background: NEON_GREEN, opacity: 0.75,
                      animation: 'ping 1s cubic-bezier(0,0,0.2,1) infinite',
                    }} />
                    <span style={{ width: 12, height: 12, borderRadius: '50%', background: NEON_GREEN }} />
                  </span>
                </div>

                <div style={{ textAlign: 'center' }}>
                  <p style={{
                    fontFamily: 'Playfair Display, serif',
                    fontSize: 22, fontWeight: 700, color: c.goldAccent,
                    letterSpacing: '0.05em', margin: '0 0 4px',
                  }}>
                    MILIKI AI
                  </p>
                  <p style={{
                    fontSize: 12, color: c.textMuted, margin: 0,
                    maxWidth: 220, lineHeight: 1.6,
                  }}>
                    Your personal financial intelligence engine — powered by live data.
                  </p>
                </div>
              </div>

              {/* Capabilities grid */}
              <div style={{
                width: '100%', display: 'grid', gridTemplateColumns: '1fr 1fr',
                gap: 10, marginBottom: 24,
              }}>
                {CAPABILITIES.map(({ icon: Icon, label, desc }) => (
                  <div key={label} style={{
                    borderRadius: 12, border: `1px solid ${c.capCardBorder}`,
                    background: c.capCardBg, padding: '12px',
                    display: 'flex', flexDirection: 'column', gap: 8,
                    boxShadow: '0 2px 12px rgba(0,0,0,0.06)',
                  }}>
                    <div style={{
                      width: 28, height: 28, borderRadius: 8,
                      background: c.goldIconBg, border: `1px solid ${c.goldIconBorder}`,
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                    }}>
                      <Icon size={14} style={{ color: c.goldAccent }} />
                    </div>
                    <div>
                      <p style={{ fontSize: 11.5, fontWeight: 600, color: c.textPrimary, margin: '0 0 2px' }}>{label}</p>
                      <p style={{ fontSize: 10, color: c.textMuted, lineHeight: 1.5, margin: 0 }}>{desc}</p>
                    </div>
                  </div>
                ))}
              </div>

              {/* Divider */}
              <div style={{
                width: '100%', display: 'flex', alignItems: 'center', gap: 12, marginBottom: 18,
              }}>
                <div style={{ flex: 1, height: 1, background: c.divider }} />
                <span style={{
                  fontSize: 9, fontFamily: 'monospace', color: c.dividerLabel,
                  textTransform: 'uppercase', letterSpacing: '0.18em',
                }}>
                  Quick Start
                </span>
                <div style={{ flex: 1, height: 1, background: c.divider }} />
              </div>

              {/* Quick-start prompts */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10, width: '100%' }}>
                {QUICK_STARTS.map(({ text, icon: Icon }) => (
                  <button
                    key={text}
                    onClick={() => sendMessage(text)}
                    style={{
                      width: '100%', display: 'flex', alignItems: 'center', gap: 12,
                      borderRadius: 12, border: `1px solid ${c.promptBorder}`,
                      background: c.promptBg, padding: '12px 14px', textAlign: 'left',
                      cursor: 'pointer', transition: 'all 0.15s',
                      boxShadow: '0 1px 8px rgba(0,0,0,0.05)',
                    }}
                  >
                    <div style={{
                      width: 28, height: 28, flexShrink: 0, borderRadius: 8,
                      background: c.goldIconBg, border: `1px solid ${c.goldIconBorder}`,
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                    }}>
                      <Icon size={13} style={{ color: c.goldAccent }} />
                    </div>
                    <span style={{ flex: 1, fontSize: 12, color: c.textMuted, lineHeight: 1.5 }}>
                      {text}
                    </span>
                    <ChevronRight size={13} style={{ color: c.promptArrow, flexShrink: 0 }} />
                  </button>
                ))}
              </div>

              {/* Footer disclaimer */}
              <p style={{
                fontSize: 10, color: c.footerText, textAlign: 'center',
                marginTop: 24, lineHeight: 1.6, maxWidth: 260,
              }}>
                MILIKI AI analyzes your live financial data. All insights are for informational purposes only.
              </p>
            </div>

          ) : (
            messages.map(m => <MessageBubble key={m.id} message={m} />)
          )}

          {/* Thinking indicator */}
          {sending && (
            <div style={{ display: 'flex', alignItems: 'flex-end', gap: 10 }}>
              <Avatar />
              <div style={{
                display: 'flex', alignItems: 'center', gap: 5,
                borderRadius: '3px 16px 16px 16px',
                border: `1px solid ${c.thinkingBubbleBdr}`,
                background: c.thinkingBubbleBg,
                padding: '12px 16px',
                boxShadow: '0 2px 12px rgba(0,0,0,0.06)',
              }}>
                {[0, 0.15, 0.30].map((delay, i) => (
                  <span key={i} style={{
                    width: 6, height: 6, borderRadius: '50%',
                    background: c.goldAccent,
                    animation: `bounce 1.2s infinite ${delay}s`,
                    display: 'inline-block',
                  }} />
                ))}
              </div>
            </div>
          )}
        </div>

        {/* ── ERROR BANNER ────────────────────────────────────────────── */}
        {error && (
          <div style={{
            background: c.toastErrBg, borderTop: `1px solid ${c.toastErrBrd}`,
            padding: '6px 16px', textAlign: 'center',
            fontSize: 11, fontFamily: 'monospace', color: NEON_ORANGE,
            flexShrink: 0,
          }}>
            {error}
          </div>
        )}

        {/* ── INPUT BAR ───────────────────────────────────────────────── */}
        <form
          onSubmit={e => { e.preventDefault(); sendMessage(input) }}
          style={{
            borderTop: `1px solid ${c.inputBarBorder}`,
            background: c.inputBarBg, padding: '10px 12px',
            flexShrink: 0,
          }}
        >
          <div style={{
            display: 'flex', alignItems: 'center', gap: 8,
            borderRadius: 999, border: `1px solid ${c.inputFieldBorder}`,
            background: c.inputFieldBg, paddingLeft: 16, paddingRight: 6, paddingTop: 4, paddingBottom: 4,
            transition: 'border-color 0.2s, box-shadow 0.2s',
          }}>
            <input
              value={input}
              onChange={e => setInput(e.target.value)}
              placeholder="Ask MILIKI AI to run financial diagnostics..."
              style={{
                flex: 1, background: 'transparent', border: 'none', outline: 'none',
                fontSize: 13, color: c.textPrimary,
                fontFamily: 'Inter, sans-serif',
              }}
            />
            <button
              type="submit"
              disabled={sending || !input.trim()}
              style={{
                width: 36, height: 36, borderRadius: '50%', border: 'none',
                background: (sending || !input.trim()) ? c.goldFaint : c.sendBtnBg,
                color: c.sendBtnText,
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                cursor: (sending || !input.trim()) ? 'not-allowed' : 'pointer',
                transition: 'all 0.15s', flexShrink: 0,
              }}
            >
              <Send size={15} />
            </button>
          </div>
        </form>

      </div>
    </div>
  )
}

// ── Legacy export alias so existing imports don't break ────────────────────
export { MilikiChat as MaliChat }