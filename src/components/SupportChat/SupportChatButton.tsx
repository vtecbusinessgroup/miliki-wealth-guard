// ═══════════════════════════════════════════════════════════════════════════
// SupportChatButton.tsx — MILIKI Support Chat  v5.2  (Theme-Aware)
// ═══════════════════════════════════════════════════════════════════════════
//
// v5.2 changes vs v5.1:
//  · Full light (day) / dark (night) theme support via useTheme()
//  · Dynamic colour palette C built from theme at runtime
//  · GLOBAL_CSS generated as a function of isDay — feed background,
//    overlays, orbs, scrollbar, chip/input/send hover states all adapt
//  · Day feed: warm cream gradient, golden orbs, no dark overlay
//  · Night feed: existing dark bokeh + night background image
//  · All other logic/schema/API calls unchanged from v5.1
//
// USAGE: <SupportChatButton /> in root layout. No props.
// FAB shows ONLY on /profile tab. Chat panel stays open across tab navigation.
// ═══════════════════════════════════════════════════════════════════════════

import { useEffect, useRef, useState, useCallback, useMemo } from 'react'
import { useRouter, useRouterState } from '@tanstack/react-router'
import {
  X, Send, Mic, MoreVertical, Mail, Download,
  Trash2, Globe, ChevronRight, Clock, Headphones,
} from 'lucide-react'
import { supabase } from '@/integrations/supabase/client'
import { useAuth } from '@/hooks/useAuth'
import { useTheme } from '@/hooks/useTheme'

// ── Types ─────────────────────────────────────────────────────────────────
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
  profile: {
    full_name: string; miliki_id: string; plan: string; rank: string
    streak: number; active_goals: number; member_since: string
  }
  budget: {
    month: string; total_limit: number; income: number; spent: number
    remaining: number; pct_used: number
    categories: Array<{ name: string; limit: number; spent: number }>
  }
  goals: Array<{ name: string; target: number; saved: number; pct: number; status: string }>
  portfolio: { total_value: number; asset_count: number }
}

// ── Build theme-aware palette ─────────────────────────────────────────────
function buildPalette(isDay: boolean) {
  return {
    gold:         isDay ? '#8B6914' : '#D4AF37',
    goldDim:      isDay ? '#6B5010' : '#A8860C',
    goldFaint:    isDay ? 'rgba(139,105,20,0.10)' : 'rgba(212,175,55,0.14)',
    goldBorder:   isDay ? 'rgba(139,105,20,0.18)' : 'rgba(212,175,55,0.22)',
    panelBg:      isDay ? '#EDE0C4' : '#0C0A06',
    panelMid:     isDay ? '#E8D8B4' : '#100D07',
    headerBg:     isDay ? '#DFC98C' : '#070500',
    inputBg:      isDay ? '#F5ECD7' : '#1A1508',
    menuBg:       isDay ? '#F0E6C8' : '#0E0B05',
    bubbleBot:    isDay ? 'rgba(255,255,255,0.97)' : 'rgba(14,20,38,0.82)',
    bubbleBotBdr: isDay ? 'rgba(139,105,20,0.18)'  : 'rgba(70,110,200,0.25)',
    white:        isDay ? '#1A1400' : '#F5F3EE',          // primary text
    muted:        isDay ? 'rgba(26,20,0,0.55)'  : 'rgba(245,243,238,0.42)',
    mutedMid:     isDay ? 'rgba(26,20,0,0.38)'  : 'rgba(245,243,238,0.26)',
    green:        isDay ? '#047857' : '#10B981',
    greenGlow:    isDay ? 'rgba(4,120,87,0.20)' : 'rgba(16,185,129,0.25)',
    red:          isDay ? '#DC2626' : '#EF4444',
    contextBarBg: isDay ? 'rgba(139,105,20,0.06)' : 'rgba(212,175,55,0.04)',
    contextBarBdr:isDay ? 'rgba(139,105,20,0.12)' : 'rgba(212,175,55,0.09)',
    contextText:  isDay ? 'rgba(26,20,0,0.40)'    : 'rgba(245,243,238,0.38)',
    timestampText:isDay ? 'rgba(26,20,0,0.40)'    : 'rgba(245,243,238,0.42)',
    emptyTitleClr:isDay ? '#1A1400' : '#F5F3EE',
    emptySubClr:  isDay ? 'rgba(26,20,0,0.55)' : 'rgba(245,243,238,0.42)',
    chipPromptBg: isDay ? 'rgba(255,255,255,0.70)' : 'rgba(255,255,255,0.025)',
    watermarkClr: isDay ? 'rgba(26,20,0,0.42)' : 'rgba(245,243,238,0.42)',
  }
}

const DOT_COLORS_NIGHT = ['#10B981','#D4AF37','#10B981','#D4AF37']
const DOT_COLORS_DAY   = ['#047857','#8B6914','#047857','#8B6914']
const SUPPORT_EMAIL    = 'support@vtecgroup.co.ke'

// ── Bilingual UI strings ──────────────────────────────────────────────────
const T = {
  en: {
    name:        'MILIKI Assistant',
    online:      'Online now · 24/7',
    howHelp:     'How can we help?',
    subtitle:    'Ask anything about your MILIKI account, budget, or features.',
    suggested:   'SUGGESTED',
    placeholder: 'Type your message...',
    loading:     'Loading conversation...',
    syncing:     'Syncing your live account data...',
    synced:      (p: LiveContext) =>
      `${p.profile.full_name.split(' ')[0]} · Budget ${p.budget.pct_used}% used · ${p.profile.active_goals} active goal${p.profile.active_goals !== 1 ? 's' : ''} · Live`,
    options:     'Chat Options',
    emailChat:   'Email me this chat',
    download:    'Download chat',
    clear:       'Clear conversation',
    language:    'Reply Language',
    english:     'English',
    kiswahili:   'Kiswahili',
    powered:     'Powered by VTEC Intelligence',
    needHuman:   'Need a human?',
    emailBtn:    'Email Support →',
    emailNote:   (e: string) => `Opens pre-filled from ${e}`,
    voice:       'Voice input coming soon',
    errorMsg:    "I couldn't connect right now. Tap below to email our team — your message is pre-filled.",
    prompts: [
      '📊 How is my budget this month?',
      'How do I upgrade my plan?',
      'Where is my Account ID?',
      'I found a bug.',
    ],
  },
  sw: {
    name:        'Msaidizi wa MILIKI',
    online:      'Mtandaoni sasa · 24/7',
    howHelp:     'Tunaweza kukusaidiaje?',
    subtitle:    'Uliza chochote kuhusu akaunti yako ya MILIKI, bajeti, au vipengele.',
    suggested:   'MAPENDEKEZO',
    placeholder: 'Andika ujumbe wako...',
    loading:     'Inapakia mazungumzo...',
    syncing:     'Inasawazisha data ya akaunti yako...',
    synced:      (p: LiveContext) =>
      `${p.profile.full_name.split(' ')[0]} · Bajeti ${p.budget.pct_used}% imetumika · Malengo ${p.profile.active_goals} · Moja kwa moja`,
    options:     'Chaguzi za Mazungumzo',
    emailChat:   'Nitumie mazungumzo haya kwa barua pepe',
    download:    'Pakua mazungumzo',
    clear:       'Futa mazungumzo',
    language:    'Lugha ya Jibu',
    english:     'Kiingereza',
    kiswahili:   'Kiswahili',
    powered:     'Inayoendeshwa na VTEC Intelligence',
    needHuman:   'Unahitaji binadamu?',
    emailBtn:    'Tuma Barua Pepe →',
    emailNote:   (e: string) => `Inafungua iliyojazwa kutoka ${e}`,
    voice:       'Sauti inakuja hivi karibuni',
    errorMsg:    'Sikuweza kuunganika. Gonga hapa chini kutuma barua pepe kwa timu yetu.',
    prompts: [
      '📊 Bajeti yangu iko vipi mwezi huu?',
      'Ninawezaje kuboresha mpango wangu?',
      'Account ID yangu iko wapi?',
      'Nimepata hitilafu.',
    ],
  },
}

