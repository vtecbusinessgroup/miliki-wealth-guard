// ═══════════════════════════════════════════════════════════════════════════
// SupportChatButton.tsx — MILIKI Support Chat  v5.3  (Premium Design Upgrade)
// ═══════════════════════════════════════════════════════════════════════════
//
// v5.1 changes vs v5:
//  · fetchLiveContext queries now use EXACT column names from live Supabase schema:
//      profiles  → miliki_id, full_name, plan, rank, streak, support_language
//      budgets   → category, monthly_limit (per-category limits)
//      transactions → type ('income'|'expense'), amount, category, date
//      goals     → name, target_amount, saved_amount, status ('active'|'completed')
//      assets    → asset_ticker, total_shares, average_buy_price  (for portfolio value)
//  · Month filter uses `date` column on transactions (not created_at)
//  · Budget context: sums monthly_limit across budget rows for total budget,
//    sums transactions for income/spent, derives remaining & % used
//  · Portfolio value: total_shares × average_buy_price per asset
//  · support_language column confirmed live — migration already applied
//
// USAGE: <SupportChatButton /> in root layout. No props.
// FAB shows ONLY on /profile tab. Chat panel stays open across tab navigation.
// ═══════════════════════════════════════════════════════════════════════════

import { useEffect, useRef, useState, useCallback } from 'react'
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
    full_name: string
    miliki_id: string
    plan: string
    rank: string
    streak: number
    active_goals: number
    member_since: string
  }
  budget: {
    month: string
    total_limit: number
    income: number
    spent: number
    remaining: number
    pct_used: number
    categories: Array<{ name: string; limit: number; spent: number }>
  }
  goals: Array<{ name: string; target: number; saved: number; pct: number; status: string }>
  portfolio: { total_value: number; asset_count: number }
}

// ── Palette — theme-aware ─────────────────────────────────────────────────
function makeC(isDay: boolean) {
  return {
    // Brand gold
    gold:         isDay ? '#7A5A0A' : '#D4AF37',
    goldBright:   isDay ? '#9B7215' : '#EDD45A',
    goldDim:      isDay ? '#5C4208' : '#A8860C',
    goldFaint:    isDay ? 'rgba(122,90,10,0.14)' : 'rgba(212,175,55,0.14)',
    goldBorder:   isDay ? 'rgba(122,90,10,0.40)' : 'rgba(212,175,55,0.28)',
    goldStrong:   isDay ? 'rgba(122,90,10,0.72)' : 'rgba(212,175,55,0.72)',
    // Panel surfaces — richer, more distinct layers
    panelBg:      isDay ? '#F0E6CE'          : '#0C0A06',
    panelMid:     isDay ? '#E8D9B8'          : '#100D07',
    headerBg:     isDay ? '#E2D0A4'          : '#060400',
    inputBg:      isDay ? '#FAF4E8'          : '#181208',
    menuBg:       isDay ? '#EDE2C5'          : '#0A0800',
    // Bubbles
    bubbleBot:    isDay ? 'rgba(255,253,248,0.96)' : 'rgba(10,16,34,0.88)',
    bubbleBotBdr: isDay ? 'rgba(122,90,10,0.28)'   : 'rgba(80,120,220,0.30)',
    bubbleUser:   isDay ? 'linear-gradient(135deg,#7A5A0A,#5C4208)' : 'linear-gradient(135deg,#D4AF37,#A8860C)',
    // Text — crisp & legible
    white:        isDay ? '#1C1400'          : '#F5F3EE',
    textSub:      isDay ? '#3A2C00'          : '#C8C4B8',
    muted:        isDay ? 'rgba(28,20,0,0.6)'   : 'rgba(245,243,238,0.50)',
    mutedMid:     isDay ? 'rgba(28,20,0,0.42)'  : 'rgba(245,243,238,0.32)',
    mutedFaint:   isDay ? 'rgba(28,20,0,0.26)'  : 'rgba(245,243,238,0.18)',
    // Status
    green:        '#10B981',
    greenGlow:    'rgba(16,185,129,0.30)',
    red:          '#EF4444',
  }
}

// Stable fallback used outside component scope (e.g. MilikiAvatar default)
const C_NIGHT = makeC(false)

const DOT_COLORS = ['#10B981', '#D4AF37', '#10B981', '#D4AF37']
const SUPPORT_EMAIL = 'support@vtecgroup.co.ke'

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

