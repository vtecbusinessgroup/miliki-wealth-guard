// File location in your repo: src/components/SupportChat/SupportChatButton.tsx
//
// v4 — Profile-tab only FAB · Headphones icon · Auto email escalation
//
// Changes from v3:
//  1. FAB only visible when pathname starts with /profile
//  2. FAB icon changed to Lucide Headphones
//  3. When API returns { escalate: true } OR on network error, bot message
//     instructs the user to send a pre-filled mailto: from their account email
//
// Usage: <SupportChatButton /> in root layout — same as before.

import { useEffect, useRef, useState } from 'react'
import { useRouter, useLocation } from '@tanstack/react-router'
import {
  X, Send, Mic, MoreVertical, Mail, Download, Trash2,
  Globe, ChevronRight, Clock, Headphones,
} from 'lucide-react'
import { supabase } from '@/integrations/supabase/client'
import { useTheme } from '@/hooks/useTheme'
import { useAuth } from '@/hooks/useAuth'

// ── Types ──────────────────────────────────────────────────────────
interface ChatMessage {
  id: string
  role: 'user' | 'assistant'
  content: string
  suggested_actions?: Array<{ label: string; route: string }>
  // When true the message includes a mailto escalation CTA
  escalated?: boolean
  escalateMailto?: string
  timestamp?: Date
}

type Language = 'en' | 'sw'

// ── Colour palette ────────────────────────────────────────────────
const C = {
  gold:             '#D4AF37',
  goldDim:          '#A8860C',
  goldFaint:        'rgba(212,175,55,0.18)',
  goldBorder:       'rgba(212,175,55,0.22)',
  panelBg:          '#0C0A06',
  panelMid:         '#110E08',
  headerBg:         '#080600',
  inputBg:          '#1C180F',
  menuBg:           '#111008',
  bubbleBot:        '#131C2E',
  bubbleBotBorder:  'rgba(80,120,200,0.18)',
  white:            '#F5F3EE',
  muted:            'rgba(245,243,238,0.42)',
  mutedMid:         'rgba(245,243,238,0.28)',
  green:            '#10B981',
  greenGlow:        'rgba(16,185,129,0.22)',
}

const DOT_COLORS = [C.green, C.gold, C.green, C.gold]

const SUGGESTED_PROMPTS = [
  '📊 How is my budget this month?',
  'How do I upgrade my plan?',
  'Where is my Account ID?',
  'I found a bug.',
]

// ── FAB visibility: profile tab only ─────────────────────────────
// Show the support FAB ONLY when the user is on the /profile route.
const FAB_ALLOWED_ROUTES = ['/profile']

// Routes where the chat panel itself should never appear
const PANEL_HIDDEN_ROUTES = ['/miliki-ai', '/mali']

const SUPPORT_EMAIL = 'support@vtecgroup.co.ke'