// ── Generate CSS string from theme ────────────────────────────────────────
function buildGlobalCSS(isDay: boolean) {
  const scrollThumb  = isDay ? 'rgba(139,105,20,0.22)' : 'rgba(212,175,55,0.18)'
  const chipHoverBg  = isDay ? 'rgba(139,105,20,0.09)' : 'rgba(212,175,55,0.09)'
  const chipHoverBdr = isDay ? 'rgba(139,105,20,0.45)' : 'rgba(212,175,55,0.50)'
  const inputFocusBr = isDay ? 'rgba(139,105,20,0.60)' : 'rgba(212,175,55,0.60)'
  const inputFocusShd= isDay ? 'rgba(139,105,20,0.10)' : 'rgba(212,175,55,0.10)'
  const menuHoverBg  = isDay ? 'rgba(139,105,20,0.06)' : 'rgba(212,175,55,0.06)'
  const goldBadgeGlow0 = isDay ? 'rgba(139,105,20,0.40)' : 'rgba(212,175,55,0.40)'
  const goldBadgeGlow1 = isDay ? 'rgba(139,105,20,0.90)' : 'rgba(212,175,55,0.90)'
  const avatarPulse0   = isDay ? 'rgba(139,105,20,0.50)' : 'rgba(212,175,55,0.50)'
  const fabBreath0     = isDay
    ? '0 0 0 3px rgba(4,120,87,0.22),0 8px 28px rgba(139,105,20,0.40)'
    : '0 0 0 3px rgba(16,185,129,0.22),0 8px 28px rgba(212,175,55,0.40)'
  const fabBreath1     = isDay
    ? '0 0 0 6px rgba(4,120,87,0.10),0 12px 36px rgba(139,105,20,0.62)'
    : '0 0 0 6px rgba(16,185,129,0.10),0 12px 36px rgba(212,175,55,0.62)'

  // Feed background — cream gradient in day, night image in night
  const feedBgExtra = isDay
    ? `background: linear-gradient(180deg, #EDE0C4 0%, #E8D5A8 50%, #EDE0C4 100%);`
    : `background-image: url('/miliki-night-bg.jpg');
       background-size: cover;
       background-position: center top;
       background-repeat: no-repeat;`

  // Overlay — none in day, dark tint in night
  const overlayBg = isDay
    ? `background: transparent;`
    : `background: linear-gradient(180deg, rgba(7,5,0,.78) 0%, rgba(10,8,2,.72) 40%, rgba(12,10,4,.80) 100%);`

  // Scan line — very subtle amber in day, gold in night
  const scanLineGrad = isDay
    ? `linear-gradient(90deg, transparent 0%, rgba(139,105,20,0.10) 35%, rgba(139,105,20,0.18) 50%, rgba(139,105,20,0.10) 65%, transparent 100%)`
    : `linear-gradient(90deg, transparent 0%, rgba(212,175,55,0.22) 35%, rgba(212,175,55,0.38) 50%, rgba(212,175,55,0.22) 65%, transparent 100%)`

  // Orb colours — warm cream tones in day, gold/green in night
  const orb1Col = isDay
    ? `radial-gradient(circle, rgba(184,148,26,0.08) 0%, transparent 70%)`
    : `radial-gradient(circle, rgba(212,175,55,0.11) 0%, transparent 70%)`
  const orb2Col = isDay
    ? `radial-gradient(circle, rgba(4,120,87,0.05) 0%, transparent 70%)`
    : `radial-gradient(circle, rgba(16,185,129,0.07) 0%, transparent 70%)`
  const orb3Col = isDay
    ? `radial-gradient(circle, rgba(184,148,26,0.06) 0%, transparent 70%)`
    : `radial-gradient(circle, rgba(212,175,55,0.08) 0%, transparent 70%)`

  return `
@keyframes mk-bounce {
  0%,80%,100%{transform:translateY(0);opacity:.35}
  40%{transform:translateY(-6px);opacity:1}
}
@keyframes mk-pulse-ring {
  0%  {transform:scale(1);  opacity:.8}
  70% {transform:scale(1.65);opacity:0}
  100%{transform:scale(1.65);opacity:0}
}
@keyframes mk-slide-up {
  from{transform:translateY(100%);opacity:0}
  to  {transform:translateY(0);   opacity:1}
}
@keyframes mk-fade-in {
  from{opacity:0;transform:translateY(5px)}
  to  {opacity:1;transform:translateY(0)}
}
@keyframes mk-menu-drop {
  from{opacity:0;transform:translateY(6px) scale(.97)}
  to  {opacity:1;transform:translateY(0)   scale(1)}
}
@keyframes mk-avatar-pulse {
  0%,100%{box-shadow:0 0 0 0   ${avatarPulse0}}
  50%    {box-shadow:0 0 0 5px rgba(0,0,0,0)}
}
@keyframes mk-fab-breathe {
  0%,100%{box-shadow:${fabBreath0}}
  50%    {box-shadow:${fabBreath1}}
}
@keyframes mk-badge-glow {
  0%,100%{box-shadow:0 0 4px ${goldBadgeGlow0}}
  50%    {box-shadow:0 0 10px ${goldBadgeGlow1}}
}
@keyframes mk-orb-1 {
  0%,100%{transform:translate(0,0) scale(1)}
  33%    {transform:translate(12px,-18px) scale(1.05)}
  66%    {transform:translate(-8px,10px)  scale(.96)}
}
@keyframes mk-orb-2 {
  0%,100%{transform:translate(0,0) scale(1)}
  40%    {transform:translate(-15px,8px)  scale(1.08)}
  75%    {transform:translate(10px,-12px) scale(.94)}
}
@keyframes mk-orb-3 {
  0%,100%{transform:translate(0,0)}
  50%    {transform:translate(8px,14px)}
}
@keyframes mk-scan {
  0%  {top:-2px;opacity:0}
  5%  {opacity:1}
  95% {opacity:1}
  100%{top:100%;opacity:0}
}
@keyframes mk-ctx-pulse {
  0%,100%{opacity:.6}
  50%    {opacity:1}
}

.mk-dot{display:inline-block;width:7px;height:7px;border-radius:50%;
  animation:mk-bounce 1.3s infinite ease-in-out}
.mk-dot:nth-child(2){animation-delay:.22s}
.mk-dot:nth-child(3){animation-delay:.44s}

.mk-panel {animation:mk-slide-up .32s cubic-bezier(.22,1,.36,1)}
.mk-msg   {animation:mk-fade-in  .2s  ease-out}
.mk-menu  {animation:mk-menu-drop .18s ease-out}

.mk-scroll::-webkit-scrollbar{width:3px}
.mk-scroll::-webkit-scrollbar-track{background:transparent}
.mk-scroll::-webkit-scrollbar-thumb{background:${scrollThumb};border-radius:4px}

.mk-input{transition:border-color .2s,box-shadow .2s}
.mk-input:focus{
  outline:none;
  border-color:${inputFocusBr}!important;
  box-shadow:0 0 0 3px ${inputFocusShd}!important;
}

.mk-chip{transition:background .14s,border-color .14s,transform .1s;cursor:pointer}
.mk-chip:hover:not(:disabled){
  background:${chipHoverBg}!important;
  border-color:${chipHoverBdr}!important;
  transform:translateY(-1px);
}

.mk-fab{transition:transform .18s;animation:mk-fab-breathe 3s ease-in-out infinite}
.mk-fab:hover {transform:scale(1.09)!important}
.mk-fab:active{transform:scale(.96)!important}

.mk-send{transition:background .18s,transform .14s,box-shadow .18s}
.mk-send:hover:not(:disabled){transform:scale(1.1)}
.mk-send:active:not(:disabled){transform:scale(.94)}

.mk-menu-item{transition:background .1s}
.mk-menu-item:hover{background:${menuHoverBg}!important}

.mk-avatar-pulse{animation:mk-avatar-pulse 2.5s ease-in-out infinite}
.mk-badge{animation:mk-badge-glow 2s ease-in-out infinite}

/* ── Feed area ── */
.mk-feed-wrap{
  position:relative;flex:1;min-height:0;overflow:hidden;
  ${feedBgExtra}
}

/* Overlay (dark in night / transparent in day) */
.mk-feed-wrap::before{
  content:'';
  position:absolute;inset:0;
  ${overlayBg}
  pointer-events:none;z-index:0;
}

/* Scan line */
.mk-feed-wrap::after{
  content:'';
  position:absolute;left:0;right:0;height:1px;
  background:${scanLineGrad};
  animation:mk-scan 10s linear infinite;
  pointer-events:none;z-index:1;
}

/* Floating orbs */
.mk-orb{position:absolute;border-radius:50%;filter:blur(42px);pointer-events:none;z-index:0}
.mk-orb-1{width:180px;height:180px;top:5%;left:-50px;
  background:${orb1Col};
  animation:mk-orb-1 13s ease-in-out infinite}
.mk-orb-2{width:220px;height:220px;top:45%;right:-60px;
  background:${orb2Col};
  animation:mk-orb-2 16s ease-in-out infinite}
.mk-orb-3{width:120px;height:120px;bottom:10%;left:20%;
  background:${orb3Col};
  animation:mk-orb-3 11s ease-in-out infinite}

/* Feed scroll sits above overlays */
.mk-feed-scroll{position:relative;z-index:2;height:100%;overflow-y:auto}

/* Context bar */
.mk-ctx{
  display:flex;align-items:center;gap:7px;
  padding:6px 16px;
  background:var(--mk-ctx-bg);
  border-bottom:1px solid var(--mk-ctx-bdr);
  font-family:Inter,sans-serif;font-size:10.5px;
  color:var(--mk-ctx-txt);letter-spacing:.025em;
  flex-shrink:0;
}
.mk-ctx-live{
  width:6px;height:6px;border-radius:50%;
  background:#10B981;box-shadow:0 0 5px #10B981;
  flex-shrink:0;animation:mk-ctx-pulse 2s ease-in-out infinite;
}

/* 24/7 badge */
.mk-247{
  position:absolute;top:-5px;right:-7px;
  background:linear-gradient(135deg,#D4AF37,#A8860C);
  color:#000;font-family:Inter,sans-serif;
  font-size:7px;font-weight:900;letter-spacing:.05em;
  padding:2px 5px;border-radius:99px;
  border:1.5px solid ${isDay ? '#DFC98C' : '#0A0800'};line-height:1;
  animation:mk-badge-glow 2s ease-in-out infinite;
  pointer-events:none;
}

/* Escalation link */
.mk-esc{
  display:inline-flex;align-items:center;gap:6px;
  margin-top:10px;padding:7px 14px;
  border-radius:99px;text-decoration:none;
  border:1px solid ${isDay ? 'rgba(139,105,20,0.38)' : 'rgba(212,175,55,0.38)'};
  color:${isDay ? '#8B6914' : '#D4AF37'};font-family:Inter,sans-serif;
  font-size:12px;font-weight:600;
  transition:background .14s,border-color .14s;
}
.mk-esc:hover{background:${isDay ? 'rgba(139,105,20,0.10)' : 'rgba(212,175,55,0.10)'};border-color:${isDay ? 'rgba(139,105,20,0.55)' : 'rgba(212,175,55,0.55)'}}
`
}