// ── CSS ───────────────────────────────────────────────────────────────────
function buildCSS(isDay: boolean) {
  // Feed background & overlay — day is lighter but background photo still shows
  const feedBg      = isDay ? "url('/miliki-day-bg.jpg')"  : "url('/miliki-night-bg.jpg')"
  const overlayA    = isDay ? 'rgba(240,230,206,.68)'      : 'rgba(6,4,0,.82)'
  const overlayB    = isDay ? 'rgba(232,217,184,.60)'      : 'rgba(10,7,2,.76)'
  const overlayC    = isDay ? 'rgba(220,204,168,.72)'      : 'rgba(12,9,4,.84)'
  // Gold scan line
  const scanClr     = isDay ? 'rgba(122,90,10,'            : 'rgba(212,175,55,'
  // Ambient orbs
  const orb1Bg      = isDay ? 'rgba(122,90,10,.13)'        : 'rgba(212,175,55,.14)'
  const orb2Bg      = isDay ? 'rgba(16,185,129,.07)'       : 'rgba(16,185,129,.09)'
  const orb3Bg      = isDay ? 'rgba(122,90,10,.10)'        : 'rgba(212,175,55,.10)'
  // Scroll
  const scrollThumb = isDay ? 'rgba(122,90,10,.35)'        : 'rgba(212,175,55,.22)'
  // Context bar
  const ctxColor    = isDay ? 'rgba(28,20,0,.72)'          : 'rgba(245,243,238,.55)'
  const ctxBorder   = isDay ? 'rgba(122,90,10,.20)'        : 'rgba(212,175,55,.12)'
  const ctxBg       = isDay ? 'rgba(122,90,10,.07)'        : 'rgba(212,175,55,.06)'
  // Input focus ring
  const inputFocusBorder = isDay ? 'rgba(122,90,10,.65)'   : 'rgba(212,175,55,.65)'
  const inputFocusShadow = isDay ? 'rgba(122,90,10,.12)'   : 'rgba(212,175,55,.12)'
  // Chip hover
  const chipHoverBg  = isDay ? 'rgba(122,90,10,.12)'       : 'rgba(212,175,55,.10)'
  const chipHoverBdr = isDay ? 'rgba(122,90,10,.60)'       : 'rgba(212,175,55,.55)'
  // Menu
  const menuItemHover= isDay ? 'rgba(122,90,10,.08)'       : 'rgba(212,175,55,.07)'
  // Escalation
  const escBdr      = isDay ? 'rgba(122,90,10,.45)'        : 'rgba(212,175,55,.42)'
  const escColor    = isDay ? '#7A5A0A'                    : '#D4AF37'
  const escHoverBg  = isDay ? 'rgba(122,90,10,.12)'        : 'rgba(212,175,55,.12)'
  const escHoverBdr = isDay ? 'rgba(122,90,10,.65)'        : 'rgba(212,175,55,.60)'
  // Badge border
  const badge247Bdr = isDay ? '#E2D0A4'                    : '#0A0800'
  // Shimmer bar for panel top
  const shimmerA    = isDay ? '#5C4208'                    : '#8B6010'
  const shimmerB    = isDay ? '#C8A030'                    : '#F4D06F'
  const shimmerC    = isDay ? '#9B7215'                    : '#D4AF37'

  return `
/* ─── Keyframes ─── */
@keyframes mk-bounce {
  0%,80%,100%{transform:translateY(0);opacity:.3}
  40%{transform:translateY(-7px);opacity:1}
}
@keyframes mk-pulse-ring {
  0%  {transform:scale(1);  opacity:.9}
  70% {transform:scale(1.7);opacity:0}
  100%{transform:scale(1.7);opacity:0}
}
@keyframes mk-slide-up {
  from{transform:translateY(100%);opacity:0}
  to  {transform:translateY(0);   opacity:1}
}
@keyframes mk-fade-in {
  from{opacity:0;transform:translateY(8px) scale(.98)}
  to  {opacity:1;transform:translateY(0)   scale(1)}
}
@keyframes mk-menu-drop {
  from{opacity:0;transform:translateY(8px) scale(.96)}
  to  {opacity:1;transform:translateY(0)   scale(1)}
}
@keyframes mk-avatar-pulse {
  0%,100%{box-shadow:0 0 0 0   rgba(212,175,55,.6)}
  50%    {box-shadow:0 0 0 7px rgba(212,175,55,0)}
}
@keyframes mk-fab-breathe {
  0%,100%{box-shadow:0 0 0 3px rgba(16,185,129,.25),0 8px 28px rgba(212,175,55,.45)}
  50%    {box-shadow:0 0 0 7px rgba(16,185,129,.08),0 14px 40px rgba(212,175,55,.70)}
}
@keyframes mk-badge-glow {
  0%,100%{box-shadow:0 0 5px rgba(212,175,55,.5)}
  50%    {box-shadow:0 0 13px rgba(212,175,55,1)}
}
@keyframes mk-shimmer {
  0%  {background-position:-200% 0}
  100%{background-position: 200% 0}
}
@keyframes mk-orb-1 {
  0%,100%{transform:translate(0,0) scale(1)}
  33%    {transform:translate(14px,-22px) scale(1.07)}
  66%    {transform:translate(-10px,12px) scale(.94)}
}
@keyframes mk-orb-2 {
  0%,100%{transform:translate(0,0) scale(1)}
  40%    {transform:translate(-18px,10px) scale(1.10)}
  75%    {transform:translate(12px,-14px) scale(.93)}
}
@keyframes mk-orb-3 {
  0%,100%{transform:translate(0,0) scale(1)}
  50%    {transform:translate(10px,16px) scale(1.04)}
}
@keyframes mk-scan {
  0%  {top:-2px;opacity:0}
  4%  {opacity:1}
  96% {opacity:1}
  100%{top:100%;opacity:0}
}
@keyframes mk-ctx-pulse {
  0%,100%{opacity:.55}
  50%    {opacity:1}
}
@keyframes mk-msg-pop {
  0%  {opacity:0;transform:scale(.94) translateY(6px)}
  60% {transform:scale(1.02) translateY(-1px)}
  100%{opacity:1;transform:scale(1)   translateY(0)}
}
@keyframes mk-typing-dot {
  0%,60%,100%{transform:translateY(0);opacity:.3}
  30%         {transform:translateY(-5px);opacity:1}
}

/* ─── Utilities ─── */
.mk-dot{display:inline-block;width:8px;height:8px;border-radius:50%;
  animation:mk-typing-dot 1.4s infinite ease-in-out}
.mk-dot:nth-child(1){animation-delay:0s}
.mk-dot:nth-child(2){animation-delay:.2s}
.mk-dot:nth-child(3){animation-delay:.4s}

.mk-panel {animation:mk-slide-up .38s cubic-bezier(.18,1,.22,1)}
.mk-msg   {animation:mk-msg-pop .26s cubic-bezier(.34,1.56,.64,1)}
.mk-menu  {animation:mk-menu-drop .22s cubic-bezier(.34,1.4,.64,1)}

.mk-scroll::-webkit-scrollbar{width:3px}
.mk-scroll::-webkit-scrollbar-track{background:transparent}
.mk-scroll::-webkit-scrollbar-thumb{background:${scrollThumb};border-radius:6px}
.mk-scroll::-webkit-scrollbar-thumb:hover{opacity:.8}

.mk-input{transition:border-color .22s,box-shadow .22s,background .22s}
.mk-input:focus{
  outline:none;
  border-color:${inputFocusBorder}!important;
  box-shadow:0 0 0 3px ${inputFocusShadow},0 2px 12px ${inputFocusShadow}!important;
}
.mk-input::placeholder{opacity:.5}

.mk-chip{
  transition:background .16s,border-color .16s,transform .14s,box-shadow .16s;
  cursor:pointer;
}
.mk-chip:active:not(:disabled){transform:scale(.97)!important}
.mk-chip:hover:not(:disabled){
  background:${chipHoverBg}!important;
  border-color:${chipHoverBdr}!important;
  transform:translateY(-2px);
  box-shadow:0 4px 16px ${chipHoverBg}!important;
}

.mk-fab{transition:transform .2s cubic-bezier(.34,1.56,.64,1);animation:mk-fab-breathe 3s ease-in-out infinite}
.mk-fab:hover {transform:scale(1.12)!important}
.mk-fab:active{transform:scale(.93)!important}

.mk-send{transition:background .18s,transform .16s cubic-bezier(.34,1.56,.64,1),box-shadow .18s,opacity .18s}
.mk-send:not(:disabled):hover{transform:scale(1.12)!important}
.mk-send:not(:disabled):active{transform:scale(.91)!important}

.mk-menu-item{
  transition:background .12s,padding-left .12s;
  cursor:pointer;
}
.mk-menu-item:hover{
  background:${menuItemHover}!important;
  padding-left:18px!important;
}

.mk-avatar-pulse{animation:mk-avatar-pulse 2.8s ease-in-out infinite}
.mk-badge{animation:mk-badge-glow 2.2s ease-in-out infinite}

/* Shimmer bar at top of panel */
.mk-shimmer-bar{
  height:3px;width:100%;
  background:linear-gradient(100deg,${shimmerA} 0%,${shimmerB} 45%,${shimmerC} 55%,${shimmerA} 100%);
  background-size:200% 100%;
  animation:mk-shimmer 3s linear infinite;
}

/* ─── Feed background ─── */
.mk-feed-wrap{
  position:relative;flex:1;min-height:0;overflow:hidden;
  background-image:${feedBg};
  background-size:cover;
  background-position:center center;
  background-repeat:no-repeat;
}
.mk-feed-wrap::before{
  content:'';position:absolute;inset:0;
  background:linear-gradient(180deg,${overlayA} 0%,${overlayB} 45%,${overlayC} 100%);
  pointer-events:none;z-index:0;
}
.mk-feed-wrap::after{
  content:'';position:absolute;left:0;right:0;height:1px;
  background:linear-gradient(90deg,transparent 0%,${scanClr}.28) 30%,${scanClr}.46) 50%,${scanClr}.28) 70%,transparent 100%);
  animation:mk-scan 12s linear infinite;
  pointer-events:none;z-index:1;
}

/* Ambient orbs */
.mk-orb{position:absolute;border-radius:50%;filter:blur(48px);pointer-events:none;z-index:0}
.mk-orb-1{width:200px;height:200px;top:3%;left:-60px;
  background:radial-gradient(circle,${orb1Bg} 0%,transparent 70%);
  animation:mk-orb-1 14s ease-in-out infinite}
.mk-orb-2{width:240px;height:240px;top:48%;right:-70px;
  background:radial-gradient(circle,${orb2Bg} 0%,transparent 70%);
  animation:mk-orb-2 17s ease-in-out infinite}
.mk-orb-3{width:140px;height:140px;bottom:8%;left:18%;
  background:radial-gradient(circle,${orb3Bg} 0%,transparent 70%);
  animation:mk-orb-3 12s ease-in-out infinite}

.mk-feed-scroll{position:relative;z-index:2;height:100%;overflow-y:auto}

/* Context bar */
.mk-ctx{
  display:flex;align-items:center;gap:8px;
  padding:7px 16px;
  background:${ctxBg};
  border-bottom:1px solid ${ctxBorder};
  font-family:Inter,sans-serif;font-size:11px;font-weight:500;
  color:${ctxColor};letter-spacing:.03em;
  flex-shrink:0;
  backdrop-filter:blur(8px);
}
.mk-ctx-live{
  width:7px;height:7px;border-radius:50%;
  background:#10B981;
  box-shadow:0 0 0 2px rgba(16,185,129,.25),0 0 8px #10B981;
  flex-shrink:0;animation:mk-ctx-pulse 2s ease-in-out infinite;
}

/* 24/7 badge on FAB */
.mk-247{
  position:absolute;top:-6px;right:-8px;
  background:linear-gradient(135deg,#EDD45A,#D4AF37,#A8860C);
  color:#000;font-family:Inter,sans-serif;
  font-size:7px;font-weight:900;letter-spacing:.06em;
  padding:2px 6px;border-radius:99px;
  border:2px solid ${badge247Bdr};line-height:1.2;
  animation:mk-badge-glow 2.2s ease-in-out infinite;
  pointer-events:none;
}

/* Escalation link */
.mk-esc{
  display:inline-flex;align-items:center;gap:7px;
  margin-top:12px;padding:8px 16px;
  border-radius:99px;text-decoration:none;
  border:1.5px solid ${escBdr};
  color:${escColor};font-family:Inter,sans-serif;
  font-size:12px;font-weight:600;
  transition:background .16s,border-color .16s,transform .12s,box-shadow .16s;
  backdrop-filter:blur(6px);
}
.mk-esc:hover{
  background:${escHoverBg};
  border-color:${escHoverBdr};
  transform:translateY(-1px);
  box-shadow:0 4px 16px ${escHoverBg};
}
`
} // end buildCSS