// ── CSS ───────────────────────────────────────────────────────────
const GLOBAL_CSS = `
@keyframes mk-dot-bounce {
  0%,80%,100% { transform:translateY(0);    opacity:0.35; }
  40%         { transform:translateY(-6px); opacity:1; }
}
@keyframes mk-pulse-ring {
  0%   { transform:scale(1);   opacity:0.75; }
  70%  { transform:scale(1.6); opacity:0; }
  100% { transform:scale(1.6); opacity:0; }
}
@keyframes mk-slide-up {
  from { transform:translateY(100%); opacity:0; }
  to   { transform:translateY(0);    opacity:1; }
}
@keyframes mk-fade-msg {
  from { opacity:0; transform:translateY(5px); }
  to   { opacity:1; transform:translateY(0); }
}
@keyframes mk-menu-drop {
  from { opacity:0; transform:translateY(6px) scale(0.97); }
  to   { opacity:1; transform:translateY(0)   scale(1); }
}
@keyframes mk-avatar-glow {
  0%,100% { box-shadow:0 0 8px rgba(212,175,55,0.25); }
  50%     { box-shadow:0 0 18px rgba(212,175,55,0.45); }
}
.mk-dot {
  display:inline-block; width:7px; height:7px; border-radius:50%;
  animation:mk-dot-bounce 1.3s infinite ease-in-out;
}
.mk-dot:nth-child(2) { animation-delay:0.22s; }
.mk-dot:nth-child(3) { animation-delay:0.44s; }
.mk-panel  { animation:mk-slide-up  0.3s cubic-bezier(0.22,1,0.36,1); }
.mk-msg    { animation:mk-fade-msg  0.22s ease-out; }
.mk-menu   { animation:mk-menu-drop 0.18s ease-out; }
.mk-scroll::-webkit-scrollbar { width:3px; }
.mk-scroll::-webkit-scrollbar-track { background:transparent; }
.mk-scroll::-webkit-scrollbar-thumb { background:rgba(212,175,55,0.2); border-radius:4px; }
.mk-input { transition:border-color 0.2s, box-shadow 0.2s; }
.mk-input:focus {
  outline:none;
  border-color:rgba(212,175,55,0.55) !important;
  box-shadow:0 0 0 3px rgba(212,175,55,0.08) !important;
}
.mk-chip { transition:background 0.14s, border-color 0.14s; cursor:pointer; }
.mk-chip:hover:not(:disabled) {
  background:rgba(212,175,55,0.09) !important;
  border-color:rgba(212,175,55,0.45) !important;
}
.mk-fab { transition:transform 0.18s, box-shadow 0.18s; }
.mk-fab:hover { transform:scale(1.08); }
.mk-send { transition:background 0.18s, transform 0.14s; }
.mk-send:hover:not(:disabled) { transform:scale(1.09); }
.mk-menu-item { transition:background 0.1s; }
.mk-menu-item:hover { background:rgba(212,175,55,0.05) !important; }
.mk-avatar-glow { animation:mk-avatar-glow 3s ease-in-out infinite; }
/* Escalation CTA button */
.mk-escalate-btn {
  display:inline-flex; align-items:center; gap:6px;
  margin-top:10px;
  padding:8px 14px;
  border-radius:99px;
  border:1px solid rgba(212,175,55,0.35);
  background:transparent;
  color:#D4AF37;
  font-family:Inter,sans-serif; font-size:12px; font-weight:600;
  cursor:pointer;
  transition:background 0.14s, border-color 0.14s;
}
.mk-escalate-btn:hover {
  background:rgba(212,175,55,0.1);
  border-color:rgba(212,175,55,0.55);
}
`

// ── Helpers ───────────────────────────────────────────────────────
function formatTimestamp(d: Date) {
  return d.toLocaleString('en-KE', {
    day: '2-digit', month: 'short', year: 'numeric',
    hour: '2-digit', minute: '2-digit', hour12: true,
  })
}

function buildEscalateMailto(userEmail: string, userMessage: string, botReply: string) {
  const subject = encodeURIComponent('MILIKI Support Request')
  const body = encodeURIComponent(
    `Hi MILIKI Support,\n\nI need help with the following:\n\n"${userMessage}"\n\n` +
    `The assistant responded:\n"${botReply}"\n\n` +
    `Please assist me further.\n\nThank you,\n${userEmail}`
  )
  return `mailto:${SUPPORT_EMAIL}?subject=${subject}&body=${body}`
}

// ── Kenya Flag SVG ────────────────────────────────────────────────
function KenyaFlag({ width = 20, height = 13 }: { width?: number; height?: number }) {
  return (
    <svg width={width} height={height} viewBox="0 0 30 20"
      style={{ display: 'inline-block', borderRadius: 2, flexShrink: 0 }}
      aria-label="Kenya flag">
      <rect x="0" y="0"  width="30" height="8"  fill="#000000" />
      <rect x="0" y="7"  width="30" height="2"  fill="#FFFFFF" />
      <rect x="0" y="8"  width="30" height="6"  fill="#BB0000" />
      <rect x="0" y="13" width="30" height="2"  fill="#FFFFFF" />
      <rect x="0" y="14" width="30" height="6"  fill="#006600" />
      <ellipse cx="15" cy="10" rx="3.2" ry="5.5" fill="#FFFFFF" stroke="#000" strokeWidth="0.4" />
      <ellipse cx="15" cy="10" rx="2"   ry="4"   fill="#BB0000" />
      <line x1="15" y1="1" x2="15" y2="19" stroke="#FFFFFF" strokeWidth="0.7" />
    </svg>
  )
}

