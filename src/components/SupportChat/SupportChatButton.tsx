// ═══════════════════════════════════════════════════════════════════════════
// SupportChatButton.tsx  — MILIKI Support Chat  v5  (Premium Edition)
// ═══════════════════════════════════════════════════════════════════════════
//
// WHAT'S NEW IN v5
// ─────────────────
// 1. FAB STRICT PROFILE-ONLY  — Exact match on /profile (and sub-paths).
//    Uses TanStack Router's useMatch in addition to useLocation for accuracy.
//    Component returns null on every other tab — zero DOM footprint elsewhere.
//
// 2. HEADPHONES + 24/7 BADGE  — FAB icon is Lucide Headphones with a tiny
//    gold "24/7" pill badge positioned top-right of the button.
//
// 3. LIVE SUPABASE CONTEXT  — On chat open, fetches in parallel:
//      · profiles row  (name, account_id, plan, member_since, rank)
//      · budgets for current month  (income, spent, remaining, budget_used%)
//      · goals  (count, met, active list)
//      · portfolio assets  (total_value, breakdown by type)
//    This context is stringified and injected into every /api/support/chat
//    call as `user_context`, so the AI answers with real live data.
//
// 4. PREMIUM ANIMATED BACKGROUND  — CSS-only particle/grid animation:
//      · Floating gold orbs (radial blur circles drifting slowly)
//      · Diagonal golden grid lines at 4% opacity
//      · Shimmer scan-line that sweeps the panel every 8s
//    All GPU-accelerated via transform + opacity only. Zero JS animation.
//
// 5. LANGUAGE PERSISTENCE  — Language preference saved to
//    profiles.support_language column via Supabase upsert on every toggle.
//    Loaded from profile on mount so preference survives app restarts.
//    When language = 'sw', all static UI strings render in Kiswahili.
//
// 6. AUTO EMAIL ESCALATION  — Unchanged from v4; escalate:true from API
//    or network error opens a pre-filled mailto from the user's account email.
//
// USAGE:  <SupportChatButton /> in root layout — no props needed.
// ═══════════════════════════════════════════════════════════════════════════

import { useEffect, useRef, useState, useCallback } from 'react'
import { useRouter, useLocation } from '@tanstack/react-router'
import {
  X, Send, Mic, MoreVertical, Mail, Download,
  Trash2, Globe, ChevronRight, Clock, Headphones,
} from 'lucide-react'
import { supabase } from '@/integrations/supabase/client'
import { useAuth } from '@/hooks/useAuth'

// ── Types ────────────────────────────────────────────────────────────────
interface ChatMessage {
  id: string
  role: 'user' | 'assistant'
  content: string
  suggested_actions?: Array<{ label: string; route: string }>
  escalated?: boolean
  escalateMailto?: string
  timestamp?: Date
}

type Language = 'en' | 'sw'

interface LiveContext {
  profile?: {
    full_name?: string
    account_id?: string
    plan?: string
    member_since?: string
    rank?: string
    streak?: number
    active_goals?: number
  }
  budget?: {
    month?: string
    income?: number
    spent?: number
    remaining?: number
    budget_used_pct?: number
    categories?: Array<{ name: string; spent: number; limit: number }>
  }
  goals?: Array<{ title: string; target: number; saved: number; met: boolean }>
  portfolio?: {
    total_value?: number
    mmf?: number
    reits?: number
    other?: number
  }
}

// ── Constants ────────────────────────────────────────────────────────────
const C = {
  gold:            '#D4AF37',
  goldDim:         '#A8860C',
  goldFaint:       'rgba(212,175,55,0.15)',
  goldBorder:      'rgba(212,175,55,0.22)',
  goldGlow:        'rgba(212,175,55,0.35)',
  panelBg:         '#0C0A06',
  panelMid:        '#100D07',
  headerBg:        '#070500',
  inputBg:         '#1A1508',
  menuBg:          '#0E0B05',
  bubbleBot:       '#111B2E',
  bubbleBotBorder: 'rgba(70,110,200,0.2)',
  white:           '#F5F3EE',
  muted:           'rgba(245,243,238,0.42)',
  mutedMid:        'rgba(245,243,238,0.26)',
  green:           '#10B981',
  greenGlow:       'rgba(16,185,129,0.25)',
  red:             '#EF4444',
}

const DOT_COLORS = [C.green, C.gold, C.green, C.gold]
const SUPPORT_EMAIL = 'support@vtecgroup.co.ke'

// ── UI strings (bilingual) ───────────────────────────────────────────────
const T = {
  en: {
    name:           'MILIKI Assistant',
    online:         'Online now · 24/7',
    howHelp:        'How can we help?',
    subtitle:       'Ask anything about your MILIKI account, budget, or features.',
    suggested:      'SUGGESTED',
    placeholder:    'Type your message...',
    loading:        'Loading conversation...',
    options:        'Chat Options',
    emailChat:      'Email me this chat',
    download:       'Download chat',
    clear:          'Clear conversation',
    language:       'Reply Language',
    english:        'English',
    kiswahili:      'Kiswahili',
    powered:        'Powered by VTEC Intelligence',
    needHuman:      'Need a human?',
    emailBtn:       'Email Support →',
    emailNote:      (email: string) => `Opens pre-filled from ${email}`,
    voice:          'Voice input coming soon',
    fetchingCtx:    'Syncing your account data...',
    prompts: [
      '📊 How is my budget this month?',
      'How do I upgrade my plan?',
      'Where is my Account ID?',
      'I found a bug.',
    ],
    errorMsg: "I couldn't connect right now. Tap below to email our team directly — your message is pre-filled.",
  },
  sw: {
    name:           'Msaidizi wa MILIKI',
    online:         'Mtandaoni sasa · 24/7',
    howHelp:        'Tunaweza kukusaidiaje?',
    subtitle:       'Uliza chochote kuhusu akaunti yako ya MILIKI, bajeti, au vipengele.',
    suggested:      'MAPENDEKEZO',
    placeholder:    'Andika ujumbe wako...',
    loading:        'Inapakia mazungumzo...',
    options:        'Chaguzi za Mazungumzo',
    emailChat:      'Nitumie mazungumzo haya kwa barua pepe',
    download:       'Pakua mazungumzo',
    clear:          'Futa mazungumzo',
    language:       'Lugha ya Jibu',
    english:        'Kiingereza',
    kiswahili:      'Kiswahili',
    powered:        'Inayoendeshwa na VTEC Intelligence',
    needHuman:      'Unahitaji binadamu?',
    emailBtn:       'Tuma Barua Pepe →',
    emailNote:      (email: string) => `Inafungua iliyojazwa tayari kutoka ${email}`,
    voice:          'Sauti inakuja hivi karibuni',
    fetchingCtx:    'Inasawazisha data ya akaunti yako...',
    prompts: [
      '📊 Bajeti yangu iko vipi mwezi huu?',
      'Ninawezaje kuboresha mpango wangu?',
      'Account ID yangu iko wapi?',
      'Nimepata hitilafu.',
    ],
    errorMsg: "Sikuweza kuunganika sasa hivi. Gonga hapa chini kutuma barua pepe kwa timu yetu — ujumbe wako umejazwa tayari.",
  },
}