// ── Helpers ───────────────────────────────────────────────────────────────
const fmt = (d: Date, lang: Language) =>
  d.toLocaleString(lang === 'sw' ? 'sw-KE' : 'en-KE', {
    day:'2-digit', month:'short', year:'numeric',
    hour:'2-digit', minute:'2-digit', hour12: true,
  })

function buildMailto(email: string, msg: string, reply: string) {
  const s = encodeURIComponent('MILIKI Support Request')
  const b = encodeURIComponent(
    `Hi MILIKI Support,\n\nI need help with:\n\n"${msg}"\n\nThe assistant replied:\n"${reply}"\n\nPlease assist.\n\nThank you,\n${email}`
  )
  return `mailto:${SUPPORT_EMAIL}?subject=${s}&body=${b}`
}

function ctxToString(ctx: LiveContext, lang: Language): string {
  const lines = ['=== MILIKI LIVE USER CONTEXT ===']
  lines.push(`User: ${ctx.profile.full_name} | ID: ${ctx.profile.miliki_id} | Plan: ${ctx.profile.plan} | Rank: ${ctx.profile.rank}`)
  lines.push(`Member since: ${ctx.profile.member_since} | Streak: ${ctx.profile.streak} days | Active goals: ${ctx.profile.active_goals}`)
  lines.push(`Budget (${ctx.budget.month}): Total limit KES ${ctx.budget.total_limit}, Income KES ${ctx.budget.income}, Spent KES ${ctx.budget.spent}, Remaining KES ${ctx.budget.remaining} (${ctx.budget.pct_used}% used)`)
  if (ctx.budget.categories.length) {
    lines.push(`Budget categories: ${ctx.budget.categories.map(cat=>`${cat.name} KES ${cat.spent}/${cat.limit}`).join(' | ')}`)
  }
  if (ctx.goals.length) {
    lines.push(`Goals: ${ctx.goals.map(g=>`${g.name} ${g.pct}% (${g.status})`).join(' | ')}`)
  }
  lines.push(`Portfolio: KES ${ctx.portfolio.total_value} across ${ctx.portfolio.asset_count} asset(s)`)
  lines.push(`Preferred language: ${lang === 'sw' ? 'Kiswahili — reply in Kiswahili' : 'English — reply in English'}`)
  lines.push('Use this real data in every answer. Never say you cannot see the user\'s data.')
  lines.push('=== END CONTEXT ===')
  return lines.join('\n')
}