// ── MILIKI Avatar (MW shield badge) ──────────────────────────────
function MilikiAvatar({ size = 36, glow = false }: { size?: number; glow?: boolean }) {
  const inner = size * 0.72
  return (
    <div
      className={glow ? 'mk-avatar-glow' : ''}
      style={{
        width: size, height: size, borderRadius: '50%',
        background: `linear-gradient(135deg, ${C.gold} 0%, ${C.goldDim} 100%)`,
        padding: 1.5, flexShrink: 0, position: 'relative',
      }}
    >
      <div style={{
        width: '100%', height: '100%', borderRadius: '50%',
        background: 'radial-gradient(circle at 35% 30%, #2A2010 0%, #0E0B04 100%)',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        overflow: 'hidden',
      }}>
        <svg width={inner} height={inner} viewBox="0 0 36 36" fill="none">
          <path d="M18 3L4 9V20C4 27.5 11 33 18 35C25 33 32 27.5 32 20V9L18 3Z"
            fill="url(#av-shield)" opacity="0.9" />
          <text x="18" y="24" textAnchor="middle" fontFamily="Georgia,serif"
            fontWeight="700" fontSize="13" fill="#0A0800" letterSpacing="-0.5">
            MW
          </text>
          <defs>
            <linearGradient id="av-shield" x1="4" y1="3" x2="32" y2="35" gradientUnits="userSpaceOnUse">
              <stop stopColor="#D4AF37" />
              <stop offset="0.5" stopColor="#E8C84A" />
              <stop offset="1" stopColor="#A8860C" />
            </linearGradient>
          </defs>
        </svg>
      </div>
    </div>
  )
}