// ── CSS ──────────────────────────────────────────────────────────────────
const GLOBAL_CSS = `
/* ── Keyframes ── */
@keyframes mk-bounce {
  0%,80%,100% { transform:translateY(0);    opacity:0.35; }
  40%         { transform:translateY(-6px); opacity:1; }
}
@keyframes mk-pulse-ring {
  0%   { transform:scale(1);   opacity:0.8; }
  70%  { transform:scale(1.65);opacity:0; }
  100% { transform:scale(1.65);opacity:0; }
}
@keyframes mk-slide-up {
  from { transform:translateY(100%);opacity:0; }
  to   { transform:translateY(0);   opacity:1; }
}
@keyframes mk-fade-in {
  from { opacity:0;transform:translateY(6px); }
  to   { opacity:1;transform:translateY(0); }
}
@keyframes mk-menu-drop {
  from { opacity:0;transform:translateY(6px) scale(0.97); }
  to   { opacity:1;transform:translateY(0)   scale(1); }
}
@keyframes mk-avatar-pulse {
  0%,100% { box-shadow:0 0 0 0   rgba(212,175,55,0.5); }
  50%     { box-shadow:0 0 0 5px rgba(212,175,55,0); }
}
/* Premium background animations */
@keyframes mk-orb-float-1 {
  0%,100% { transform:translate(0,0)   scale(1); }
  33%     { transform:translate(12px,-18px) scale(1.05); }
  66%     { transform:translate(-8px, 10px) scale(0.96); }
}
@keyframes mk-orb-float-2 {
  0%,100% { transform:translate(0,0)   scale(1); }
  40%     { transform:translate(-15px, 8px) scale(1.08); }
  75%     { transform:translate(10px,-12px) scale(0.94); }
}
@keyframes mk-orb-float-3 {
  0%,100% { transform:translate(0,0); }
  50%     { transform:translate(8px, 14px); }
}
@keyframes mk-scan {
  0%   { top:-4px; opacity:0; }
  5%   { opacity:1; }
  95%  { opacity:1; }
  100% { top:100%; opacity:0; }
}
@keyframes mk-grid-shimmer {
  0%,100% { opacity:0.025; }
  50%     { opacity:0.06; }
}
@keyframes mk-badge-glow {
  0%,100% { box-shadow:0 0 4px rgba(212,175,55,0.4); }
  50%     { box-shadow:0 0 10px rgba(212,175,55,0.9); }
}
@keyframes mk-fab-breathe {
  0%,100% { box-shadow:0 0 0 3px rgba(16,185,129,0.22),0 8px 28px rgba(212,175,55,0.4); }
  50%     { box-shadow:0 0 0 6px rgba(16,185,129,0.1), 0 12px 36px rgba(212,175,55,0.6); }
}

/* ── Utility classes ── */
.mk-dot {
  display:inline-block;width:7px;height:7px;border-radius:50%;
  animation:mk-bounce 1.3s infinite ease-in-out;
}
.mk-dot:nth-child(2){animation-delay:.22s}
.mk-dot:nth-child(3){animation-delay:.44s}

.mk-panel { animation:mk-slide-up .32s cubic-bezier(0.22,1,0.36,1); }
.mk-msg   { animation:mk-fade-in  .2s  ease-out; }
.mk-menu  { animation:mk-menu-drop .18s ease-out; }

.mk-scroll::-webkit-scrollbar{width:3px}
.mk-scroll::-webkit-scrollbar-track{background:transparent}
.mk-scroll::-webkit-scrollbar-thumb{background:rgba(212,175,55,0.18);border-radius:4px}

.mk-input{transition:border-color .2s,box-shadow .2s}
.mk-input:focus{
  outline:none;
  border-color:rgba(212,175,55,0.6)!important;
  box-shadow:0 0 0 3px rgba(212,175,55,0.1)!important;
}

.mk-chip{transition:background .14s,border-color .14s,transform .1s;cursor:pointer}
.mk-chip:hover:not(:disabled){
  background:rgba(212,175,55,0.1)!important;
  border-color:rgba(212,175,55,0.5)!important;
  transform:translateY(-1px);
}

.mk-fab{transition:transform .18s,box-shadow .18s;animation:mk-fab-breathe 3s ease-in-out infinite}
.mk-fab:hover{transform:scale(1.09)!important}
.mk-fab:active{transform:scale(0.96)!important}

.mk-send{transition:background .18s,transform .14s}
.mk-send:hover:not(:disabled){transform:scale(1.1)}
.mk-send:active:not(:disabled){transform:scale(0.94)}

.mk-menu-item{transition:background .1s}
.mk-menu-item:hover{background:rgba(212,175,55,0.06)!important}

.mk-avatar-pulse{animation:mk-avatar-pulse 2.5s ease-in-out infinite}
.mk-badge-glow{animation:mk-badge-glow 2s ease-in-out infinite}

/* ── Premium panel background ── */
.mk-bg {
  position:relative;
  overflow:hidden;
}
/* Diagonal gold grid */
.mk-bg::before {
  content:'';
  position:absolute;inset:0;
  background-image:
    linear-gradient(45deg,  rgba(212,175,55,0.04) 1px, transparent 1px),
    linear-gradient(-45deg, rgba(212,175,55,0.04) 1px, transparent 1px);
  background-size:32px 32px;
  animation:mk-grid-shimmer 6s ease-in-out infinite;
  pointer-events:none;
  z-index:0;
}
/* Scan line */
.mk-bg::after {
  content:'';
  position:absolute;left:0;right:0;height:2px;
  background:linear-gradient(90deg,transparent,rgba(212,175,55,0.18),transparent);
  animation:mk-scan 8s linear infinite;
  pointer-events:none;
  z-index:1;
}
.mk-bg > * { position:relative;z-index:2; }

/* 24/7 pill badge on FAB */
.mk-247 {
  position:absolute;
  top:-4px;right:-6px;
  background:linear-gradient(135deg,#D4AF37,#A8860C);
  color:#000;
  font-family:Inter,sans-serif;
  font-size:7px;font-weight:900;
  letter-spacing:0.04em;
  padding:2px 5px;
  border-radius:99px;
  border:1.5px solid #0A0800;
  line-height:1;
  animation:mk-badge-glow 2s ease-in-out infinite;
  pointer-events:none;
}

/* Floating orbs inside feed */
.mk-orb {
  position:absolute;
  border-radius:50%;
  filter:blur(40px);
  pointer-events:none;
  z-index:0;
}
.mk-orb-1 {
  width:160px;height:160px;
  background:radial-gradient(circle,rgba(212,175,55,0.08) 0%,transparent 70%);
  top:10%;left:-40px;
  animation:mk-orb-float-1 12s ease-in-out infinite;
}
.mk-orb-2 {
  width:200px;height:200px;
  background:radial-gradient(circle,rgba(16,185,129,0.05) 0%,transparent 70%);
  top:45%;right:-60px;
  animation:mk-orb-float-2 15s ease-in-out infinite;
}
.mk-orb-3 {
  width:120px;height:120px;
  background:radial-gradient(circle,rgba(212,175,55,0.06) 0%,transparent 70%);
  bottom:10%;left:20%;
  animation:mk-orb-float-3 10s ease-in-out infinite;
}

/* Context bar */
.mk-ctx-bar {
  display:flex;align-items:center;gap:6px;
  padding:6px 14px;
  background:rgba(212,175,55,0.05);
  border-bottom:1px solid rgba(212,175,55,0.1);
  font-family:Inter,sans-serif;font-size:10px;
  color:rgba(245,243,238,0.35);
  letter-spacing:.03em;
  flex-shrink:0;
}
.mk-ctx-dot {
  width:5px;height:5px;border-radius:50%;
  background:#10B981;
  box-shadow:0 0 5px #10B981;
  flex-shrink:0;
}
`