// ── Kenya Flag SVG ────────────────────────────────────────────────────────
function KenyaFlag() {
  return (
    <svg width="18" height="12" viewBox="0 0 18 12" fill="none">
      <rect width="18" height="4" fill="#006600"/>
      <rect y="4" width="18" height="4" fill="#CC0001"/>
      <rect y="8" width="18" height="4" fill="#000"/>
      <ellipse cx="9" cy="6" rx="2.2" ry="3" fill="#FFF" stroke="#CC0001" strokeWidth=".4"/>
    </svg>
  )
}

// ── Miliki Logo Avatar ────────────────────────────────────────────────────
function MilikiAvatar({ size=36, glow=false, C }: { size?: number; glow?: boolean; C: ReturnType<typeof buildPalette> }) {
  return (
    <div className={glow ? 'mk-avatar-pulse' : ''} style={{
      width: size, height: size, borderRadius: '50%',
      background: `linear-gradient(135deg,${C.gold},${C.goldDim})`,
      padding: 1.5, flexShrink: 0,
    }}>
      <div style={{
        width: '100%', height: '100%', borderRadius: '50%',
        background: 'radial-gradient(circle at 35% 30%,#2A2010 0%,#0E0B04 100%)',
        display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden',
      }}>
        <img
          src="/miliki-icon-512.png"
          alt="MILIKI"
          style={{ width: '80%', height: '80%', objectFit: 'contain' }}
        />
      </div>
    </div>
  )
}