// ── Helpers ───────────────────────────────────────────────────────────────
const fmt = (d: Date, lang: Language) =>
  d.toLocaleString(lang === 'sw' ? 'sw-KE' : 'en-KE', {
    day:'2-digit',month:'short',year:'numeric',
    hour:'2-digit',minute:'2-digit',hour12:true,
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
    lines.push(`Budget categories: ${ctx.budget.categories.map(c=>`${c.name} KES ${c.spent}/${c.limit}`).join(' | ')}`)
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
    <svg width={18} height={12} viewBox="0 0 30 20"
      style={{display:'inline-block',borderRadius:2,flexShrink:0}} aria-label="Kenya">
      <rect x="0" y="0"  width="30" height="7"  fill="#000"/>
      <rect x="0" y="6"  width="30" height="2"  fill="#fff"/>
      <rect x="0" y="7"  width="30" height="6"  fill="#BB0000"/>
      <rect x="0" y="12" width="30" height="2"  fill="#fff"/>
      <rect x="0" y="13" width="30" height="7"  fill="#006600"/>
      <ellipse cx="15" cy="10" rx="3.2" ry="5.5" fill="#fff" stroke="#000" strokeWidth="0.4"/>
      <ellipse cx="15" cy="10" rx="2"   ry="4"   fill="#BB0000"/>
      <line x1="15" y1="1" x2="15" y2="19" stroke="#fff" strokeWidth="0.7"/>
    </svg>
  )
}

// ── Miliki Logo Avatar ────────────────────────────────────────────────────
// `palette` is the theme-aware C object passed from inside SupportChatButton.
// When used standalone (e.g. outside the component), falls back to night colours.
function MilikiAvatar({
  size=36, glow=false,
  palette=C_NIGHT,
}: { size?: number; glow?: boolean; palette?: ReturnType<typeof makeC> }) {
  return (
    <div className={glow?'mk-avatar-pulse':''} style={{
      width:size,height:size,borderRadius:'50%',
      background:`linear-gradient(135deg,${palette.gold},${palette.goldDim})`,
      padding:1.5,flexShrink:0,
    }}>
      <div style={{
        width:'100%',height:'100%',borderRadius:'50%',
        background:'radial-gradient(circle at 35% 30%,#2A2010 0%,#0E0B04 100%)',
        display:'flex',alignItems:'center',justifyContent:'center',overflow:'hidden',
      }}>
        <img
          src="/miliki-icon-512.png"
          alt="MILIKI"
          style={{width:'80%',height:'80%',objectFit:'contain'}}
        />
      </div>
    </div>
  )
}