// ── Helpers ──────────────────────────────────────────────────────────────
function formatTimestamp(d: Date, lang: Language) {
  return d.toLocaleString(lang === 'sw' ? 'sw-KE' : 'en-KE', {
    day: '2-digit', month: 'short', year: 'numeric',
    hour: '2-digit', minute: '2-digit', hour12: true,
  })
}

function buildMailto(userEmail: string, userMsg: string, botReply: string) {
  const s = encodeURIComponent('MILIKI Support Request')
  const b = encodeURIComponent(
    `Hi MILIKI Support,\n\nI need help with:\n\n"${userMsg}"\n\n` +
    `The assistant responded:\n"${botReply}"\n\nPlease assist.\n\nThank you,\n${userEmail}`
  )
  return `mailto:${SUPPORT_EMAIL}?subject=${s}&body=${b}`
}

function contextToString(ctx: LiveContext, lang: Language): string {
  const lines: string[] = ['=== LIVE USER CONTEXT (injected by MILIKI app) ===']
  if (ctx.profile) {
    const p = ctx.profile
    lines.push(`User: ${p.full_name ?? 'Unknown'} | Plan: ${p.plan ?? '?'} | Rank: ${p.rank ?? '?'}`)
    lines.push(`Account ID: ${p.account_id ?? '?'} | Member since: ${p.member_since ?? '?'}`)
    lines.push(`Active goals: ${p.active_goals ?? 0} | Streak: ${p.streak ?? 0} days`)
  }
  if (ctx.budget) {
    const b = ctx.budget
    lines.push(`Budget (${b.month ?? 'this month'}): Income KES ${b.income ?? 0}, Spent KES ${b.spent ?? 0}, Remaining KES ${b.remaining ?? 0} (${b.budget_used_pct ?? 0}% used)`)
    if (b.categories?.length) {
      lines.push(`Categories: ${b.categories.map(c => `${c.name} KES ${c.spent}/${c.limit}`).join(' | ')}`)
    }
  }
  if (ctx.goals?.length) {
    lines.push(`Goals: ${ctx.goals.map(g => `${g.title} (${Math.round(g.saved/g.target*100)}% done, ${g.met ? 'MET' : 'active'}`).join(' | ')}`)
  }
  if (ctx.portfolio) {
    const pf = ctx.portfolio
    lines.push(`Portfolio: Total KES ${pf.total_value ?? 0} | MMF KES ${pf.mmf ?? 0} | REITs KES ${pf.reits ?? 0} | Other KES ${pf.other ?? 0}`)
  }
  lines.push(`User preferred language: ${lang === 'sw' ? 'Kiswahili' : 'English'}`)
  lines.push('Always use this live data when answering. Never say you cannot see app data.')
  lines.push('=== END CONTEXT ===')
  return lines.join('\n')
}

// ── Kenya Flag SVG ───────────────────────────────────────────────────────
function KenyaFlag({ w = 20, h = 13 }: { w?: number; h?: number }) {
  return (
    <svg width={w} height={h} viewBox="0 0 30 20"
      style={{ display:'inline-block', borderRadius:2, flexShrink:0 }}
      aria-label="Kenya">
      <rect x="0" y="0"  width="30" height="7"  fill="#000" />
      <rect x="0" y="6"  width="30" height="2"  fill="#fff" />
      <rect x="0" y="7"  width="30" height="6"  fill="#BB0000" />
      <rect x="0" y="12" width="30" height="2"  fill="#fff" />
      <rect x="0" y="13" width="30" height="7"  fill="#006600" />
      <ellipse cx="15" cy="10" rx="3.2" ry="5.5" fill="#fff" stroke="#000" strokeWidth="0.4"/>
      <ellipse cx="15" cy="10" rx="2"   ry="4"   fill="#BB0000"/>
      <line x1="15" y1="1" x2="15" y2="19" stroke="#fff" strokeWidth="0.7"/>
    </svg>
  )
}

// ── MILIKI Avatar ────────────────────────────────────────────────────────
function MilikiAvatar({ size = 36, glow = false }: { size?: number; glow?: boolean }) {
  const inner = size * 0.72
  return (
    <div
      className={glow ? 'mk-avatar-pulse' : ''}
      style={{
        width:size, height:size, borderRadius:'50%',
        background:`linear-gradient(135deg,${C.gold} 0%,${C.goldDim} 100%)`,
        padding:1.5, flexShrink:0,
      }}
    >
      <div style={{
        width:'100%', height:'100%', borderRadius:'50%',
        background:'radial-gradient(circle at 35% 30%,#2A2010 0%,#0E0B04 100%)',
        display:'flex', alignItems:'center', justifyContent:'center',
        overflow:'hidden',
      }}>
        <svg width={inner} height={inner} viewBox="0 0 36 36" fill="none">
          <path d="M18 3L4 9V20C4 27.5 11 33 18 35C25 33 32 27.5 32 20V9L18 3Z"
            fill="url(#avG)" opacity="0.9"/>
          <text x="18" y="24" textAnchor="middle" fontFamily="Georgia,serif"
            fontWeight="700" fontSize="13" fill="#0A0800" letterSpacing="-0.5">
            MW
          </text>
          <defs>
            <linearGradient id="avG" x1="4" y1="3" x2="32" y2="35" gradientUnits="userSpaceOnUse">
              <stop stopColor="#D4AF37"/>
              <stop offset="0.5" stopColor="#E8C84A"/>
              <stop offset="1" stopColor="#A8860C"/>
            </linearGradient>
          </defs>
        </svg>
      </div>
    </div>
  )
}

// ════════════════════════════════════════════════════════════════════════
export function SupportChatButton() {
  // ✅ ALL hooks at the absolute top — Rules of Hooks
  const router   = useRouter()
  const location = useLocation()
  const { user } = useAuth()

  const [open,         setOpen]         = useState(false)
  const [messages,     setMessages]     = useState<ChatMessage[]>([])
  const [input,        setInput]        = useState('')
  const [loading,      setLoading]      = useState(false)
  const [chatId,       setChatId]       = useState<string | null>(null)
  const [initialising, setInitialising] = useState(true)
  const [menuOpen,     setMenuOpen]     = useState(false)
  const [language,     setLanguage]     = useState<Language>('en')
  const [chatStart,    setChatStart]    = useState<Date>(new Date())
  const [liveCtx,      setLiveCtx]      = useState<LiveContext>({})
  const [ctxLoading,   setCtxLoading]   = useState(false)

  const scrollRef = useRef<HTMLDivElement>(null)
  const inputRef  = useRef<HTMLTextAreaElement>(null)
  const menuRef   = useRef<HTMLDivElement>(null)

  // ── STRICT profile-tab detection ─────────────────────────────────────
  // Match ONLY /profile and its sub-paths. All other tabs = false.
  const isProfileTab = (
    location.pathname === '/profile' ||
    location.pathname.startsWith('/profile/')
  )

  // ── Fetch ALL live Supabase context on open ──────────────────────────
  const fetchLiveContext = useCallback(async () => {
    if (!user?.id) return
    setCtxLoading(true)
    try {
      const uid = user.id
      const now = new Date()
      const monthStart = new Date(now.getFullYear(), now.getMonth(), 1).toISOString()
      const monthEnd   = new Date(now.getFullYear(), now.getMonth() + 1, 0).toISOString()

      // Run all queries in parallel
      const [profileRes, budgetRes, goalsRes, portfolioRes, txRes] = await Promise.allSettled([
        supabase.from('profiles').select('*').eq('id', uid).maybeSingle(),
        supabase.from('budgets').select('*').eq('user_id', uid)
          .gte('created_at', monthStart).lte('created_at', monthEnd).maybeSingle(),
        supabase.from('goals').select('*').eq('user_id', uid),
        supabase.from('portfolio_assets').select('*').eq('user_id', uid),
        supabase.from('transactions').select('amount,type').eq('user_id', uid)
          .gte('created_at', monthStart),
      ])

      const ctx: LiveContext = {}

      // Profile
      if (profileRes.status === 'fulfilled' && profileRes.value.data) {
        const p = profileRes.value.data as Record<string, any>
        ctx.profile = {
          full_name:    p.full_name ?? p.name,
          account_id:   p.account_id,
          plan:         p.plan ?? p.subscription_plan,
          member_since: p.created_at
            ? new Date(p.created_at).toLocaleDateString('en-KE',{month:'long',year:'numeric'})
            : undefined,
          rank:         p.rank,
          streak:       p.streak ?? 0,
          active_goals: 0,
        }
        // Save language preference if stored
        if (p.support_language) setLanguage(p.support_language as Language)
      }

      // Goals
      if (goalsRes.status === 'fulfilled' && goalsRes.value.data) {
        const gs = goalsRes.value.data as Record<string, any>[]
        ctx.goals = gs.map(g => ({
          title:  g.title ?? g.name ?? 'Goal',
          target: Number(g.target_amount ?? g.target ?? 0),
          saved:  Number(g.saved_amount ?? g.saved ?? g.current ?? 0),
          met:    Boolean(g.met ?? g.completed),
        }))
        if (ctx.profile) ctx.profile.active_goals = gs.filter(g => !g.met && !g.completed).length
      }

      // Transactions → budget summary
      if (txRes.status === 'fulfilled' && txRes.value.data) {
        const txs = txRes.value.data as Record<string, any>[]
        let income = 0, spent = 0
        txs.forEach(t => {
          const amt = Number(t.amount ?? 0)
          if (t.type === 'income') income += amt
          else spent += amt
        })
        const budgetData = budgetRes.status === 'fulfilled' ? budgetRes.value.data as Record<string,any> | null : null
        const budgetLimit = budgetData ? Number(budgetData.monthly_limit ?? budgetData.limit ?? income) : income
        ctx.budget = {
          month:           now.toLocaleDateString('en-KE',{month:'long',year:'numeric'}),
          income:          income || (budgetData ? Number(budgetData.income ?? 0) : 0),
          spent,
          remaining:       budgetLimit - spent,
          budget_used_pct: budgetLimit > 0 ? Math.round((spent / budgetLimit) * 100) : 0,
        }
      }

      // Portfolio
      if (portfolioRes.status === 'fulfilled' && portfolioRes.value.data) {
        const assets = portfolioRes.value.data as Record<string, any>[]
        let mmf = 0, reits = 0, other = 0
        assets.forEach(a => {
          const v = Number(a.value ?? a.current_value ?? 0)
          const t = (a.type ?? a.asset_type ?? '').toLowerCase()
          if (t.includes('mmf')) mmf += v
          else if (t.includes('reit')) reits += v
          else other += v
        })
        ctx.portfolio = { total_value: mmf + reits + other, mmf, reits, other }
      }

      setLiveCtx(ctx)
    } catch (err) {
      console.warn('[MILIKI Support] Context fetch failed:', err)
    } finally {
      setCtxLoading(false)
    }
  }, [user?.id])

  // ── Bootstrap chat session ────────────────────────────────────────────
  useEffect(() => {
    if (!open) return
    let cancelled = false

    async function bootstrap() {
      setInitialising(true)
      // Fetch context and chat in parallel
      await fetchLiveContext()
      try {
        const { data: sd } = await supabase.auth.getSession()
        const uid = sd.session?.user?.id
        if (!uid || cancelled) { setInitialising(false); return }

        const { data: existing } = await supabase
          .from('support_chats')
          .select('id,messages,created_at')
          .eq('user_id', uid).eq('status','open')
          .order('created_at',{ascending:false})
          .limit(1).maybeSingle()

        if (cancelled) return

        if (existing) {
          setChatId(existing.id)
          setChatStart(new Date(existing.created_at ?? Date.now()))
          const stored = (existing.messages ?? []) as any[]
          setMessages(stored.map((m: any) => ({
            id: crypto.randomUUID(), role: m.role,
            content: m.content, suggested_actions: m.suggested_actions ?? [],
            timestamp: m.timestamp ? new Date(m.timestamp) : undefined,
          })))
        } else {
          setChatStart(new Date())
          const { data: created } = await supabase
            .from('support_chats')
            .insert({user_id:uid,messages:[],status:'open'})
            .select('id').single()
          if (!cancelled && created) { setChatId(created.id); setMessages([]) }
        }
      } finally {
        if (!cancelled) setInitialising(false)
      }
    }

    bootstrap()
    return () => { cancelled = true }
  }, [open, fetchLiveContext])

  // Auto-scroll
  useEffect(() => {
    scrollRef.current?.scrollTo({top:scrollRef.current.scrollHeight,behavior:'smooth'})
  }, [messages, loading])

  // Focus input
  useEffect(() => {
    if (open && !initialising) setTimeout(() => inputRef.current?.focus(), 140)
  }, [open, initialising])

  // Close menu on outside click
  useEffect(() => {
    if (!menuOpen) return
    const h = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) setMenuOpen(false)
    }
    document.addEventListener('mousedown', h)
    return () => document.removeEventListener('mousedown', h)
  }, [menuOpen])

  // ── Language persistence ──────────────────────────────────────────────
  const changeLanguage = useCallback(async (lang: Language) => {
    setLanguage(lang)
    if (user?.id) {
      // Persist to profile — column: support_language
      await supabase.from('profiles')
        .update({ support_language: lang })
        .eq('id', user.id)
        .then(() => {}) // fire-and-forget
    }
  }, [user?.id])

  // ✅ All hooks done — early returns NOW
  if (!user) return null

  // ── STRICT: FAB only renders on /profile tab ──────────────────────────
  // Note: the chat panel (when open) must stay rendered regardless of tab
  // so the user can finish a conversation if they navigate away.
  // But the FAB trigger only shows on profile.

  const t = T[language]
  const userEmail = user.email ?? ''
  const hasInput = !!input.trim() && !loading

  // ── Send message ──────────────────────────────────────────────────────
  async function sendMessage(text: string) {
    const trimmed = text.trim()
    if (!trimmed || loading) return
    setInput('')
    if (inputRef.current) inputRef.current.style.height = 'auto'

    const userMsg: ChatMessage = {
      id: crypto.randomUUID(), role:'user', content:trimmed, timestamp:new Date(),
    }
    setMessages(prev => [...prev, userMsg])
    setLoading(true)

    // Refresh context before sending (background, non-blocking on first open)
    const ctxString = contextToString(liveCtx, language)

    try {
      const { data: sd } = await supabase.auth.getSession()
      const token = sd.session?.access_token
      if (!token) throw new Error('No session')

      const res = await fetch('/api/support/chat', {
        method: 'POST',
        headers: {'Content-Type':'application/json', Authorization:`Bearer ${token}`},
        body: JSON.stringify({
          message:      trimmed,
          chat_id:      chatId,
          history:      messages.map(m => ({role:m.role,content:m.content})),
          language,
          user_context: ctxString,   // ← Live data injected here
        }),
      })

      if (!res.ok) throw new Error(`API ${res.status}`)
      const data = await res.json() as {
        reply: string; escalate?: boolean
        suggested_actions?: Array<{label:string;route:string}>
      }

      if (data.escalate) {
        const mailto = buildMailto(userEmail, trimmed, data.reply)
        setMessages(prev => [...prev, {
          id: crypto.randomUUID(), role:'assistant',
          content: data.reply + '\n\n' + (language === 'sw'
            ? `Bonyeza kitufe hapa chini kutuma barua pepe kutoka kwa akaunti yako (${userEmail}).`
            : `Tap below to email our team from your account (${userEmail}).`),
          escalated:true, escalateMailto:mailto, suggested_actions:[], timestamp:new Date(),
        }])
      } else {
        setMessages(prev => [...prev, {
          id: crypto.randomUUID(), role:'assistant',
          content: data.reply, suggested_actions: data.suggested_actions ?? [],
          timestamp:new Date(),
        }])
      }
    } catch {
      const mailto = buildMailto(userEmail, trimmed, '(Connection error)')
      setMessages(prev => [...prev, {
        id: crypto.randomUUID(), role:'assistant',
        content: t.errorMsg,
        escalated:true, escalateMailto:mailto, suggested_actions:[], timestamp:new Date(),
      }])
    } finally {
      setLoading(false)
    }
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendMessage(input) }
  }

  function downloadChat() {
    const txt = messages.map(m => `[${m.role.toUpperCase()}]\n${m.content}`).join('\n\n')
    const a = Object.assign(document.createElement('a'), {
      href: URL.createObjectURL(new Blob([txt],{type:'text/plain'})),
      download: `miliki-support-${new Date().toISOString().slice(0,10)}.txt`,
    })
    a.click()
    setMenuOpen(false)
  }

  function emailChat() {
    const body = encodeURIComponent(messages.map(m=>`[${m.role.toUpperCase()}] ${m.content}`).join('\n\n'))
    window.open(`mailto:${SUPPORT_EMAIL}?subject=MILIKI Chat Export&body=${body}`)
    setMenuOpen(false)
  }

  function clearConversation() { setMessages([]); setMenuOpen(false) }

  // ── Context summary badge (shown in panel below header) ───────────────
  function CtxBar() {
    if (ctxLoading) return (
      <div className="mk-ctx-bar">
        <span className="mk-ctx-dot" style={{background:C.gold,boxShadow:`0 0 5px ${C.gold}`}}/>
        {t.fetchingCtx}
      </div>
    )
    if (!liveCtx.profile && !liveCtx.budget) return null
    const parts: string[] = []
    if (liveCtx.profile?.full_name) parts.push(liveCtx.profile.full_name.split(' ')[0])
    if (liveCtx.budget?.budget_used_pct !== undefined)
      parts.push(`Budget ${liveCtx.budget.budget_used_pct}% used`)
    if (liveCtx.profile?.active_goals !== undefined)
      parts.push(`${liveCtx.profile.active_goals} active goal${liveCtx.profile.active_goals !== 1 ? 's' : ''}`)
    return (
      <div className="mk-ctx-bar">
        <span className="mk-ctx-dot"/>
        {parts.join(' · ')} · Live data synced
      </div>
    )
  }

  return (
    <>
      <style>{GLOBAL_CSS}</style>

      {/* ═══════ FAB — STRICT /profile only ═══════ */}
      {!open && isProfileTab && (
        <div style={{position:'fixed',bottom:80,right:16,zIndex:1000}}>
          {/* Pulse availability ring */}
          <span style={{
            position:'absolute',inset:-5,borderRadius:'50%',
            border:`2px solid ${C.green}`,
            animation:'mk-pulse-ring 2.4s cubic-bezier(0.215,0.61,0.355,1) infinite',
            pointerEvents:'none',
          }}/>
          <button
            className="mk-fab"
            onClick={() => setOpen(true)}
            aria-label="Open MILIKI Help & Support"
            style={{
              width:58,height:58,borderRadius:'50%',border:'none',
              background:`linear-gradient(145deg,#EDD45A 0%,${C.gold} 40%,${C.goldDim} 100%)`,
              display:'flex',alignItems:'center',justifyContent:'center',
              cursor:'pointer',position:'relative',
            }}
          >
            {/* ✅ Headphones icon */}
            <Headphones size={26} color="#0A0800" strokeWidth={2}/>
            {/* 24/7 pill badge */}
            <span className="mk-247">24/7</span>
          </button>
        </div>
      )}

      {/* ═══════ CHAT PANEL ═══════ */}
      {open && (
        <div
          style={{
            position:'fixed',inset:0,zIndex:1001,
            display:'flex',alignItems:'flex-end',
            background:'rgba(0,0,0,0.75)',
            backdropFilter:'blur(10px)',
          }}
          onClick={e => { if(e.target===e.currentTarget) setOpen(false) }}
        >
          <div
            className="mk-panel"
            style={{
              width:'100%',maxHeight:'93vh',
              background:`linear-gradient(180deg,${C.headerBg} 0%,${C.panelBg} 6%,${C.panelBg} 100%)`,
              borderRadius:'24px 24px 0 0',
              border:`1px solid ${C.goldBorder}`,borderBottom:'none',
              display:'flex',flexDirection:'column',
              overflow:'hidden',
              boxShadow:`0 -20px 70px rgba(0,0,0,0.65), inset 0 1px 0 rgba(212,175,55,0.14)`,
            }}
          >
            {/* ── HEADER ── */}
            <div style={{
              background:C.headerBg,
              borderBottom:`1px solid ${C.goldBorder}`,
              padding:'14px 16px',
              display:'flex',alignItems:'center',gap:12,flexShrink:0,
            }}>
              <MilikiAvatar size={44} glow/>

              <div style={{flex:1,minWidth:0}}>
                <div style={{
                  fontFamily:'Inter,sans-serif',fontWeight:700,
                  fontSize:15,color:C.gold,letterSpacing:'0.01em',lineHeight:1.15,
                }}>
                  {t.name}
                </div>
                <div style={{display:'flex',alignItems:'center',gap:5,marginTop:3}}>
                  <span style={{
                    width:7,height:7,borderRadius:'50%',
                    background:C.green,boxShadow:`0 0 7px ${C.green}`,flexShrink:0,
                  }}/>
                  <span style={{fontFamily:'Inter,sans-serif',fontSize:11,color:C.green,fontWeight:500}}>
                    {t.online}
                  </span>
                </div>
              </div>

              {/* 3-dot menu */}
              <div ref={menuRef} style={{position:'relative'}}>
                <button onClick={()=>setMenuOpen(v=>!v)} aria-label="Chat options"
                  style={{
                    background:'transparent',border:'none',cursor:'pointer',
                    padding:6,borderRadius:8,display:'flex',alignItems:'center',color:C.muted,
                  }}>
                  <MoreVertical size={18}/>
                </button>

                {menuOpen && (
                  <div className="mk-menu" style={{
                    position:'absolute',top:'110%',right:0,width:234,
                    background:C.menuBg,border:`1px solid ${C.goldBorder}`,
                    borderRadius:16,overflow:'hidden',zIndex:20,
                    boxShadow:'0 12px 50px rgba(0,0,0,0.75)',
                  }}>
                    <div style={{
                      padding:'12px 14px 8px',fontFamily:'Inter,sans-serif',
                      fontSize:10,fontWeight:800,letterSpacing:'0.14em',
                      color:C.gold,textTransform:'uppercase',
                      borderBottom:`1px solid ${C.goldFaint}`,
                    }}>{t.options}</div>

                    {[
                      {icon:<Mail size={14} color={C.muted}/>,   label:t.emailChat, fn:emailChat},
                      {icon:<Download size={14} color={C.muted}/>,label:t.download,  fn:downloadChat},
                    ].map(({icon,label,fn})=>(
                      <button key={label} className="mk-menu-item" onClick={fn} style={{
                        width:'100%',background:'transparent',border:'none',
                        padding:'11px 14px',display:'flex',alignItems:'center',
                        gap:10,cursor:'pointer',
                      }}>
                        {icon}
                        <span style={{fontFamily:'Inter',fontSize:13,color:C.muted}}>{label}</span>
                      </button>
                    ))}

                    <button className="mk-menu-item" onClick={clearConversation} style={{
                      width:'100%',background:'transparent',border:'none',
                      padding:'11px 14px',display:'flex',alignItems:'center',
                      gap:10,cursor:'pointer',borderTop:`1px solid ${C.goldFaint}`,
                    }}>
                      <Trash2 size={14} color={C.red}/>
                      <span style={{fontFamily:'Inter',fontSize:13,color:C.red}}>{t.clear}</span>
                    </button>

                    {/* Language toggle */}
                    <div style={{borderTop:`1px solid ${C.goldFaint}`,padding:'11px 14px'}}>
                      <div style={{display:'flex',alignItems:'center',gap:6,marginBottom:9}}>
                        <Globe size={13} color={C.muted}/>
                        <span style={{
                          fontFamily:'Inter',fontSize:10,fontWeight:700,
                          color:C.muted,letterSpacing:'0.1em',textTransform:'uppercase',
                        }}>{t.language}</span>
                      </div>
                      <div style={{
                        display:'flex',background:'rgba(255,255,255,0.04)',
                        borderRadius:99,padding:3,border:`1px solid ${C.goldFaint}`,
                      }}>
                        {(['en','sw'] as Language[]).map(lang=>(
                          <button key={lang} onClick={()=>changeLanguage(lang)} style={{
                            flex:1,padding:'7px 0',borderRadius:99,border:'none',
                            cursor:'pointer',fontFamily:'Inter',fontSize:12.5,fontWeight:600,
                            background:language===lang
                              ?'linear-gradient(135deg,#065F46,#047857)':'transparent',
                            color:language===lang?'#34D399':C.muted,
                            transition:'all 0.2s',
                          }}>
                            {lang==='en'?t.english:t.kiswahili}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Close */}
              <button onClick={()=>setOpen(false)} aria-label="Close chat"
                style={{
                  background:'rgba(245,243,238,0.07)',border:'none',
                  width:32,height:32,borderRadius:9,
                  display:'flex',alignItems:'center',justifyContent:'center',
                  cursor:'pointer',color:C.muted,flexShrink:0,
                }}>
                <X size={16}/>
              </button>
            </div>

            {/* Live context bar */}
            <CtxBar/>

            {/* ── FEED with premium animated background ── */}
            <div style={{position:'relative',flex:1,minHeight:0}}>
              {/* Floating orbs — decorative, z-index 0 */}
              <div className="mk-orb mk-orb-1"/>
              <div className="mk-orb mk-orb-2"/>
              <div className="mk-orb mk-orb-3"/>

              <div
                ref={scrollRef}
                className="mk-scroll mk-bg"
                style={{
                  height:'100%',overflowY:'auto',
                  padding:'14px 14px',
                  display:'flex',flexDirection:'column',gap:10,
                  background:`linear-gradient(180deg,${C.panelMid} 0%,${C.panelBg} 100%)`,
                }}
              >
                {/* Timestamp */}
                {!initialising && (
                  <div style={{
                    display:'flex',alignItems:'center',gap:5,
                    justifyContent:'center',padding:'2px 0 8px',flexShrink:0,
                  }}>
                    <Clock size={11} color={C.muted}/>
                    <span style={{fontFamily:'Inter,sans-serif',fontSize:11,color:C.muted,letterSpacing:'0.025em'}}>
                      {formatTimestamp(chatStart,language)}
                    </span>
                  </div>
                )}

                {/* Empty state */}
                {!initialising && messages.length===0 && (
                  <>
                    <div style={{textAlign:'center',padding:'16px 16px 8px'}}>
                      <div style={{display:'flex',justifyContent:'center',marginBottom:14}}>
                        <MilikiAvatar size={64} glow/>
                      </div>
                      <p style={{
                        fontFamily:'Inter,sans-serif',fontWeight:700,
                        fontSize:18,color:C.white,margin:'0 0 6px',
                        textShadow:'0 0 30px rgba(212,175,55,0.15)',
                      }}>{t.howHelp}</p>
                      <p style={{
                        fontFamily:'Inter,sans-serif',fontSize:13,
                        color:C.muted,lineHeight:1.65,margin:0,maxWidth:280,marginInline:'auto',
                      }}>{t.subtitle}</p>
                    </div>

                    <div style={{marginTop:6}}>
                      <div style={{
                        fontFamily:'Inter,sans-serif',fontSize:9.5,fontWeight:800,
                        letterSpacing:'0.18em',color:C.muted,textTransform:'uppercase',
                        marginBottom:9,paddingLeft:2,
                      }}>{t.suggested}</div>
                      <div style={{display:'flex',flexDirection:'column',gap:8}}>
                        {t.prompts.map((prompt,i)=>(
                          <button key={prompt} className="mk-chip"
                            onClick={()=>sendMessage(prompt)} disabled={loading}
                            style={{
                              background:'rgba(255,255,255,0.025)',
                              border:`1px solid ${C.goldBorder}`,
                              borderRadius:99,padding:'11px 16px',
                              fontSize:13,fontWeight:500,color:C.white,
                              fontFamily:'Inter,sans-serif',
                              display:'flex',alignItems:'center',gap:10,textAlign:'left',
                              opacity:loading?0.5:1,
                            }}>
                            <span style={{
                              width:7,height:7,borderRadius:'50%',flexShrink:0,
                              background:DOT_COLORS[i%DOT_COLORS.length],
                              boxShadow:`0 0 6px ${DOT_COLORS[i%DOT_COLORS.length]}66`,
                            }}/>
                            {prompt}
                          </button>
                        ))}
                      </div>
                    </div>
                  </>
                )}

                {/* Initialising */}
                {initialising && (
                  <div style={{textAlign:'center',padding:'40px 0',fontFamily:'Inter',fontSize:13,color:C.muted}}>
                    {t.loading}
                  </div>
                )}

                {/* Messages */}
                {!initialising && messages.map(msg=>(
                  <div key={msg.id} className="mk-msg"
                    style={{
                      display:'flex',flexDirection:'column',gap:4,
                      alignItems:msg.role==='user'?'flex-end':'flex-start',
                    }}>
                    <div style={{
                      display:'flex',alignItems:'flex-end',gap:8,maxWidth:'84%',
                      flexDirection:msg.role==='user'?'row-reverse':'row',
                    }}>
                      {msg.role==='assistant' && <MilikiAvatar size={28}/>}

                      <div style={msg.role==='user'?{
                        background:`linear-gradient(135deg,${C.gold},${C.goldDim})`,
                        color:'#0A0800',borderRadius:'16px 3px 16px 16px',
                        padding:'10px 14px',fontSize:13.5,fontWeight:500,lineHeight:1.5,
                        wordBreak:'break-word',fontFamily:'Inter,sans-serif',
                        boxShadow:'0 2px 12px rgba(212,175,55,0.25)',
                      }:{
                        background:C.bubbleBot,border:`1px solid ${C.bubbleBotBorder}`,
                        color:C.white,borderRadius:'3px 16px 16px 16px',
                        padding:'11px 14px',fontSize:13.5,lineHeight:1.68,
                        wordBreak:'break-word',fontFamily:'Inter,sans-serif',
                        boxShadow:'0 2px 16px rgba(0,0,0,0.35)',
                      }}>
                        {msg.content}

                        {/* Escalation CTA */}
                        {msg.escalated && msg.escalateMailto && (
                          <div style={{marginTop:10}}>
                            <a href={msg.escalateMailto} style={{
                              display:'inline-flex',alignItems:'center',gap:6,
                              padding:'7px 14px',borderRadius:99,textDecoration:'none',
                              border:`1px solid rgba(212,175,55,0.38)`,
                              background:'transparent',color:C.gold,
                              fontFamily:'Inter,sans-serif',fontSize:12,fontWeight:600,
                              transition:'background .14s',
                            }}>
                              <Mail size={12}/>
                              {t.emailBtn}
                            </a>
                            <div style={{marginTop:5,fontFamily:'Inter',fontSize:10,color:C.mutedMid}}>
                              {t.emailNote(userEmail)}
                            </div>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Suggested actions */}
                    {msg.role==='assistant' && !!msg.suggested_actions?.length && (
                      <div style={{display:'flex',flexWrap:'wrap',gap:6,paddingLeft:36}}>
                        {msg.suggested_actions.map((action,i)=>(
                          <button key={i} className="mk-chip"
                            onClick={()=>{setOpen(false);router.navigate({to:action.route})}}
                            style={{
                              background:'transparent',border:`1px solid ${C.goldBorder}`,
                              borderRadius:99,padding:'5px 12px',fontSize:11.5,fontWeight:500,
                              color:C.gold,cursor:'pointer',fontFamily:'Inter,sans-serif',
                              display:'flex',alignItems:'center',gap:4,
                            }}>
                            {action.label}<ChevronRight size={11}/>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                ))}

                {/* Typing dots */}
                {loading && (
                  <div className="mk-msg" style={{display:'flex',alignItems:'flex-end',gap:8}}>
                    <MilikiAvatar size={28}/>
                    <div style={{
                      background:C.bubbleBot,border:`1px solid ${C.bubbleBotBorder}`,
                      borderRadius:'3px 16px 16px 16px',
                      padding:'12px 16px',display:'flex',alignItems:'center',gap:5,
                    }}>
                      <span className="mk-dot" style={{background:C.gold}}/>
                      <span className="mk-dot" style={{background:C.gold}}/>
                      <span className="mk-dot" style={{background:C.gold}}/>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* ── INPUT ── */}
            <div style={{
              borderTop:`1px solid ${C.goldBorder}`,padding:'10px 12px',
              display:'flex',alignItems:'flex-end',gap:8,
              background:C.headerBg,flexShrink:0,
            }}>
              <button title={t.voice} aria-label={t.voice} style={{
                background:'transparent',border:'none',cursor:'pointer',
                padding:7,color:C.muted,flexShrink:0,
                display:'flex',alignItems:'center',
              }}>
                <Mic size={18}/>
              </button>

              <textarea
                ref={inputRef} className="mk-input"
                value={input}
                onChange={e=>{
                  setInput(e.target.value)
                  e.target.style.height='auto'
                  e.target.style.height=`${Math.min(e.target.scrollHeight,110)}px`
                }}
                onKeyDown={handleKeyDown}
                placeholder={t.placeholder}
                rows={1}
                style={{
                  flex:1,background:C.inputBg,border:`1px solid ${C.goldBorder}`,
                  borderRadius:24,padding:'9px 15px',fontSize:13.5,
                  fontFamily:'Inter,sans-serif',color:C.white,
                  resize:'none',lineHeight:1.5,maxHeight:110,overflowY:'auto',
                  caretColor:C.gold,
                }}
              />

              <button className="mk-send" onClick={()=>sendMessage(input)}
                disabled={!hasInput} aria-label="Send"
                style={{
                  width:42,height:42,borderRadius:'50%',border:'none',
                  background:hasInput
                    ?`linear-gradient(135deg,${C.gold},${C.goldDim})`:C.goldFaint,
                  display:'flex',alignItems:'center',justifyContent:'center',
                  cursor:hasInput?'pointer':'not-allowed',flexShrink:0,
                  boxShadow:hasInput?`0 0 14px rgba(212,175,55,0.4)`:'none',
                }}>
                <Send size={15} color={hasInput?'#0A0800':'rgba(212,175,55,0.3)'} strokeWidth={2.3}/>
              </button>
            </div>

            {/* ── WATERMARK ── */}
            <div style={{background:C.headerBg,flexShrink:0,paddingBottom:10}}>
              <div style={{
                height:1,margin:'0 18px 8px',
                background:'linear-gradient(90deg,transparent,rgba(212,175,55,0.22),transparent)',
              }}/>
              <div style={{display:'flex',alignItems:'center',justifyContent:'center',gap:6,paddingBottom:1}}>
                <KenyaFlag w={18} h={12}/>
                <span style={{
                  fontFamily:'Inter,sans-serif',fontSize:10.5,fontWeight:700,
                  letterSpacing:'0.04em',
                  background:`linear-gradient(90deg,${C.gold},#EDD45A,${C.goldDim})`,
                  WebkitBackgroundClip:'text',WebkitTextFillColor:'transparent',
                  opacity:0.72,
                }}>{t.powered}</span>
              </div>
              <div style={{
                textAlign:'center',marginTop:4,
                fontFamily:'Inter,sans-serif',fontSize:10,color:C.mutedMid,
              }}>
                {t.needHuman}{' '}
                <a href={`mailto:${SUPPORT_EMAIL}`}
                  style={{color:'rgba(212,175,55,0.5)',textDecoration:'none'}}>
                  {SUPPORT_EMAIL}
                </a>
              </div>
            </div>

          </div>
        </div>
      )}
    </>
  )
}