// ═════════════════════════════════════════════════════════════════════════
export function SupportChatButton() {
  // ── All hooks first ────────────────────────────────────────────────────
  const router      = useRouter()
  const routerState = useRouterState()
  const { user }    = useAuth()
  const theme       = useTheme()

  const isDay   = theme.mode === 'day'
  const C       = useMemo(() => buildPalette(isDay), [isDay])
  const globalCss = useMemo(() => buildGlobalCSS(isDay), [isDay])
  const DOT_COLORS = isDay ? DOT_COLORS_DAY : DOT_COLORS_NIGHT

  const pathname = routerState.location.pathname

  const [open,         setOpen]         = useState(false)
  const [messages,     setMessages]     = useState<ChatMessage[]>([])
  const [input,        setInput]        = useState('')
  const [loading,      setLoading]      = useState(false)
  const [chatId,       setChatId]       = useState<string|null>(null)
  const [initialising, setInitialising] = useState(true)
  const [menuOpen,     setMenuOpen]     = useState(false)
  const [language,     setLanguage]     = useState<Language>('en')
  const [chatStart,    setChatStart]    = useState<Date>(new Date())
  const [liveCtx,      setLiveCtx]      = useState<LiveContext|null>(null)
  const [ctxState,     setCtxState]     = useState<'idle'|'loading'|'ready'>('idle')

  const scrollRef = useRef<HTMLDivElement>(null)
  const inputRef  = useRef<HTMLTextAreaElement>(null)
  const menuRef   = useRef<HTMLDivElement>(null)

  const isProfileTab = pathname === '/profile' || pathname.startsWith('/profile/')

  // ── Fetch live context ────────────────────────────────────────────────
  const fetchLiveContext = useCallback(async () => {
    if (!user?.id) return
    setCtxState('loading')
    try {
      const uid = user.id
      const now = new Date()
      const monthStart = new Date(now.getFullYear(), now.getMonth(), 1).toISOString().slice(0,10)
      const monthEnd   = new Date(now.getFullYear(), now.getMonth()+1, 0).toISOString().slice(0,10)

      const [profRes, budgetRes, goalRes, txRes, assetRes] = await Promise.allSettled([
        supabase.from('profiles').select('full_name,miliki_id,plan,rank,streak,created_at,support_language').eq('id', uid).maybeSingle(),
        supabase.from('budgets').select('category,monthly_limit').eq('user_id', uid),
        supabase.from('goals').select('name,target_amount,saved_amount,status').eq('user_id', uid),
        supabase.from('transactions').select('type,amount,category').eq('user_id', uid).gte('date', monthStart).lte('date', monthEnd),
        supabase.from('assets').select('asset_ticker,total_shares,average_buy_price').eq('user_id', uid),
      ])

      const p = profRes.status==='fulfilled' ? profRes.value.data as Record<string,any>|null : null
      const profile: LiveContext['profile'] = {
        full_name:    p?.full_name   ?? 'Member',
        miliki_id:    p?.miliki_id   ?? '—',
        plan:         p?.plan        ?? 'Starter',
        rank:         p?.rank        ?? 'Starter',
        streak:       Number(p?.streak ?? 0),
        active_goals: 0,
        member_since: p?.created_at ? new Date(p.created_at).toLocaleDateString('en-KE',{month:'long',year:'numeric'}) : '—',
      }
      if (p?.support_language) setLanguage(p.support_language as Language)

      const rawGoals = goalRes.status==='fulfilled' ? (goalRes.value.data ?? []) as Record<string,any>[] : []
      const goals: LiveContext['goals'] = rawGoals.map(g => {
        const target = Number(g.target_amount ?? 0)
        const saved  = Number(g.saved_amount  ?? 0)
        return { name: g.name ?? 'Goal', target, saved, pct: target>0 ? Math.round((saved/target)*100) : 0, status: g.status ?? 'active' }
      })
      profile.active_goals = goals.filter(g=>g.status==='active').length

      const rawBudgets = budgetRes.status==='fulfilled' ? (budgetRes.value.data??[]) as Record<string,any>[] : []
      const rawTx      = txRes.status==='fulfilled'     ? (txRes.value.data??[])     as Record<string,any>[] : []

      let income=0, spent=0
      const catSpent: Record<string,number> = {}
      rawTx.forEach(tx => {
        const amt = Number(tx.amount ?? 0)
        if (tx.type==='income') income += amt
        else { spent += amt; const cat = tx.category ?? 'Other'; catSpent[cat] = (catSpent[cat]??0) + amt }
      })
      const totalLimit = rawBudgets.reduce((s,b)=>s+Number(b.monthly_limit??0),0)
      const remaining  = totalLimit>0 ? totalLimit-spent : income-spent
      const pct_used   = totalLimit>0 ? Math.round((spent/totalLimit)*100) : (income>0?Math.round((spent/income)*100):0)
      const categories = rawBudgets.map(b=>({ name: b.category ?? 'Other', limit: Number(b.monthly_limit??0), spent: catSpent[b.category??'Other']??0 }))
      const budget: LiveContext['budget'] = { month: now.toLocaleDateString('en-KE',{month:'long',year:'numeric'}), total_limit: totalLimit, income, spent, remaining, pct_used, categories }

      const rawAssets  = assetRes.status==='fulfilled' ? (assetRes.value.data??[]) as Record<string,any>[] : []
      const total_value = rawAssets.reduce((s,a)=>s+Number(a.total_shares??0)*Number(a.average_buy_price??0),0)
      const portfolio: LiveContext['portfolio'] = { total_value: Math.round(total_value), asset_count: rawAssets.length }

      setLiveCtx({ profile, budget, goals, portfolio })
      setCtxState('ready')
    } catch (err) {
      console.warn('[MILIKI Support] Context error:', err)
      setCtxState('idle')
    }
  }, [user?.id])

  // ── Bootstrap ─────────────────────────────────────────────────────────
  useEffect(() => {
    if (!open) return
    let cancelled = false
    async function bootstrap() {
      setInitialising(true)
      fetchLiveContext()
      try {
        const {data:sd} = await supabase.auth.getSession()
        const uid = sd.session?.user?.id
        if (!uid||cancelled) { setInitialising(false); return }

        const {data:existing} = await supabase
          .from('support_chats')
          .select('id,messages,created_at')
          .eq('user_id',uid).eq('status','open')
          .order('created_at',{ascending:false})
          .limit(1).maybeSingle()

        if (cancelled) return
        if (existing) {
          setChatId(existing.id)
          setChatStart(new Date(existing.created_at ?? Date.now()))
          const stored = (existing.messages ?? []) as any[]
          setMessages(stored.map((m:any) => ({
            id: crypto.randomUUID(), role: m.role, content: m.content,
            suggested_actions: m.suggested_actions ?? [],
            timestamp: m.timestamp ? new Date(m.timestamp) : undefined,
          })))
        } else {
          setChatStart(new Date())
          const {data:created} = await supabase
            .from('support_chats')
            .insert({user_id:uid,messages:[],status:'open'})
            .select('id').single()
          if (!cancelled&&created) { setChatId(created.id); setMessages([]) }
        }
      } finally {
        if (!cancelled) setInitialising(false)
      }
    }
    bootstrap()
    return () => { cancelled = true }
  }, [open, fetchLiveContext])

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' })
  }, [messages, loading])

  useEffect(() => {
    if (open && !initialising) setTimeout(() => inputRef.current?.focus(), 140)
  }, [open, initialising])

  useEffect(() => {
    if (!menuOpen) return
    const h = (e:MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) setMenuOpen(false)
    }
    document.addEventListener('mousedown', h)
    return () => document.removeEventListener('mousedown', h)
  }, [menuOpen])

  // ── Language persist ──────────────────────────────────────────────────
  const changeLang = useCallback(async(lang:Language) => {
    setLanguage(lang)
    if (user?.id) supabase.from('profiles').update({support_language:lang}).eq('id',user.id).then(()=>{})
  }, [user?.id])

  // ── Early return (after all hooks) ────────────────────────────────────
  if (!user) return null

  const t = T[language]
  const userEmail = user.email ?? ''
  const hasInput  = !!input.trim() && !loading

  // ── Send ──────────────────────────────────────────────────────────────
  async function sendMessage(text:string) {
    const trimmed = text.trim()
    if (!trimmed||loading) return
    setInput('')
    if (inputRef.current) inputRef.current.style.height = 'auto'

    const userMsg:ChatMessage = { id:crypto.randomUUID(), role:'user', content:trimmed, timestamp:new Date() }
    setMessages(prev => [...prev, userMsg])
    setLoading(true)

    try {
      const {data:sd} = await supabase.auth.getSession()
      const token = sd.session?.access_token
      if (!token) throw new Error('No session')

      const res = await fetch('/api/support/chat', {
        method:'POST',
        headers:{'Content-Type':'application/json', Authorization:`Bearer ${token}`},
        body:JSON.stringify({
          message:trimmed, chat_id:chatId,
          history:messages.map(m=>({role:m.role,content:m.content})),
          language,
          user_context: liveCtx ? ctxToString(liveCtx,language) : '',
        }),
      })
      if (!res.ok) throw new Error(`API ${res.status}`)
      const data = await res.json() as {reply:string;escalate?:boolean;suggested_actions?:Array<{label:string;route:string}>}

      if (data.escalate) {
        const mailto = buildMailto(userEmail, trimmed, data.reply)
        setMessages(prev=>[...prev,{
          id:crypto.randomUUID(), role:'assistant',
          content: data.reply+'\n\n'+(language==='sw'
            ?`Bonyeza kitufe hapa chini kutuma barua pepe kutoka kwa akaunti yako (${userEmail}).`
            :`Tap below to email our team from your account (${userEmail}).`),
          escalated:true, escalateMailto:mailto, suggested_actions:[], timestamp:new Date(),
        }])
      } else {
        setMessages(prev=>[...prev,{
          id:crypto.randomUUID(), role:'assistant',
          content:data.reply, suggested_actions:data.suggested_actions??[], timestamp:new Date(),
        }])
      }
    } catch {
      const mailto = buildMailto(userEmail, input, '(Connection error)')
      setMessages(prev=>[...prev,{
        id:crypto.randomUUID(), role:'assistant',
        content:t.errorMsg, escalated:true, escalateMailto:mailto,
        suggested_actions:[], timestamp:new Date(),
      }])
    } finally { setLoading(false) }
  }

  function handleKeyDown(e:React.KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key==='Enter'&&!e.shiftKey) { e.preventDefault(); sendMessage(input) }
  }

  function downloadChat() {
    const txt = messages.map(m=>`[${m.role.toUpperCase()}]\n${m.content}`).join('\n\n')
    const a = Object.assign(document.createElement('a'),{
      href: URL.createObjectURL(new Blob([txt],{type:'text/plain'})),
      download: `miliki-support-${new Date().toISOString().slice(0,10)}.txt`,
    })
    a.click(); setMenuOpen(false)
  }

  async function emailChat() {
    setMenuOpen(false)
    const transcript = messages
      .map(m=>`[${m.role==='user'?'You':'MILIKI Assistant'}]\n${m.content}`)
      .join('\n\n---\n\n')

    try {
      const {data:sd} = await supabase.auth.getSession()
      const token = sd.session?.access_token
      if (!token) throw new Error('No session')

      const res = await fetch('/api/support/email-chat',{
        method:'POST',
        headers:{'Content-Type':'application/json', Authorization:`Bearer ${token}`},
        body:JSON.stringify({
          to:userEmail,
          cc:['reports@vtecgroup.co.ke','info@vtecgroup.co.ke'],
          subject:`MILIKI Chat Export — ${new Date().toLocaleDateString('en-KE',{day:'2-digit',month:'short',year:'numeric'})}`,
          transcript,
          user_name: liveCtx?.profile.full_name ?? userEmail,
        }),
      })
      if (!res.ok) throw new Error(`Email API ${res.status}`)

      setMessages(prev=>[...prev,{
        id:crypto.randomUUID(), role:'assistant',
        content: language==='sw'
          ? `✅ Mazungumzo yametumwa kwa barua pepe yako (${userEmail}). Angalia kisanduku chako cha barua pepe.`
          : `✅ Chat transcript sent to your inbox (${userEmail}). Check your email shortly.`,
        suggested_actions:[], timestamp:new Date(),
      }])
    } catch (err) {
      console.error('[MILIKI] Email chat failed:', err)
      const b = encodeURIComponent(messages.map(m=>`[${m.role.toUpperCase()}] ${m.content}`).join('\n\n'))
      window.open(`mailto:${SUPPORT_EMAIL}?subject=MILIKI Chat Export&body=${b}`)
    }
  }

  function clearConversation() { setMessages([]); setMenuOpen(false) }

  // ── CSS custom properties for context bar (set via style attr) ─────────
  const ctxBarVars = {
    '--mk-ctx-bg':  C.contextBarBg,
    '--mk-ctx-bdr': C.contextBarBdr,
    '--mk-ctx-txt': C.contextText,
  } as React.CSSProperties

  return (
    <>
      <style>{globalCss}</style>

      {/* ═══ FAB — /profile only ═══ */}
      {!open && isProfileTab && (
        <div style={{ position:'fixed', bottom:80, right:16, zIndex:1000 }}>
          <span style={{
            position:'absolute', inset:-5, borderRadius:'50%',
            border:`2px solid ${C.green}`, opacity:0.5,
            animation:'mk-pulse-ring 2.5s cubic-bezier(.4,0,.6,1) infinite',
          }} />
          <button
            className="mk-fab"
            onClick={() => setOpen(true)}
            aria-label="Open MILIKI Support Chat"
            style={{
              width:58, height:58, borderRadius:'50%', border:'none',
              background:`linear-gradient(135deg,${C.gold},${C.goldDim})`,
              cursor:'pointer', position:'relative',
              display:'flex', alignItems:'center', justifyContent:'center',
            }}
          >
            <Headphones size={26} color="#0A0800" strokeWidth={2}/>
            <span className="mk-247">24/7</span>
          </button>
        </div>
      )}

      {/* ═══ CHAT PANEL ═══ */}
      {open && (
        <div
          style={{
            position:'fixed', inset:0, zIndex:1001,
            display:'flex', alignItems:'flex-end',
            background: isDay ? 'rgba(30,20,0,0.40)' : 'rgba(0,0,0,0.76)',
            backdropFilter:'blur(10px)',
          }}
          onClick={e => { if(e.target===e.currentTarget) setOpen(false) }}
        >
          <div className="mk-panel" style={{
            width:'100%', maxHeight:'93vh',
            background: isDay
              ? `linear-gradient(180deg, ${C.panelBg} 0%, ${C.panelMid} 100%)`
              : `linear-gradient(180deg,rgba(7,5,0,.97) 0%,rgba(12,10,4,.96) 6%,rgba(12,10,4,.96) 100%)`,
            borderRadius:'24px 24px 0 0',
            border:`1px solid ${C.goldBorder}`, borderBottom:'none',
            display:'flex', flexDirection:'column', overflow:'hidden',
            boxShadow: isDay
              ? `0 -16px 60px rgba(0,0,0,0.18), inset 0 1px 0 rgba(212,175,55,0.22)`
              : `0 -24px 80px rgba(0,0,0,.75), inset 0 1px 0 rgba(212,175,55,0.18)`,
          }}>

            {/* ─── HEADER ─── */}
            <div style={{
              background:C.headerBg, borderBottom:`1px solid ${C.goldBorder}`,
              padding:'14px 16px', display:'flex', alignItems:'center', gap:12, flexShrink:0,
            }}>
              <MilikiAvatar size={44} glow C={C}/>
              <div style={{ flex:1, minWidth:0 }}>
                <div style={{
                  fontFamily:'Inter,sans-serif', fontWeight:700, fontSize:15,
                  color:C.gold, letterSpacing:'.01em', lineHeight:1.15,
                }}>
                  {t.name}
                </div>
                <div style={{ display:'flex', alignItems:'center', gap:5, marginTop:3 }}>
                  <span style={{
                    width:7, height:7, borderRadius:'50%', background:C.green,
                    boxShadow:`0 0 7px ${C.green}`, flexShrink:0,
                  }}/>
                  <span style={{ fontFamily:'Inter,sans-serif', fontSize:11, color:C.green, fontWeight:500 }}>
                    {t.online}
                  </span>
                </div>
              </div>

              {/* 3-dot menu */}
              <div ref={menuRef} style={{ position:'relative' }}>
                <button onClick={() => setMenuOpen(v=>!v)} aria-label="Options" style={{
                  background:'transparent', border:'none', cursor:'pointer',
                  padding:6, borderRadius:8, display:'flex', color:C.muted,
                }}>
                  <MoreVertical size={18}/>
                </button>

                {menuOpen && (
                  <div className="mk-menu" style={{
                    position:'absolute', top:'110%', right:0, width:238,
                    background:C.menuBg, border:`1px solid ${C.goldBorder}`,
                    borderRadius:16, overflow:'hidden', zIndex:20,
                    boxShadow:'0 12px 50px rgba(0,0,0,.30)',
                  }}>
                    <div style={{
                      padding:'12px 14px 8px',
                      fontFamily:'Inter,sans-serif', fontSize:10, fontWeight:800,
                      letterSpacing:'.14em', color:C.gold,
                      textTransform:'uppercase', borderBottom:`1px solid ${C.goldFaint}`,
                    }}>
                      {t.options}
                    </div>

                    {[
                      { icon:<Mail size={14} color={C.muted}/>,     label:t.emailChat, fn:emailChat },
                      { icon:<Download size={14} color={C.muted}/>, label:t.download,  fn:downloadChat },
                    ].map(({icon,label,fn}) => (
                      <button key={label} className="mk-menu-item" onClick={fn} style={{
                        width:'100%', background:'transparent', border:'none',
                        padding:'11px 14px', display:'flex', alignItems:'center',
                        gap:10, cursor:'pointer',
                      }}>
                        {icon}
                        <span style={{ fontFamily:'Inter', fontSize:13, color:C.muted }}>{label}</span>
                      </button>
                    ))}

                    <button className="mk-menu-item" onClick={clearConversation} style={{
                      width:'100%', background:'transparent', border:'none',
                      padding:'11px 14px', display:'flex', alignItems:'center',
                      gap:10, cursor:'pointer', borderTop:`1px solid ${C.goldFaint}`,
                    }}>
                      <Trash2 size={14} color={C.red}/>
                      <span style={{ fontFamily:'Inter', fontSize:13, color:C.red }}>{t.clear}</span>
                    </button>

                    {/* Language toggle */}
                    <div style={{ borderTop:`1px solid ${C.goldFaint}`, padding:'11px 14px' }}>
                      <div style={{ display:'flex', alignItems:'center', gap:6, marginBottom:9 }}>
                        <Globe size={13} color={C.muted}/>
                        <span style={{
                          fontFamily:'Inter', fontSize:10, fontWeight:700,
                          color:C.muted, letterSpacing:'.1em', textTransform:'uppercase',
                        }}>
                          {t.language}
                        </span>
                      </div>
                      <div style={{
                        display:'flex',
                        background: isDay ? 'rgba(0,0,0,0.06)' : 'rgba(255,255,255,0.04)',
                        borderRadius:99, padding:3, border:`1px solid ${C.goldFaint}`,
                      }}>
                        {(['en','sw'] as Language[]).map(lang => (
                          <button key={lang} onClick={() => changeLang(lang)} style={{
                            flex:1, padding:'7px 0', borderRadius:99, border:'none', cursor:'pointer',
                            fontFamily:'Inter', fontSize:12.5, fontWeight:600,
                            background: language===lang ? 'linear-gradient(135deg,#065F46,#047857)' : 'transparent',
                            color: language===lang ? '#34D399' : C.muted,
                            transition:'all .2s',
                          }}>
                            {lang==='en' ? t.english : t.kiswahili}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Close */}
              <button onClick={() => setOpen(false)} aria-label="Close" style={{
                background: isDay ? 'rgba(0,0,0,0.07)' : 'rgba(245,243,238,0.07)',
                border:'none', width:32, height:32, borderRadius:9,
                display:'flex', alignItems:'center', justifyContent:'center',
                cursor:'pointer', color:C.muted, flexShrink:0,
              }}>
                <X size={16}/>
              </button>
            </div>

            {/* ─── Live context bar ─── */}
            <div className="mk-ctx" style={ctxBarVars}>
              {ctxState==='loading' && (
                <>
                  <span className="mk-ctx-live" style={{ background:C.gold, boxShadow:`0 0 5px ${C.gold}` }}/>
                  {t.syncing}
                </>
              )}
              {ctxState==='ready' && liveCtx && (
                <>
                  <span className="mk-ctx-live"/>
                  {t.synced(liveCtx)}
                </>
              )}
            </div>

            {/* ─── FEED ─── */}
            <div className="mk-feed-wrap">
              <div className="mk-orb mk-orb-1"/>
              <div className="mk-orb mk-orb-2"/>
              <div className="mk-orb mk-orb-3"/>

              <div
                ref={scrollRef}
                className="mk-feed-scroll mk-scroll"
                style={{
                  padding:'14px 14px',
                  display:'flex', flexDirection:'column', gap:10,
                  background:'transparent',
                }}
              >
                {/* Timestamp */}
                {!initialising && (
                  <div style={{
                    display:'flex', alignItems:'center', gap:5,
                    justifyContent:'center', padding:'2px 0 8px', flexShrink:0,
                  }}>
                    <Clock size={11} color={C.timestampText}/>
                    <span style={{
                      fontFamily:'Inter,sans-serif', fontSize:11,
                      color:C.timestampText, letterSpacing:'.025em',
                    }}>
                      {fmt(chatStart, language)}
                    </span>
                  </div>
                )}

                {/* Empty state */}
                {!initialising && messages.length===0 && (
                  <>
                    <div style={{ textAlign:'center', padding:'16px 16px 8px' }}>
                      <div style={{ display:'flex', justifyContent:'center', marginBottom:14 }}>
                        <MilikiAvatar size={64} glow C={C}/>
                      </div>
                      <p style={{
                        fontFamily:'Inter,sans-serif', fontWeight:700, fontSize:18,
                        color:C.emptyTitleClr, margin:'0 0 6px',
                        textShadow: isDay ? 'none' : '0 0 30px rgba(212,175,55,.14)',
                      }}>
                        {t.howHelp}
                      </p>
                      <p style={{
                        fontFamily:'Inter,sans-serif', fontSize:13, color:C.emptySubClr,
                        lineHeight:1.65, margin:0, maxWidth:280, marginInline:'auto',
                      }}>
                        {t.subtitle}
                      </p>
                    </div>

                    <div style={{ marginTop:6 }}>
                      <div style={{
                        fontFamily:'Inter,sans-serif', fontSize:9.5, fontWeight:800,
                        letterSpacing:'.18em', color:C.muted, textTransform:'uppercase',
                        marginBottom:9, paddingLeft:2,
                      }}>
                        {t.suggested}
                      </div>
                      <div style={{ display:'flex', flexDirection:'column', gap:8 }}>
                        {t.prompts.map((p,i) => (
                          <button key={p} className="mk-chip"
                            onClick={() => sendMessage(p)} disabled={loading}
                            style={{
                              background: C.chipPromptBg,
                              border:`1px solid ${C.goldBorder}`,
                              borderRadius:99, padding:'11px 16px',
                              fontSize:13, fontWeight:500, color:C.white,
                              fontFamily:'Inter,sans-serif',
                              display:'flex', alignItems:'center', gap:10,
                              textAlign:'left', opacity:loading?0.5:1,
                            }}>
                            <span style={{
                              width:7, height:7, borderRadius:'50%', flexShrink:0,
                              background:DOT_COLORS[i%DOT_COLORS.length],
                              boxShadow:`0 0 6px ${DOT_COLORS[i%DOT_COLORS.length]}66`,
                            }}/>
                            {p}
                          </button>
                        ))}
                      </div>
                    </div>
                  </>
                )}

                {initialising && (
                  <div style={{
                    textAlign:'center', padding:'40px 0',
                    fontFamily:'Inter', fontSize:13, color:C.muted,
                  }}>
                    {t.loading}
                  </div>
                )}

                {/* Messages */}
                {!initialising && messages.map(msg => (
                  <div key={msg.id} className="mk-msg" style={{
                    display:'flex', flexDirection:'column', gap:4,
                    alignItems:msg.role==='user'?'flex-end':'flex-start',
                  }}>
                    <div style={{
                      display:'flex', alignItems:'flex-end', gap:8, maxWidth:'84%',
                      flexDirection:msg.role==='user'?'row-reverse':'row',
                    }}>
                      {msg.role==='assistant' && <MilikiAvatar size={28} C={C}/>}

                      <div style={msg.role==='user' ? {
                        background:`linear-gradient(135deg,${C.gold},${C.goldDim})`,
                        color: isDay ? '#FFF9EC' : '#0A0800',
                        borderRadius:'16px 3px 16px 16px',
                        padding:'10px 14px', fontSize:13.5, fontWeight:500, lineHeight:1.5,
                        wordBreak:'break-word', fontFamily:'Inter,sans-serif',
                        boxShadow:`0 2px 12px rgba(0,0,0,.18)`,
                      } : {
                        background:C.bubbleBot, border:`1px solid ${C.bubbleBotBdr}`,
                        backdropFilter:'blur(12px)', WebkitBackdropFilter:'blur(12px)',
                        color:C.white, borderRadius:'3px 16px 16px 16px',
                        padding:'11px 14px', fontSize:13.5, lineHeight:1.68,
                        wordBreak:'break-word', fontFamily:'Inter,sans-serif',
                        boxShadow: isDay
                          ? '0 2px 16px rgba(0,0,0,0.08), inset 0 1px 0 rgba(255,255,255,0.60)'
                          : '0 4px 24px rgba(0,0,0,.45),inset 0 1px 0 rgba(255,255,255,.04)',
                      }}>
                        {msg.content}
                        {msg.escalated && msg.escalateMailto && (
                          <div style={{ marginTop:10 }}>
                            <a href={msg.escalateMailto} className="mk-esc">
                              <Mail size={12}/>{t.emailBtn}
                            </a>
                            <div style={{ marginTop:5, fontFamily:'Inter', fontSize:10, color:C.mutedMid }}>
                              {t.emailNote(userEmail)}
                            </div>
                          </div>
                        )}
                      </div>
                    </div>

                    {msg.role==='assistant' && !!msg.suggested_actions?.length && (
                      <div style={{ display:'flex', flexWrap:'wrap', gap:6, paddingLeft:36 }}>
                        {msg.suggested_actions.map((a,i) => (
                          <button key={i} className="mk-chip"
                            onClick={() => { setOpen(false); router.navigate({to:a.route}) }}
                            style={{
                              background:'transparent',
                              border:`1px solid ${C.goldBorder}`,
                              borderRadius:99, padding:'5px 12px',
                              fontSize:11.5, fontWeight:500,
                              color:C.gold, cursor:'pointer',
                              fontFamily:'Inter,sans-serif',
                              display:'flex', alignItems:'center', gap:4,
                            }}>
                            {a.label}<ChevronRight size={11}/>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                ))}

                {/* Typing indicator */}
                {loading && (
                  <div className="mk-msg" style={{ display:'flex', alignItems:'flex-end', gap:8 }}>
                    <MilikiAvatar size={28} C={C}/>
                    <div style={{
                      background:C.bubbleBot, border:`1px solid ${C.bubbleBotBdr}`,
                      backdropFilter:'blur(12px)', WebkitBackdropFilter:'blur(12px)',
                      borderRadius:'3px 16px 16px 16px',
                      padding:'12px 16px', display:'flex', alignItems:'center', gap:5,
                    }}>
                      <span className="mk-dot" style={{ background:C.gold }}/>
                      <span className="mk-dot" style={{ background:C.gold }}/>
                      <span className="mk-dot" style={{ background:C.gold }}/>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* ─── INPUT ─── */}
            <div style={{
              borderTop:`1px solid ${C.goldBorder}`, padding:'10px 12px',
              display:'flex', alignItems:'flex-end', gap:8,
              background:C.headerBg, flexShrink:0,
            }}>
              <button title={t.voice} aria-label={t.voice} style={{
                background:'transparent', border:'none', cursor:'pointer',
                padding:7, color:C.muted, flexShrink:0, display:'flex', alignItems:'center',
              }}>
                <Mic size={18}/>
              </button>

              <textarea
                ref={inputRef}
                className="mk-input"
                value={input}
                onChange={e => {
                  setInput(e.target.value)
                  e.target.style.height = 'auto'
                  e.target.style.height = `${Math.min(e.target.scrollHeight,110)}px`
                }}
                onKeyDown={handleKeyDown}
                placeholder={t.placeholder}
                rows={1}
                style={{
                  flex:1, background:C.inputBg, border:`1px solid ${C.goldBorder}`,
                  borderRadius:24, padding:'9px 15px', fontSize:13.5,
                  fontFamily:'Inter,sans-serif', color:C.white,
                  resize:'none', lineHeight:1.5, maxHeight:110, overflowY:'auto',
                  caretColor:C.gold,
                }}
              />

              <button
                className="mk-send"
                onClick={() => sendMessage(input)}
                disabled={!hasInput}
                aria-label="Send"
                style={{
                  width:42, height:42, borderRadius:'50%', border:'none',
                  background: hasInput
                    ? `linear-gradient(135deg,${C.gold},${C.goldDim})`
                    : C.goldFaint,
                  display:'flex', alignItems:'center', justifyContent:'center',
                  cursor:hasInput?'pointer':'not-allowed', flexShrink:0,
                  boxShadow:hasInput ? `0 0 14px ${C.goldFaint}` : 'none',
                }}
              >
                <Send size={15} color={hasInput ? (isDay?'#FFF9EC':'#0A0800') : C.gold} strokeWidth={2.3}/>
              </button>
            </div>

            {/* ─── WATERMARK ─── */}
            <div style={{ background:C.headerBg, flexShrink:0, paddingBottom:10 }}>
              <div style={{
                height:1, margin:'0 18px 8px',
                background:`linear-gradient(90deg,transparent,${C.goldBorder},transparent)`,
              }}/>
              <div style={{ display:'flex', alignItems:'center', justifyContent:'center', gap:6, paddingBottom:1 }}>
                <KenyaFlag/>
                <span style={{
                  fontFamily:'Inter,sans-serif', fontSize:10.5, fontWeight:700,
                  letterSpacing:'.04em',
                  background:`linear-gradient(90deg,${C.gold},${isDay?'#C9A227':' #EDD45A'},${C.goldDim})`,
                  WebkitBackgroundClip:'text', WebkitTextFillColor:'transparent', opacity:.80,
                }}>
                  {t.powered}
                </span>
              </div>
              <div style={{
                textAlign:'center', marginTop:4,
                fontFamily:'Inter,sans-serif', fontSize:10, color:C.mutedMid,
              }}>
                {t.needHuman}{' '}
                <a href={`mailto:${SUPPORT_EMAIL}`} style={{ color:C.gold, textDecoration:'none', opacity:0.65 }}>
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