// ═════════════════════════════════════════════════════════════════════════
export function SupportChatButton() {
  // ✅ ALL hooks first — zero exceptions
  const theme       = useTheme()
  const isDay       = theme.mode === 'day'
  const C           = makeC(isDay)
  const GLOBAL_CSS  = buildCSS(isDay)

  const router      = useRouter()
  // useRouterState is the correct reactive hook for components outside <Outlet />.
  // useLocation can miss re-renders when the component is rendered in the root
  // layout above the <Outlet />, which is exactly our case in __root.tsx.
  const routerState = useRouterState()
  const { user }    = useAuth()

  // Derive current pathname from router state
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

  // Strict profile-tab allowlist.
  // FAB only renders when the user is on /profile or a sub-path of it.
  // All other tabs (/, /goals, /projector, /portfolio, /miliki-ai) → null.
  const isProfileTab = pathname === '/profile' ||
                       pathname.startsWith('/profile/')

  // ── Fetch live context — exact schema ────────────────────────────────
  const fetchLiveContext = useCallback(async () => {
    if (!user?.id) return
    setCtxState('loading')
    try {
      const uid = user.id
      const now = new Date()
      const monthStart = new Date(now.getFullYear(), now.getMonth(), 1)
        .toISOString().slice(0,10)           // 'YYYY-MM-01'
      const monthEnd   = new Date(now.getFullYear(), now.getMonth()+1, 0)
        .toISOString().slice(0,10)           // 'YYYY-MM-28/29/30/31'

      const [profRes, budgetRes, goalRes, txRes, assetRes] = await Promise.allSettled([
        // 1. Profile
        supabase.from('profiles')
          .select('full_name,miliki_id,plan,rank,streak,created_at,support_language')
          .eq('id', uid).maybeSingle(),

        // 2. Budget category limits
        supabase.from('budgets')
          .select('category,monthly_limit')
          .eq('user_id', uid),

        // 3. Goals
        supabase.from('goals')
          .select('name,target_amount,saved_amount,status')
          .eq('user_id', uid),

        // 4. Transactions this month (uses `date` column)
        supabase.from('transactions')
          .select('type,amount,category')
          .eq('user_id', uid)
          .gte('date', monthStart)
          .lte('date', monthEnd),

        // 5. Assets (portfolio value = total_shares × average_buy_price)
        supabase.from('assets')
          .select('asset_ticker,total_shares,average_buy_price')
          .eq('user_id', uid),
      ])

      // ─── Build profile ───────────────────────────────────────────────
      const p = profRes.status==='fulfilled' ? profRes.value.data as Record<string,any>|null : null
      const profile: LiveContext['profile'] = {
        full_name:    p?.full_name   ?? 'Member',
        miliki_id:    p?.miliki_id   ?? '—',
        plan:         p?.plan        ?? 'Starter',
        rank:         p?.rank        ?? 'Starter',
        streak:       Number(p?.streak ?? 0),
        active_goals: 0,
        member_since: p?.created_at
          ? new Date(p.created_at).toLocaleDateString('en-KE',{month:'long',year:'numeric'})
          : '—',
      }
      // Restore saved language preference
      if (p?.support_language) setLanguage(p.support_language as Language)

      // ─── Build goals ─────────────────────────────────────────────────
      const rawGoals = goalRes.status==='fulfilled' ? (goalRes.value.data ?? []) as Record<string,any>[] : []
      const goals: LiveContext['goals'] = rawGoals.map(g => {
        const target = Number(g.target_amount ?? 0)
        const saved  = Number(g.saved_amount  ?? 0)
        return {
          name:   g.name   ?? 'Goal',
          target,
          saved,
          pct:    target>0 ? Math.round((saved/target)*100) : 0,
          status: g.status ?? 'active',
        }
      })
      profile.active_goals = goals.filter(g=>g.status==='active').length

      // ─── Build budget ────────────────────────────────────────────────
      const rawBudgets = budgetRes.status==='fulfilled' ? (budgetRes.value.data??[]) as Record<string,any>[] : []
      const rawTx      = txRes.status==='fulfilled'     ? (txRes.value.data??[])     as Record<string,any>[] : []

      let income=0, spent=0
      const catSpent: Record<string,number> = {}
      rawTx.forEach(tx => {
        const amt = Number(tx.amount ?? 0)
        if (tx.type==='income') income += amt
        else {
          spent += amt
          const cat = tx.category ?? 'Other'
          catSpent[cat] = (catSpent[cat]??0) + amt
        }
      })
      const totalLimit = rawBudgets.reduce((s,b)=>s+Number(b.monthly_limit??0),0)
      const remaining  = totalLimit>0 ? totalLimit-spent : income-spent
      const pct_used   = totalLimit>0 ? Math.round((spent/totalLimit)*100) : (income>0?Math.round((spent/income)*100):0)

      const categories = rawBudgets.map(b=>({
        name:  b.category ?? 'Other',
        limit: Number(b.monthly_limit??0),
        spent: catSpent[b.category??'Other']??0,
      }))

      const budget: LiveContext['budget'] = {
        month:       now.toLocaleDateString('en-KE',{month:'long',year:'numeric'}),
        total_limit: totalLimit,
        income,
        spent,
        remaining,
        pct_used,
        categories,
      }

      // ─── Build portfolio ──────────────────────────────────────────────
      const rawAssets = assetRes.status==='fulfilled' ? (assetRes.value.data??[]) as Record<string,any>[] : []
      const total_value = rawAssets.reduce((s,a)=>s+Number(a.total_shares??0)*Number(a.average_buy_price??0),0)
      const portfolio: LiveContext['portfolio'] = {
        total_value: Math.round(total_value),
        asset_count: rawAssets.length,
      }

      setLiveCtx({ profile, budget, goals, portfolio })
      setCtxState('ready')
    } catch (err) {
      console.warn('[MILIKI Support] Context error:', err)
      setCtxState('idle')
    }
  }, [user?.id])

  // ── Bootstrap chat session ────────────────────────────────────────────
  useEffect(()=>{
    if(!open) return
    let cancelled = false
    async function bootstrap() {
      setInitialising(true)
      fetchLiveContext() // non-blocking
      try {
        const {data:sd} = await supabase.auth.getSession()
        const uid = sd.session?.user?.id
        if(!uid||cancelled){setInitialising(false);return}

        const {data:existing} = await supabase
          .from('support_chats')
          .select('id,messages,created_at')
          .eq('user_id',uid).eq('status','open')
          .order('created_at',{ascending:false})
          .limit(1).maybeSingle()

        if(cancelled) return
        if(existing){
          setChatId(existing.id)
          setChatStart(new Date(existing.created_at??Date.now()))
          const stored=(existing.messages??[]) as any[]
          setMessages(stored.map((m:any)=>({
            id:crypto.randomUUID(),role:m.role,content:m.content,
            suggested_actions:m.suggested_actions??[],
            timestamp:m.timestamp?new Date(m.timestamp):undefined,
          })))
        } else {
          setChatStart(new Date())
          const {data:created} = await supabase
            .from('support_chats')
            .insert({user_id:uid,messages:[],status:'open'})
            .select('id').single()
          if(!cancelled&&created){setChatId(created.id);setMessages([])}
        }
      } finally {
        if(!cancelled) setInitialising(false)
      }
    }
    bootstrap()
    return ()=>{cancelled=true}
  },[open,fetchLiveContext])

  useEffect(()=>{
    scrollRef.current?.scrollTo({top:scrollRef.current.scrollHeight,behavior:'smooth'})
  },[messages,loading])

  useEffect(()=>{
    if(open&&!initialising) setTimeout(()=>inputRef.current?.focus(),140)
  },[open,initialising])

  useEffect(()=>{
    if(!menuOpen) return
    const h=(e:MouseEvent)=>{
      if(menuRef.current&&!menuRef.current.contains(e.target as Node)) setMenuOpen(false)
    }
    document.addEventListener('mousedown',h)
    return ()=>document.removeEventListener('mousedown',h)
  },[menuOpen])

  // ── Language persist ──────────────────────────────────────────────────
  const changeLang = useCallback(async(lang:Language)=>{
    setLanguage(lang)
    if(user?.id){
      supabase.from('profiles').update({support_language:lang}).eq('id',user.id).then(()=>{})
    }
  },[user?.id])

  // ✅ Early returns after all hooks
  if(!user) return null

  const t = T[language]
  const userEmail = user.email ?? ''
  const hasInput  = !!input.trim()&&!loading

  // ── Send ─────────────────────────────────────────────────────────────
  async function sendMessage(text:string){
    const trimmed=text.trim()
    if(!trimmed||loading) return
    setInput('')
    if(inputRef.current) inputRef.current.style.height='auto'

    const userMsg:ChatMessage={id:crypto.randomUUID(),role:'user',content:trimmed,timestamp:new Date()}
    setMessages(prev=>[...prev,userMsg])
    setLoading(true)

    try{
      const {data:sd}=await supabase.auth.getSession()
      const token=sd.session?.access_token
      if(!token) throw new Error('No session')

      const res=await fetch('/api/support/chat',{
        method:'POST',
        headers:{'Content-Type':'application/json',Authorization:`Bearer ${token}`},
        body:JSON.stringify({
          message:trimmed,
          chat_id:chatId,
          history:messages.map(m=>({role:m.role,content:m.content})),
          language,
          user_context: liveCtx ? ctxToString(liveCtx,language) : '',
        }),
      })
      if(!res.ok) throw new Error(`API ${res.status}`)
      const data=await res.json() as {reply:string;escalate?:boolean;suggested_actions?:Array<{label:string;route:string}>}

      if(data.escalate){
        const mailto=buildMailto(userEmail,trimmed,data.reply)
        setMessages(prev=>[...prev,{
          id:crypto.randomUUID(),role:'assistant',
          content:data.reply+'\n\n'+(language==='sw'
            ?`Bonyeza kitufe hapa chini kutuma barua pepe kutoka kwa akaunti yako (${userEmail}).`
            :`Tap below to email our team from your account (${userEmail}).`),
          escalated:true,escalateMailto:mailto,suggested_actions:[],timestamp:new Date(),
        }])
      } else {
        setMessages(prev=>[...prev,{
          id:crypto.randomUUID(),role:'assistant',
          content:data.reply,suggested_actions:data.suggested_actions??[],timestamp:new Date(),
        }])
      }
    } catch {
      const mailto=buildMailto(userEmail,trimmed,'(Connection error)')
      setMessages(prev=>[...prev,{
        id:crypto.randomUUID(),role:'assistant',
        content:t.errorMsg,escalated:true,escalateMailto:mailto,
        suggested_actions:[],timestamp:new Date(),
      }])
    } finally {
      setLoading(false)
    }
  }

  function handleKeyDown(e:React.KeyboardEvent<HTMLTextAreaElement>){
    if(e.key==='Enter'&&!e.shiftKey){e.preventDefault();sendMessage(input)}
  }

  function downloadChat(){
    const txt=messages.map(m=>`[${m.role.toUpperCase()}]\n${m.content}`).join('\n\n')
    const a=Object.assign(document.createElement('a'),{
      href:URL.createObjectURL(new Blob([txt],{type:'text/plain'})),
      download:`miliki-support-${new Date().toISOString().slice(0,10)}.txt`,
    })
    a.click(); setMenuOpen(false)
  }
  async function emailChat(){
    setMenuOpen(false)
    // Build plain-text transcript
    const transcript = messages
      .map(m=>`[${m.role==='user'?'You':'MILIKI Assistant'}]\n${m.content}`)
      .join('\n\n---\n\n')

    try {
      const {data:sd} = await supabase.auth.getSession()
      const token = sd.session?.access_token
      if (!token) throw new Error('No session')

      // Send via Supabase edge function — auto-fetches the user's account email server-side
      const res = await fetch(
        `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/email-chat`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ transcript }),
        }
      )

      if (!res.ok) throw new Error(`Email API ${res.status}`)

      // Inject a confirmation message into the chat
      setMessages(prev=>[...prev,{
        id: crypto.randomUUID(),
        role: 'assistant',
        content: language==='sw'
          ? `✅ Mazungumzo yametumwa kwa barua pepe yako (${userEmail}). Angalia kisanduku chako cha barua pepe.`
          : `✅ Chat transcript sent to your inbox (${userEmail}). Check your email shortly.`,
        suggested_actions: [],
        timestamp: new Date(),
      }])
    } catch (err) {
      console.error('[MILIKI] Email chat failed:', err)
      // Graceful fallback — open mailto only if the API call failed
      const b = encodeURIComponent(messages.map(m=>`[${m.role.toUpperCase()}] ${m.content}`).join('\n\n'))
      window.open(`mailto:${SUPPORT_EMAIL}?subject=MILIKI Chat Export&body=${b}`)
    }
  }
  function clearConversation(){setMessages([]);setMenuOpen(false)}

  return(
    <>
      <style>{GLOBAL_CSS}</style>

      {/* ═══ FAB — strict /profile only ═══ */}
      {!open&&isProfileTab&&(
        <div style={{position:'fixed',bottom:80,right:16,zIndex:1000}}>
          <span style={{
            position:'absolute',inset:-5,borderRadius:'50%',
            border:`2px solid ${C.green}`,
            animation:'mk-pulse-ring 2.4s cubic-bezier(.215,.61,.355,1) infinite',
            pointerEvents:'none',
          }}/>
          <button className="mk-fab" onClick={()=>setOpen(true)}
            aria-label="Open MILIKI Help & Support"
            style={{
              width:58,height:58,borderRadius:'50%',border:'none',
              background:`linear-gradient(145deg,#EDD45A 0%,${C.gold} 40%,${C.goldDim} 100%)`,
              display:'flex',alignItems:'center',justifyContent:'center',
              cursor:'pointer',position:'relative',
            }}>
            <Headphones size={26} color="#0A0800" strokeWidth={2}/>
            <span className="mk-247">24/7</span>
          </button>
        </div>
      )}

      {/* ═══ CHAT PANEL ═══ */}
      {open&&(
        <div style={{
          position:'fixed',inset:0,zIndex:1001,
          display:'flex',alignItems:'flex-end',
          background:'rgba(0,0,0,0.76)',backdropFilter:'blur(10px)',
        }}
          onClick={e=>{if(e.target===e.currentTarget)setOpen(false)}}
        >
          <div className="mk-panel" style={{
            width:'100%',maxHeight:'93vh',
            background: isDay
              ? `linear-gradient(180deg,${C.headerBg} 0%,${C.panelBg} 6%,${C.panelBg} 100%)`
              : `linear-gradient(180deg,rgba(6,4,0,.98) 0%,rgba(10,7,2,.97) 6%,rgba(10,7,2,.97) 100%)`,
            borderRadius:'26px 26px 0 0',
            border:`1px solid ${C.goldBorder}`,borderBottom:'none',
            display:'flex',flexDirection:'column',overflow:'hidden',
            boxShadow: isDay
              ? `0 -28px 90px rgba(0,0,0,.22),0 -1px 0 rgba(122,90,10,.35),inset 0 1px 0 rgba(122,90,10,.28)`
              : `0 -28px 90px rgba(0,0,0,.85),0 -1px 0 rgba(212,175,55,.25),inset 0 1px 0 rgba(212,175,55,.22)`,
          }}>
            {/* Animated shimmer top bar */}
            <div className="mk-shimmer-bar"/>

            {/* ─── HEADER ─── */}
            <div style={{
              background: isDay
                ? `linear-gradient(180deg,${C.headerBg},${C.panelMid})`
                : `linear-gradient(180deg,rgba(8,6,0,.98),rgba(14,10,2,.96))`,
              borderBottom:`1px solid ${C.goldBorder}`,
              padding:'15px 16px 13px',display:'flex',alignItems:'center',gap:12,flexShrink:0,
              backdropFilter:'blur(12px)',
            }}>
              <MilikiAvatar size={44} glow palette={C}/>
              <div style={{flex:1,minWidth:0}}>
                <div style={{fontFamily:'Inter,sans-serif',fontWeight:800,fontSize:15.5,
                  color:C.gold,letterSpacing:'.015em',lineHeight:1.15,
                  textShadow: isDay ? '0 1px 8px rgba(122,90,10,.2)' : '0 1px 8px rgba(212,175,55,.25)'}}>
                  {t.name}
                </div>
                <div style={{display:'flex',alignItems:'center',gap:5,marginTop:4}}>
                  <span style={{width:7,height:7,borderRadius:'50%',background:C.green,
                    boxShadow:`0 0 0 2px rgba(16,185,129,.2),0 0 9px ${C.green}`,flexShrink:0}}/>
                  <span style={{fontFamily:'Inter,sans-serif',fontSize:11,color:C.green,fontWeight:600,
                    letterSpacing:'.02em'}}>
                    {t.online}
                  </span>
                </div>
              </div>

              {/* 3-dot menu */}
              <div ref={menuRef} style={{position:'relative'}}>
                <button onClick={()=>setMenuOpen(v=>!v)} aria-label="Options"
                  style={{background:'transparent',border:'none',cursor:'pointer',
                    padding:6,borderRadius:8,display:'flex',color:C.muted}}>
                  <MoreVertical size={18}/>
                </button>

                {menuOpen&&(
                  <div className="mk-menu" style={{
                    position:'absolute',top:'110%',right:0,width:248,
                    background: isDay ? C.menuBg : 'rgba(10,8,2,.98)',
                    border:`1px solid ${C.goldBorder}`,
                    borderRadius:18,overflow:'hidden',zIndex:20,
                    backdropFilter:'blur(20px)',WebkitBackdropFilter:'blur(20px)',
                    boxShadow: isDay
                      ? '0 16px 60px rgba(0,0,0,.22),0 2px 8px rgba(0,0,0,.10)'
                      : '0 16px 60px rgba(0,0,0,.88),0 2px 8px rgba(212,175,55,.06)',
                  }}>
                    <div style={{padding:'13px 16px 9px',fontFamily:'Inter,sans-serif',
                      fontSize:9.5,fontWeight:900,letterSpacing:'.16em',color:C.gold,
                      textTransform:'uppercase',borderBottom:`1px solid ${C.goldFaint}`}}>
                      {t.options}
                    </div>

                    {[
                      {icon:<Mail size={14} color={C.muted}/>,    label:t.emailChat, fn:emailChat},
                      {icon:<Download size={14} color={C.muted}/>,label:t.download,  fn:downloadChat},
                    ].map(({icon,label,fn})=>(
                      <button key={label} className="mk-menu-item" onClick={fn} style={{
                        width:'100%',background:'transparent',border:'none',
                        padding:'12px 16px',display:'flex',alignItems:'center',
                        gap:11,cursor:'pointer',
                      }}>
                        {icon}
                        <span style={{fontFamily:'Inter',fontSize:13.5,fontWeight:500,color:C.white}}>{label}</span>
                      </button>
                    ))}

                    <button className="mk-menu-item" onClick={clearConversation} style={{
                      width:'100%',background:'transparent',border:'none',
                      padding:'12px 16px',display:'flex',alignItems:'center',
                      gap:11,cursor:'pointer',borderTop:`1px solid ${C.goldFaint}`,
                    }}>
                      <Trash2 size={14} color={C.red}/>
                      <span style={{fontFamily:'Inter',fontSize:13.5,fontWeight:500,color:C.red}}>{t.clear}</span>
                    </button>

                    <div style={{borderTop:`1px solid ${C.goldFaint}`,padding:'12px 16px'}}>
                      <div style={{display:'flex',alignItems:'center',gap:6,marginBottom:10}}>
                        <Globe size={13} color={C.gold}/>
                        <span style={{fontFamily:'Inter',fontSize:10,fontWeight:800,
                          color:C.gold,letterSpacing:'.12em',textTransform:'uppercase'}}>
                          {t.language}
                        </span>
                      </div>
                      <div style={{display:'flex',
                        background: isDay ? 'rgba(0,0,0,.07)' : 'rgba(255,255,255,.06)',
                        borderRadius:99,padding:3,border:`1px solid ${C.goldBorder}`}}>
                        {(['en','sw'] as Language[]).map(lang=>(
                          <button key={lang} onClick={()=>changeLang(lang)} style={{
                            flex:1,padding:'8px 0',borderRadius:99,border:'none',cursor:'pointer',
                            fontFamily:'Inter',fontSize:13,fontWeight:700,
                            background:language===lang
                              ?'linear-gradient(135deg,#065F46,#047857)':'transparent',
                            color:language===lang?'#34D399':C.muted,transition:'all .22s',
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
              <button onClick={()=>setOpen(false)} aria-label="Close"
                style={{
                  background: isDay ? 'rgba(0,0,0,.10)' : 'rgba(255,255,255,.08)',
                  border:`1px solid ${C.goldBorder}`,
                  width:34,height:34,borderRadius:10,display:'flex',
                  alignItems:'center',justifyContent:'center',
                  cursor:'pointer',color:C.white,flexShrink:0,
                  transition:'background .16s,transform .14s',
                }}>
                <X size={16} strokeWidth={2.2}/>
              </button>
            </div>

            {/* ─── Live context bar ─── */}
            <div className="mk-ctx">
              {ctxState==='loading'&&(
                <>
                  <span className="mk-ctx-live" style={{background:C.gold,boxShadow:`0 0 5px ${C.gold}`}}/>
                  {t.syncing}
                </>
              )}
              {ctxState==='ready'&&liveCtx&&(
                <>
                  <span className="mk-ctx-live"/>
                  {t.synced(liveCtx)}
                </>
              )}
            </div>

            {/* ─── FEED with premium animated bg ─── */}
            <div className="mk-feed-wrap">
              <div className="mk-orb mk-orb-1"/>
              <div className="mk-orb mk-orb-2"/>
              <div className="mk-orb mk-orb-3"/>

              <div ref={scrollRef} className="mk-feed-scroll mk-scroll"
                style={{
                  padding:'14px 14px',display:'flex',flexDirection:'column',gap:10,
                  background:'transparent',
                }}>

                {/* Timestamp */}
                {!initialising&&(
                  <div style={{display:'flex',alignItems:'center',gap:5,
                    justifyContent:'center',padding:'2px 0 8px',flexShrink:0}}>
                    <Clock size={11} color={C.muted}/>
                    <span style={{fontFamily:'Inter,sans-serif',fontSize:11,
                      color:C.muted,letterSpacing:'.025em'}}>
                      {fmt(chatStart,language)}
                    </span>
                  </div>
                )}

                {/* Empty state */}
                {!initialising&&messages.length===0&&(
                  <>
                    <div style={{textAlign:'center',padding:'20px 16px 10px'}}>
                      <div style={{display:'flex',justifyContent:'center',marginBottom:16,
                        filter: isDay ? 'drop-shadow(0 4px 16px rgba(122,90,10,.28))' : 'drop-shadow(0 4px 16px rgba(212,175,55,.32))'}}>
                        <MilikiAvatar size={68} glow palette={C}/>
                      </div>
                      <p style={{fontFamily:'Inter,sans-serif',fontWeight:800,fontSize:19,
                        color:C.white,margin:'0 0 8px',letterSpacing:'-.01em',
                        textShadow: isDay
                          ? '0 2px 20px rgba(122,90,10,.25)'
                          : '0 2px 20px rgba(212,175,55,.20)'}}>
                        {t.howHelp}
                      </p>
                      <p style={{fontFamily:'Inter,sans-serif',fontSize:13.5,color:C.muted,
                        lineHeight:1.7,margin:0,maxWidth:270,marginInline:'auto'}}>
                        {t.subtitle}
                      </p>
                    </div>

                    {/* Divider */}
                    <div style={{height:1,margin:'4px 4px 12px',
                      background: isDay
                        ? 'linear-gradient(90deg,transparent,rgba(122,90,10,.28),transparent)'
                        : 'linear-gradient(90deg,transparent,rgba(212,175,55,.22),transparent)'}}/>

                    <div>
                      <div style={{fontFamily:'Inter,sans-serif',fontSize:9.5,fontWeight:900,
                        letterSpacing:'.20em',color:C.gold,textTransform:'uppercase',
                        marginBottom:10,paddingLeft:4,opacity:.85}}>
                        {t.suggested}
                      </div>
                      <div style={{display:'flex',flexDirection:'column',gap:9}}>
                        {t.prompts.map((p,i)=>(
                          <button key={p} className="mk-chip"
                            onClick={()=>sendMessage(p)} disabled={loading}
                            style={{
                              background: isDay
                                ? 'rgba(255,255,255,.62)'
                                : 'rgba(255,255,255,.04)',
                              border:`1.5px solid ${C.goldBorder}`,
                              borderRadius:99,padding:'12px 18px',
                              fontSize:13.5,fontWeight:600,color:C.white,
                              fontFamily:'Inter,sans-serif',
                              display:'flex',alignItems:'center',gap:11,
                              textAlign:'left',opacity:loading?.45:1,
                              backdropFilter:'blur(8px)',WebkitBackdropFilter:'blur(8px)',
                              boxShadow: isDay
                                ? '0 2px 12px rgba(0,0,0,.08)'
                                : '0 2px 12px rgba(0,0,0,.25)',
                              animationDelay:`${i*60}ms`,
                            }}>
                            <span style={{width:8,height:8,borderRadius:'50%',flexShrink:0,
                              background:DOT_COLORS[i%DOT_COLORS.length],
                              boxShadow:`0 0 8px ${DOT_COLORS[i%DOT_COLORS.length]}88`}}/>
                            {p}
                          </button>
                        ))}
                      </div>
                    </div>
                  </>
                )}

                {initialising&&(
                  <div style={{textAlign:'center',padding:'40px 0',
                    fontFamily:'Inter',fontSize:13,color:C.muted}}>
                    {t.loading}
                  </div>
                )}

                {/* Messages */}
                {!initialising&&messages.map(msg=>(
                  <div key={msg.id} className="mk-msg" style={{
                    display:'flex',flexDirection:'column',gap:4,
                    alignItems:msg.role==='user'?'flex-end':'flex-start',
                  }}>
                    <div style={{
                      display:'flex',alignItems:'flex-end',gap:8,maxWidth:'84%',
                      flexDirection:msg.role==='user'?'row-reverse':'row',
                    }}>
                      {msg.role==='assistant'&&<MilikiAvatar size={28} palette={C}/>}

                      <div style={msg.role==='user'?{
                        background:`linear-gradient(135deg,${C.gold} 0%,${C.goldDim} 100%)`,
                        color:'#0A0800',borderRadius:'18px 4px 18px 18px',
                        padding:'11px 15px',fontSize:13.5,fontWeight:600,lineHeight:1.55,
                        wordBreak:'break-word',fontFamily:'Inter,sans-serif',
                        boxShadow: isDay
                          ? '0 3px 16px rgba(122,90,10,.35)'
                          : '0 3px 16px rgba(212,175,55,.30)',
                        letterSpacing:'.005em',
                      }:{
                        background:C.bubbleBot,border:`1px solid ${C.bubbleBotBdr}`,
                        backdropFilter:'blur(14px)',WebkitBackdropFilter:'blur(14px)',
                        color:C.white,borderRadius:'4px 18px 18px 18px',
                        padding:'12px 15px',fontSize:13.5,lineHeight:1.72,
                        wordBreak:'break-word',fontFamily:'Inter,sans-serif',
                        letterSpacing:'.005em',
                        boxShadow: isDay
                          ? '0 3px 16px rgba(0,0,0,.10),inset 0 1px 0 rgba(255,255,255,.75)'
                          : '0 4px 28px rgba(0,0,0,.50),inset 0 1px 0 rgba(255,255,255,.06)',
                      }}>
                        {msg.content}
                        {msg.escalated&&msg.escalateMailto&&(
                          <div style={{marginTop:10}}>
                            <a href={msg.escalateMailto} className="mk-esc">
                              <Mail size={12}/>{t.emailBtn}
                            </a>
                            <div style={{marginTop:5,fontFamily:'Inter',fontSize:10,color:C.mutedMid}}>
                              {t.emailNote(userEmail)}
                            </div>
                          </div>
                        )}
                      </div>
                    </div>

                    {msg.role==='assistant'&&!!msg.suggested_actions?.length&&(
                      <div style={{display:'flex',flexWrap:'wrap',gap:7,paddingLeft:36,marginTop:2}}>
                        {msg.suggested_actions.map((a,i)=>(
                          <button key={i} className="mk-chip"
                            onClick={()=>{setOpen(false);router.navigate({to:a.route})}}
                            style={{
                              background: isDay ? 'rgba(122,90,10,.10)' : 'rgba(212,175,55,.07)',
                              border:`1.5px solid ${C.goldBorder}`,
                              borderRadius:99,padding:'6px 13px',fontSize:12,fontWeight:600,
                              color:C.gold,cursor:'pointer',fontFamily:'Inter,sans-serif',
                              display:'flex',alignItems:'center',gap:5,
                              boxShadow: isDay ? '0 2px 8px rgba(122,90,10,.12)' : 'none',
                            }}>
                            {a.label}<ChevronRight size={11} strokeWidth={2.5}/>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                ))}

                {loading&&(
                  <div className="mk-msg" style={{display:'flex',alignItems:'flex-end',gap:8}}>
                    <MilikiAvatar size={28} palette={C}/>
                    <div style={{background:C.bubbleBot,border:`1px solid ${C.bubbleBotBdr}`,
                      backdropFilter:'blur(12px)',WebkitBackdropFilter:'blur(12px)',
                      borderRadius:'3px 16px 16px 16px',
                      padding:'12px 16px',display:'flex',alignItems:'center',gap:5}}>
                      <span className="mk-dot" style={{background:C.gold}}/>
                      <span className="mk-dot" style={{background:C.gold}}/>
                      <span className="mk-dot" style={{background:C.gold}}/>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* ─── INPUT ─── */}
            <div style={{
              borderTop:`1px solid ${C.goldBorder}`,
              padding:'11px 13px',
              display:'flex',alignItems:'flex-end',gap:9,
              background: isDay
                ? `linear-gradient(180deg,${C.panelMid},${C.headerBg})`
                : `linear-gradient(180deg,rgba(10,7,2,.97),rgba(6,4,0,.99))`,
              flexShrink:0,
              backdropFilter:'blur(12px)',
            }}>
              <button title={t.voice} aria-label={t.voice}
                style={{background:'transparent',border:'none',cursor:'pointer',
                  padding:8,color:C.muted,flexShrink:0,display:'flex',alignItems:'center',
                  transition:'color .16s'}}>
                <Mic size={19} strokeWidth={1.8}/>
              </button>

              <textarea ref={inputRef} className="mk-input"
                value={input}
                onChange={e=>{
                  setInput(e.target.value)
                  e.target.style.height='auto'
                  e.target.style.height=`${Math.min(e.target.scrollHeight,110)}px`
                }}
                onKeyDown={handleKeyDown}
                placeholder={t.placeholder} rows={1}
                style={{
                  flex:1,
                  background: isDay ? C.inputBg : 'rgba(20,15,5,.85)',
                  border:`1.5px solid ${C.goldBorder}`,
                  borderRadius:26,padding:'10px 16px',fontSize:13.5,
                  fontFamily:'Inter,sans-serif',color:C.white,
                  resize:'none',lineHeight:1.55,maxHeight:110,overflowY:'auto',
                  caretColor:C.gold,
                  backdropFilter:'blur(8px)',
                }}/>

              <button className="mk-send" onClick={()=>sendMessage(input)}
                disabled={!hasInput} aria-label="Send"
                style={{
                  width:44,height:44,borderRadius:'50%',border:'none',
                  background:hasInput
                    ?`linear-gradient(135deg,${C.goldBright} 0%,${C.gold} 50%,${C.goldDim} 100%)`
                    :C.goldFaint,
                  display:'flex',alignItems:'center',justifyContent:'center',
                  cursor:hasInput?'pointer':'not-allowed',flexShrink:0,
                  boxShadow:hasInput ? isDay
                    ? '0 4px 18px rgba(122,90,10,.45)'
                    : '0 4px 18px rgba(212,175,55,.45)' : 'none',
                }}>
                <Send size={16} color={hasInput?'#0A0800': isDay ? 'rgba(122,90,10,.3)' : 'rgba(212,175,55,.3)'} strokeWidth={2.5}/>
              </button>
            </div>

            {/* ─── WATERMARK ─── */}
            <div style={{
              background: isDay
                ? `linear-gradient(180deg,${C.headerBg},${C.panelMid})`
                : `linear-gradient(180deg,rgba(6,4,0,.99),rgba(4,3,0,1))`,
              flexShrink:0,paddingBottom:12,
            }}>
              <div style={{height:1,margin:'0 20px 10px',
                background: isDay
                  ? `linear-gradient(90deg,transparent,rgba(122,90,10,.38),transparent)`
                  : `linear-gradient(90deg,transparent,rgba(212,175,55,.30),transparent)`}}/>
              <div style={{display:'flex',alignItems:'center',justifyContent:'center',gap:7,paddingBottom:2}}>
                <KenyaFlag/>
                <span style={{fontFamily:'Inter,sans-serif',fontSize:11,fontWeight:800,
                  letterSpacing:'.05em',
                  background:`linear-gradient(90deg,${C.gold},${C.goldBright},${C.goldDim})`,
                  WebkitBackgroundClip:'text',WebkitTextFillColor:'transparent'}}>
                  {t.powered}
                </span>
              </div>
              <div style={{textAlign:'center',marginTop:5,fontFamily:'Inter,sans-serif',
                fontSize:10.5,color:C.muted}}>
                {t.needHuman}{' '}
                <a href={`mailto:${SUPPORT_EMAIL}`}
                  style={{color:C.gold,textDecoration:'none',fontWeight:600}}>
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