// ═══════════════════════════════════════════════════════════════════
export function SupportChatButton() {
  // ✅ ALL hooks at the top — no exceptions
  const theme    = useTheme()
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

  const scrollRef = useRef<HTMLDivElement>(null)
  const inputRef  = useRef<HTMLTextAreaElement>(null)
  const menuRef   = useRef<HTMLDivElement>(null)

  // ── Derived visibility flags ──────────────────────────────────
  // FAB only on /profile tab
  const onProfileTab  = FAB_ALLOWED_ROUTES.some(r => location.pathname.startsWith(r))
  // Panel itself hidden on AI / Mali routes
  const panelHidden   = PANEL_HIDDEN_ROUTES.some(r => location.pathname.startsWith(r))

  // ── Bootstrap ─────────────────────────────────────────────────
  useEffect(() => {
    if (!open) return
    let cancelled = false
    async function bootstrap() {
      setInitialising(true)
      try {
        const { data: sd } = await supabase.auth.getSession()
        const userId = sd.session?.user?.id
        if (!userId) { setInitialising(false); return }

        const { data: existing } = await supabase
          .from('support_chats')
          .select('id, messages, created_at')
          .eq('user_id', userId)
          .eq('status', 'open')
          .order('created_at', { ascending: false })
          .limit(1)
          .maybeSingle()

        if (cancelled) return

        if (existing) {
          setChatId(existing.id)
          setChatStart(new Date(existing.created_at ?? Date.now()))
          const stored = (existing.messages ?? []) as Array<{
            role: string; content: string; suggested_actions?: any[]; timestamp?: string
          }>
          setMessages(stored.map(m => ({
            id: crypto.randomUUID(),
            role: m.role as 'user' | 'assistant',
            content: m.content,
            suggested_actions: m.suggested_actions ?? [],
            timestamp: m.timestamp ? new Date(m.timestamp) : undefined,
          })))
        } else {
          setChatStart(new Date())
          const { data: created } = await supabase
            .from('support_chats')
            .insert({ user_id: userId, messages: [], status: 'open' })
            .select('id')
            .single()
          if (!cancelled && created) { setChatId(created.id); setMessages([]) }
        }
      } finally {
        if (!cancelled) setInitialising(false)
      }
    }
    bootstrap()
    return () => { cancelled = true }
  }, [open])

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' })
  }, [messages, loading])

  useEffect(() => {
    if (open && !initialising) setTimeout(() => inputRef.current?.focus(), 120)
  }, [open, initialising])

  useEffect(() => {
    if (!menuOpen) return
    const h = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) setMenuOpen(false)
    }
    document.addEventListener('mousedown', h)
    return () => document.removeEventListener('mousedown', h)
  }, [menuOpen])

  // ✅ Early returns only after ALL hooks
  if (!user) return null
  if (panelHidden) return null

  const userEmail = user.email ?? ''

  // ── Send message ──────────────────────────────────────────────
  async function sendMessage(text: string) {
    const trimmed = text.trim()
    if (!trimmed || loading) return
    setInput('')
    if (inputRef.current) inputRef.current.style.height = 'auto'

    const userMsg: ChatMessage = {
      id: crypto.randomUUID(), role: 'user', content: trimmed, timestamp: new Date(),
    }
    setMessages(prev => [...prev, userMsg])
    setLoading(true)

    try {
      const { data: sd } = await supabase.auth.getSession()
      const token = sd.session?.access_token
      if (!token) throw new Error('No session')

      const res = await fetch('/api/support/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          message: trimmed,
          chat_id: chatId,
          history: messages.map(m => ({ role: m.role, content: m.content })),
          language,
        }),
      })

      if (!res.ok) throw new Error(`API ${res.status}`)

      const data = await res.json() as {
        reply: string
        escalate?: boolean
        suggested_actions?: Array<{ label: string; route: string }>
      }

      // ── Auto-escalation: API flagged it can't resolve ──────────
      if (data.escalate) {
        const mailto = buildEscalateMailto(userEmail, trimmed, data.reply)
        const escalationNote = language === 'sw'
          ? `Samahani, siwezi kusuluhisha hili moja kwa moja. Tafadhali tuma ombi lako kwa barua pepe kwa timu yetu — tumekuandalia ujumbe tayari. Bonyeza kitufe hapa chini kutuma kutoka kwa akaunti yako ya barua pepe (${userEmail}).`
          : `I wasn't able to resolve this directly. Please email our support team — I've pre-filled a message for you. Tap the button below to send it from your account email (${userEmail}).`

        setMessages(prev => [...prev, {
          id: crypto.randomUUID(), role: 'assistant',
          content: data.reply + '\n\n' + escalationNote,
          suggested_actions: [],
          escalated: true,
          escalateMailto: mailto,
          timestamp: new Date(),
        }])
      } else {
        setMessages(prev => [...prev, {
          id: crypto.randomUUID(), role: 'assistant',
          content: data.reply,
          suggested_actions: data.suggested_actions ?? [],
          timestamp: new Date(),
        }])
      }
    } catch {
      // Network / server error — always escalate to email
      const fallbackReply = language === 'sw'
        ? 'Samahani, kuna tatizo la muunganisho. Ombi lako limetumwa kwa barua pepe tayari — bonyeza kitufe hapa chini kukamilisha.'
        : "I couldn't connect right now. Tap below to email our team directly from your account — your message is pre-filled."
      const mailto = buildEscalateMailto(userEmail, trimmed, '(Connection error — assistant unavailable)')

      setMessages(prev => [...prev, {
        id: crypto.randomUUID(), role: 'assistant',
        content: fallbackReply,
        suggested_actions: [],
        escalated: true,
        escalateMailto: mailto,
        timestamp: new Date(),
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
      href: URL.createObjectURL(new Blob([txt], { type: 'text/plain' })),
      download: `miliki-chat-${new Date().toISOString().slice(0, 10)}.txt`,
    })
    a.click()
    setMenuOpen(false)
  }

  function emailChat() {
    const body = encodeURIComponent(messages.map(m => `[${m.role.toUpperCase()}] ${m.content}`).join('\n\n'))
    window.open(`mailto:${SUPPORT_EMAIL}?subject=MILIKI Chat Export&body=${body}`)
    setMenuOpen(false)
  }

  function clearConversation() { setMessages([]); setMenuOpen(false) }

  const hasInput = !!input.trim() && !loading

  return (
    <>
      <style>{GLOBAL_CSS}</style>

      {/* ══════════════════ FAB — profile tab only ══════════════════ */}
      {!open && onProfileTab && (
        <div style={{ position: 'fixed', bottom: 80, right: 16, zIndex: 1000 }}>
          {/* 24/7 pulse ring */}
          <span style={{
            position: 'absolute', inset: -5, borderRadius: '50%',
            border: `2px solid ${C.green}`,
            animation: 'mk-pulse-ring 2.2s cubic-bezier(0.215,0.61,0.355,1) infinite',
            pointerEvents: 'none',
          }} />
          <button
            className="mk-fab"
            onClick={() => setOpen(true)}
            aria-label="Open MILIKI Help & Support"
            style={{
              width: 56, height: 56, borderRadius: '50%', border: 'none',
              background: `linear-gradient(145deg, #E8C84A 0%, ${C.gold} 45%, ${C.goldDim} 100%)`,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              cursor: 'pointer', position: 'relative',
              boxShadow: `0 0 0 3px ${C.greenGlow}, 0 8px 28px rgba(212,175,55,0.45)`,
            }}
          >
            {/* ✅ Headphones icon as requested */}
            <Headphones size={24} color="#0A0800" strokeWidth={2} />
          </button>
        </div>
      )}

      {/* ══════════════════ CHAT PANEL ══════════════════ */}
      {open && (
        <div
          style={{
            position: 'fixed', inset: 0, zIndex: 1001,
            display: 'flex', alignItems: 'flex-end',
            background: 'rgba(0,0,0,0.72)',
            backdropFilter: 'blur(8px)',
          }}
          onClick={e => { if (e.target === e.currentTarget) setOpen(false) }}
        >
          <div
            className="mk-panel"
            style={{
              width: '100%', maxHeight: '92vh',
              background: `linear-gradient(180deg, ${C.headerBg} 0%, ${C.panelBg} 8%, ${C.panelBg} 100%)`,
              borderRadius: '22px 22px 0 0',
              border: `1px solid ${C.goldBorder}`, borderBottom: 'none',
              display: 'flex', flexDirection: 'column',
              overflow: 'hidden',
              boxShadow: '0 -16px 60px rgba(0,0,0,0.6), inset 0 1px 0 rgba(212,175,55,0.12)',
            }}
          >

            {/* ── HEADER ── */}
            <div style={{
              background: C.headerBg, borderBottom: `1px solid ${C.goldBorder}`,
              padding: '13px 16px',
              display: 'flex', alignItems: 'center', gap: 11, flexShrink: 0,
            }}>
              <MilikiAvatar size={42} glow />

              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{
                  fontFamily: 'Inter,sans-serif', fontWeight: 700,
                  fontSize: 14.5, color: C.gold, letterSpacing: '0.01em', lineHeight: 1.15,
                }}>
                  MILIKI Assistant
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 5, marginTop: 3 }}>
                  <span style={{
                    width: 7, height: 7, borderRadius: '50%',
                    background: C.green, boxShadow: `0 0 7px ${C.green}`, flexShrink: 0,
                  }} />
                  <span style={{ fontFamily: 'Inter,sans-serif', fontSize: 11, color: C.green, fontWeight: 500 }}>
                    Online now · 24/7
                  </span>
                </div>
              </div>

              {/* 3-dot menu */}
              <div ref={menuRef} style={{ position: 'relative' }}>
                <button onClick={() => setMenuOpen(v => !v)} aria-label="Chat options"
                  style={{
                    background: 'transparent', border: 'none', cursor: 'pointer',
                    padding: 6, borderRadius: 8, display: 'flex', alignItems: 'center', color: C.muted,
                  }}>
                  <MoreVertical size={18} />
                </button>

                {menuOpen && (
                  <div className="mk-menu" style={{
                    position: 'absolute', top: '110%', right: 0, width: 228,
                    background: C.menuBg, border: `1px solid ${C.goldBorder}`,
                    borderRadius: 14, overflow: 'hidden', zIndex: 20,
                    boxShadow: '0 10px 40px rgba(0,0,0,0.7)',
                  }}>
                    <div style={{
                      padding: '11px 14px 7px',
                      fontFamily: 'Inter,sans-serif', fontSize: 10,
                      fontWeight: 800, letterSpacing: '0.14em',
                      color: C.gold, textTransform: 'uppercase',
                      borderBottom: `1px solid ${C.goldFaint}`,
                    }}>Chat Options</div>

                    <button className="mk-menu-item" onClick={emailChat} style={{
                      width: '100%', background: 'transparent', border: 'none',
                      padding: '11px 14px', display: 'flex', alignItems: 'center',
                      gap: 10, cursor: 'pointer',
                    }}>
                      <Mail size={14} color={C.muted} />
                      <span style={{ fontFamily: 'Inter', fontSize: 13, color: C.muted }}>Email me this chat</span>
                    </button>

                    <button className="mk-menu-item" onClick={downloadChat} style={{
                      width: '100%', background: 'transparent', border: 'none',
                      padding: '11px 14px', display: 'flex', alignItems: 'center',
                      gap: 10, cursor: 'pointer',
                    }}>
                      <Download size={14} color={C.muted} />
                      <span style={{ fontFamily: 'Inter', fontSize: 13, color: C.muted }}>Download chat</span>
                    </button>

                    <button className="mk-menu-item" onClick={clearConversation} style={{
                      width: '100%', background: 'transparent', border: 'none',
                      padding: '11px 14px', display: 'flex', alignItems: 'center',
                      gap: 10, cursor: 'pointer', borderTop: `1px solid ${C.goldFaint}`,
                    }}>
                      <Trash2 size={14} color="#EF4444" />
                      <span style={{ fontFamily: 'Inter', fontSize: 13, color: '#EF4444' }}>Clear conversation</span>
                    </button>

                    <div style={{ borderTop: `1px solid ${C.goldFaint}`, padding: '11px 14px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 9 }}>
                        <Globe size={13} color={C.muted} />
                        <span style={{
                          fontFamily: 'Inter', fontSize: 10, fontWeight: 700,
                          color: C.muted, letterSpacing: '0.1em', textTransform: 'uppercase',
                        }}>Reply Language</span>
                      </div>
                      <div style={{
                        display: 'flex', background: 'rgba(255,255,255,0.04)',
                        borderRadius: 99, padding: 3, border: `1px solid ${C.goldFaint}`,
                      }}>
                        {(['en', 'sw'] as Language[]).map(lang => (
                          <button key={lang} onClick={() => setLanguage(lang)} style={{
                            flex: 1, padding: '6px 0', borderRadius: 99,
                            border: 'none', cursor: 'pointer',
                            fontFamily: 'Inter', fontSize: 12.5, fontWeight: 600,
                            background: language === lang ? 'linear-gradient(135deg,#065F46,#047857)' : 'transparent',
                            color: language === lang ? '#34D399' : C.muted,
                            transition: 'all 0.2s',
                          }}>
                            {lang === 'en' ? 'English' : 'Kiswahili'}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Close */}
              <button onClick={() => setOpen(false)} aria-label="Close chat"
                style={{
                  background: 'rgba(245,243,238,0.07)', border: 'none',
                  width: 32, height: 32, borderRadius: 9,
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  cursor: 'pointer', color: C.muted, flexShrink: 0,
                }}>
                <X size={16} />
              </button>
            </div>

            {/* ── FEED ── */}
            <div
              ref={scrollRef}
              className="mk-scroll"
              style={{
                flex: 1, overflowY: 'auto',
                padding: '14px 14px',
                display: 'flex', flexDirection: 'column', gap: 10,
                minHeight: 0,
                background: `linear-gradient(180deg,${C.panelMid} 0%,${C.panelBg} 100%)`,
              }}
            >
              {/* Timestamp */}
              {!initialising && (
                <div style={{
                  display: 'flex', alignItems: 'center', gap: 5,
                  justifyContent: 'center', padding: '2px 0 10px', flexShrink: 0,
                }}>
                  <Clock size={11} color={C.muted} />
                  <span style={{ fontFamily: 'Inter,sans-serif', fontSize: 11, color: C.muted, letterSpacing: '0.025em' }}>
                    {formatTimestamp(chatStart)}
                  </span>
                </div>
              )}

              {/* Empty state */}
              {!initialising && messages.length === 0 && (
                <>
                  <div style={{ textAlign: 'center', padding: '18px 16px 10px' }}>
                    <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 14 }}>
                      <MilikiAvatar size={60} glow />
                    </div>
                    <p style={{
                      fontFamily: 'Inter,sans-serif', fontWeight: 700,
                      fontSize: 17, color: C.white, margin: '0 0 6px',
                    }}>
                      How can we help?
                    </p>
                    <p style={{
                      fontFamily: 'Inter,sans-serif', fontSize: 12.5,
                      color: C.muted, lineHeight: 1.65, margin: 0,
                    }}>
                      Ask anything about your MILIKI account, budget, or features.
                    </p>
                  </div>

                  <div style={{ marginTop: 6 }}>
                    <div style={{
                      fontFamily: 'Inter,sans-serif', fontSize: 10, fontWeight: 800,
                      letterSpacing: '0.16em', color: C.muted, textTransform: 'uppercase',
                      marginBottom: 9, paddingLeft: 2,
                    }}>SUGGESTED</div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                      {SUGGESTED_PROMPTS.map((prompt, i) => (
                        <button
                          key={prompt}
                          className="mk-chip"
                          onClick={() => sendMessage(prompt)}
                          disabled={loading}
                          style={{
                            background: 'rgba(255,255,255,0.03)',
                            border: `1px solid ${C.goldBorder}`,
                            borderRadius: 99, padding: '10px 16px',
                            fontSize: 13, fontWeight: 500,
                            color: C.white, fontFamily: 'Inter,sans-serif',
                            display: 'flex', alignItems: 'center', gap: 10,
                            textAlign: 'left', opacity: loading ? 0.5 : 1,
                          }}
                        >
                          <span style={{
                            width: 7, height: 7, borderRadius: '50%', flexShrink: 0,
                            background: DOT_COLORS[i % DOT_COLORS.length],
                            boxShadow: `0 0 5px ${DOT_COLORS[i % DOT_COLORS.length]}55`,
                          }} />
                          {prompt}
                        </button>
                      ))}
                    </div>
                  </div>
                </>
              )}

              {/* Loading skeleton */}
              {initialising && (
                <div style={{ textAlign: 'center', padding: '40px 0', fontFamily: 'Inter', fontSize: 13, color: C.muted }}>
                  Loading conversation...
                </div>
              )}

              {/* Message bubbles */}
              {!initialising && messages.map(msg => (
                <div
                  key={msg.id}
                  className="mk-msg"
                  style={{
                    display: 'flex', flexDirection: 'column', gap: 4,
                    alignItems: msg.role === 'user' ? 'flex-end' : 'flex-start',
                  }}
                >
                  <div style={{
                    display: 'flex', alignItems: 'flex-end', gap: 8,
                    maxWidth: '83%',
                    flexDirection: msg.role === 'user' ? 'row-reverse' : 'row',
                  }}>
                    {msg.role === 'assistant' && <MilikiAvatar size={28} />}

                    <div style={msg.role === 'user' ? {
                      background: `linear-gradient(135deg,${C.gold},${C.goldDim})`,
                      color: '#0A0800',
                      borderRadius: '16px 3px 16px 16px',
                      padding: '10px 14px',
                      fontSize: 13.5, fontWeight: 500, lineHeight: 1.5,
                      wordBreak: 'break-word', fontFamily: 'Inter,sans-serif',
                    } : {
                      background: C.bubbleBot,
                      border: `1px solid ${C.bubbleBotBorder}`,
                      color: C.white,
                      borderRadius: '3px 16px 16px 16px',
                      padding: '10px 14px',
                      fontSize: 13.5, lineHeight: 1.65,
                      wordBreak: 'break-word', fontFamily: 'Inter,sans-serif',
                    }}>
                      {msg.content}

                      {/* ── Email escalation CTA ── */}
                      {msg.escalated && msg.escalateMailto && (
                        <div>
                          <a
                            href={msg.escalateMailto}
                            className="mk-escalate-btn"
                            style={{ textDecoration: 'none', display: 'inline-flex' }}
                          >
                            <Mail size={13} />
                            Email Support →
                          </a>
                          <div style={{
                            marginTop: 6,
                            fontFamily: 'Inter,sans-serif',
                            fontSize: 10.5,
                            color: 'rgba(245,243,238,0.35)',
                            lineHeight: 1.5,
                          }}>
                            Opens your email app pre-filled and ready to send from {userEmail}
                          </div>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Suggested action chips */}
                  {msg.role === 'assistant' && !!msg.suggested_actions?.length && (
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, paddingLeft: 36 }}>
                      {msg.suggested_actions.map((action, i) => (
                        <button
                          key={i}
                          className="mk-chip"
                          onClick={() => { setOpen(false); router.navigate({ to: action.route }) }}
                          style={{
                            background: 'transparent',
                            border: `1px solid ${C.goldBorder}`,
                            borderRadius: 99, padding: '5px 12px',
                            fontSize: 11.5, fontWeight: 500,
                            color: C.gold, cursor: 'pointer',
                            fontFamily: 'Inter,sans-serif',
                            display: 'flex', alignItems: 'center', gap: 4,
                          }}
                        >
                          {action.label}
                          <ChevronRight size={11} />
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              ))}

              {/* Typing indicator */}
              {loading && (
                <div className="mk-msg" style={{ display: 'flex', alignItems: 'flex-end', gap: 8 }}>
                  <MilikiAvatar size={28} />
                  <div style={{
                    background: C.bubbleBot, border: `1px solid ${C.bubbleBotBorder}`,
                    borderRadius: '3px 16px 16px 16px',
                    padding: '12px 16px', display: 'flex', alignItems: 'center', gap: 5,
                  }}>
                    <span className="mk-dot" style={{ background: C.gold }} />
                    <span className="mk-dot" style={{ background: C.gold }} />
                    <span className="mk-dot" style={{ background: C.gold }} />
                  </div>
                </div>
              )}
            </div>

            {/* ── INPUT BAR ── */}
            <div style={{
              borderTop: `1px solid ${C.goldBorder}`,
              padding: '10px 12px',
              display: 'flex', alignItems: 'flex-end', gap: 8,
              background: C.headerBg, flexShrink: 0,
            }}>
              <button
                style={{
                  background: 'transparent', border: 'none', cursor: 'pointer',
                  padding: 7, color: C.muted, flexShrink: 0,
                  display: 'flex', alignItems: 'center',
                }}
                aria-label="Voice input (coming soon)"
                title="Voice input coming soon"
              >
                <Mic size={18} />
              </button>

              <textarea
                ref={inputRef}
                className="mk-input"
                value={input}
                onChange={e => {
                  setInput(e.target.value)
                  e.target.style.height = 'auto'
                  e.target.style.height = `${Math.min(e.target.scrollHeight, 104)}px`
                }}
                onKeyDown={handleKeyDown}
                placeholder="Type your message..."
                rows={1}
                style={{
                  flex: 1, background: C.inputBg,
                  border: `1px solid ${C.goldBorder}`,
                  borderRadius: 24, padding: '9px 15px',
                  fontSize: 13.5, fontFamily: 'Inter,sans-serif',
                  color: C.white, resize: 'none', lineHeight: 1.5,
                  maxHeight: 104, overflowY: 'auto', caretColor: C.gold,
                }}
              />

              <button
                className="mk-send"
                onClick={() => sendMessage(input)}
                disabled={!hasInput}
                aria-label="Send message"
                style={{
                  width: 40, height: 40, borderRadius: '50%', border: 'none',
                  background: hasInput
                    ? `linear-gradient(135deg,${C.gold},${C.goldDim})`
                    : C.goldFaint,
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  cursor: hasInput ? 'pointer' : 'not-allowed', flexShrink: 0,
                }}
              >
                <Send size={15} color={hasInput ? '#0A0800' : 'rgba(212,175,55,0.35)'} strokeWidth={2.3} />
              </button>
            </div>

            {/* ── WATERMARK ── */}
            <div style={{ background: C.headerBg, flexShrink: 0, paddingBottom: 10 }}>
              <div style={{
                height: 1, margin: '0 18px 8px',
                background: 'linear-gradient(90deg,transparent,rgba(212,175,55,0.2),transparent)',
              }} />
              <div style={{
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                gap: 6, paddingBottom: 1,
              }}>
                <KenyaFlag width={18} height={12} />
                <span style={{
                  fontFamily: 'Inter,sans-serif', fontSize: 10.5, fontWeight: 600,
                  letterSpacing: '0.04em',
                  background: `linear-gradient(90deg,${C.gold},#E8C84A,${C.goldDim})`,
                  WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent',
                  opacity: 0.7,
                }}>
                  Powered by VTEC Intelligence
                </span>
              </div>
              <div style={{
                textAlign: 'center', marginTop: 4,
                fontFamily: 'Inter,sans-serif', fontSize: 10, color: C.mutedMid,
              }}>
                Need a human?{' '}
                <a href={`mailto:${SUPPORT_EMAIL}`}
                  style={{ color: 'rgba(212,175,55,0.5)', textDecoration: 'none' }}>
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

