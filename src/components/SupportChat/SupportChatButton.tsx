// File location in your repo: src/components/SupportChat/SupportChatButton.tsx
//
// Replaces src/components/FeedbackButton.tsx
// Usage (in your root layout):
//   import { SupportChatButton } from '@/components/SupportChat/SupportChatButton'
//   <SupportChatButton />
//
// The button auto-hides on /miliki-ai and /mali routes.

import { useEffect, useRef, useState } from 'react'
import { useRouter, useLocation } from '@tanstack/react-router'
import {
  X, Send, Mic, MoreVertical, Mail, Download, Trash2,
  Globe, ChevronRight, Clock,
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
  timestamp?: Date
}

type Language = 'en' | 'sw'

// ── Suggested reply prompts ────────────────────────────────────────
const SUGGESTED_PROMPTS = [
  '📊 How is my budget this month?',
  'How do I upgrade my plan?',
  'Where is my Account ID?',
  'I found a bug.',
]

// ── Routes on which the FAB should be hidden ──────────────────────
const HIDDEN_ROUTES = ['/miliki-ai', '/mali']

// ── CSS animations ────────────────────────────────────────────────
const GLOBAL_CSS = `
@keyframes miliki-bounce-dot {
  0%, 80%, 100% { transform: translateY(0); opacity: 0.4; }
  40%           { transform: translateY(-6px); opacity: 1; }
}
@keyframes miliki-pulse-ring {
  0%   { transform: scale(1);    opacity: 0.7; }
  70%  { transform: scale(1.55); opacity: 0; }
  100% { transform: scale(1.55); opacity: 0; }
}
@keyframes miliki-slide-up {
  from { transform: translateY(100%); opacity: 0; }
  to   { transform: translateY(0);    opacity: 1; }
}
@keyframes miliki-fade-in {
  from { opacity: 0; transform: translateY(6px); }
  to   { opacity: 1; transform: translateY(0); }
}
@keyframes miliki-menu-in {
  from { opacity: 0; transform: translateY(8px) scale(0.97); }
  to   { opacity: 1; transform: translateY(0)   scale(1); }
}
.miliki-dot {
  display: inline-block;
  width: 7px; height: 7px;
  border-radius: 50%;
  animation: miliki-bounce-dot 1.3s infinite ease-in-out;
}
.miliki-dot:nth-child(2) { animation-delay: 0.2s; }
.miliki-dot:nth-child(3) { animation-delay: 0.4s; }
.miliki-msg { animation: miliki-fade-in 0.22s ease-out; }
.miliki-panel { animation: miliki-slide-up 0.28s cubic-bezier(0.22,1,0.36,1); }
.miliki-menu { animation: miliki-menu-in 0.18s ease-out; }
.miliki-scroll::-webkit-scrollbar { width: 4px; }
.miliki-scroll::-webkit-scrollbar-track { background: transparent; }
.miliki-scroll::-webkit-scrollbar-thumb { background: rgba(212,175,55,0.25); border-radius: 4px; }
.miliki-textarea { transition: border-color 0.2s; }
.miliki-textarea:focus { border-color: rgba(212,175,55,0.6) !important; outline: none; }
.miliki-chip { transition: background 0.15s, border-color 0.15s; }
.miliki-chip:hover:not(:disabled) { background: rgba(212,175,55,0.12) !important; border-color: rgba(212,175,55,0.5) !important; }
.miliki-fab { transition: transform 0.2s, box-shadow 0.2s; }
.miliki-fab:hover { transform: scale(1.07); }
.miliki-send { transition: background 0.2s, transform 0.15s; }
.miliki-send:hover:not(:disabled) { transform: scale(1.08); }
.miliki-menu-item { transition: background 0.12s; }
.miliki-menu-item:hover { background: rgba(212,175,55,0.06) !important; }
`

// ── Helpers ───────────────────────────────────────────────────────
function formatTimestamp(date: Date) {
  return date.toLocaleString('en-KE', {
    day: '2-digit', month: 'short', year: 'numeric',
    hour: '2-digit', minute: '2-digit', hour12: true,
  })
}

// ── MILIKI Crown SVG avatar ───────────────────────────────────────
function MilikiAvatar({ size = 32 }: { size?: number }) {
  return (
    <div style={{
      width: size, height: size, borderRadius: '50%',
      background: 'linear-gradient(135deg, #2A2A2A 0%, #1A1A1A 100%)',
      border: '1.5px solid rgba(212,175,55,0.4)',
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      flexShrink: 0,
      boxShadow: '0 0 8px rgba(212,175,55,0.15)',
    }}>
      <svg width={size * 0.52} height={size * 0.52} viewBox="0 0 20 20" fill="none">
        <path d="M3 14L5 7L10 11L15 7L17 14H3Z" fill="url(#cg)" />
        <circle cx="3" cy="7" r="1.5" fill="#D4AF37" />
        <circle cx="10" cy="5" r="1.5" fill="#D4AF37" />
        <circle cx="17" cy="7" r="1.5" fill="#D4AF37" />
        <defs>
          <linearGradient id="cg" x1="3" y1="7" x2="17" y2="14" gradientUnits="userSpaceOnUse">
            <stop stopColor="#D4AF37" />
            <stop offset="1" stopColor="#A8860C" />
          </linearGradient>
        </defs>
      </svg>
    </div>
  )
}

// ── AI Node FAB Icon ──────────────────────────────────────────────
function AiNodeIcon() {
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
      <circle cx="12" cy="12" r="4" fill="url(#ng)" />
      <circle cx="12" cy="4"  r="2" fill="rgba(212,175,55,0.6)" />
      <circle cx="12" cy="20" r="2" fill="rgba(212,175,55,0.6)" />
      <circle cx="4"  cy="12" r="2" fill="rgba(212,175,55,0.6)" />
      <circle cx="20" cy="12" r="2" fill="rgba(212,175,55,0.6)" />
      <line x1="12" y1="8"  x2="12" y2="6"  stroke="rgba(212,175,55,0.5)" strokeWidth="1.2" />
      <line x1="12" y1="16" x2="12" y2="18" stroke="rgba(212,175,55,0.5)" strokeWidth="1.2" />
      <line x1="8"  y1="12" x2="6"  y2="12" stroke="rgba(212,175,55,0.5)" strokeWidth="1.2" />
      <line x1="16" y1="12" x2="18" y2="12" stroke="rgba(212,175,55,0.5)" strokeWidth="1.2" />
      <defs>
        <linearGradient id="ng" x1="8" y1="8" x2="16" y2="16" gradientUnits="userSpaceOnUse">
          <stop stopColor="#D4AF37" />
          <stop offset="1" stopColor="#A8860C" />
        </linearGradient>
      </defs>
    </svg>
  )
}

// ═══════════════════════════════════════════════════════════════════
export function SupportChatButton() {
  // ✅ All hooks at the absolute top — never moved below conditionals
  const theme    = useTheme()
  const router   = useRouter()
  const location = useLocation()
  const { user } = useAuth()

  const [open,        setOpen]        = useState(false)
  const [messages,    setMessages]    = useState<ChatMessage[]>([])
  const [input,       setInput]       = useState('')
  const [loading,     setLoading]     = useState(false)
  const [chatId,      setChatId]      = useState<string | null>(null)
  const [initialising, setInitialising] = useState(true)
  const [menuOpen,    setMenuOpen]    = useState(false)
  const [language,    setLanguage]    = useState<Language>('en')
  const [chatStart,   setChatStart]   = useState<Date>(new Date())

  const scrollRef  = useRef<HTMLDivElement>(null)
  const inputRef   = useRef<HTMLTextAreaElement>(null)
  const menuRef    = useRef<HTMLDivElement>(null)

  const hidden = HIDDEN_ROUTES.some(r => location.pathname.startsWith(r))

  // ── On mount / open: fetch or create support_chat row ───────────
  useEffect(() => {
    if (!open) return
    let cancelled = false

    async function bootstrap() {
      setInitialising(true)
      try {
        const { data: sessionData } = await supabase.auth.getSession()
        const userId = sessionData.session?.user?.id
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
          setMessages(
            stored.map(m => ({
              id: crypto.randomUUID(),
              role: m.role as 'user' | 'assistant',
              content: m.content,
              suggested_actions: m.suggested_actions ?? [],
              timestamp: m.timestamp ? new Date(m.timestamp) : undefined,
            }))
          )
        } else {
          const now = new Date()
          setChatStart(now)
          const { data: created } = await supabase
            .from('support_chats')
            .insert({ user_id: userId, messages: [], status: 'open' })
            .select('id')
            .single()

          if (!cancelled && created) {
            setChatId(created.id)
            setMessages([])
          }
        }
      } finally {
        if (!cancelled) setInitialising(false)
      }
    }

    bootstrap()
    return () => { cancelled = true }
  }, [open])

  // ── Auto-scroll ──────────────────────────────────────────────────
  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' })
  }, [messages, loading])

  // ── Focus input when modal opens ─────────────────────────────────
  useEffect(() => {
    if (open && !initialising) {
      setTimeout(() => inputRef.current?.focus(), 120)
    }
  }, [open, initialising])

  // ── Close menu on outside click ──────────────────────────────────
  useEffect(() => {
    if (!menuOpen) return
    function handleClick(e: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClick)
    return () => document.removeEventListener('mousedown', handleClick)
  }, [menuOpen])

  // ✅ Safe to early-return only AFTER all hooks
  if (!user) return null
  if (hidden) return null

  const isDay = theme.mode === 'day'

  // ── Theme tokens ─────────────────────────────────────────────────
  const panelBg     = '#0D0D0D'
  const panelBorder = 'rgba(212,175,55,0.15)'
  const headerBg    = '#0A0A0A'
  const feedBg      = '#0D0D0D'
  const inputBg     = '#1A1A1A'
  const inputBorder = 'rgba(212,175,55,0.2)'
  const botBubbleBg = '#121826'
  const textPrimary = '#F5F5F0'
  const textMuted   = 'rgba(245,245,240,0.45)'
  const goldColor   = '#D4AF37'
  const goldDim     = '#A8860C'
  const dotGreen    = '#10B981'
  const menuBg      = '#111111'
  const menuBorder  = 'rgba(212,175,55,0.18)'

  // ── Send a message ───────────────────────────────────────────────
  async function sendMessage(text: string) {
    const trimmed = text.trim()
    if (!trimmed || loading) return
    setInput('')
    if (inputRef.current) {
      inputRef.current.style.height = 'auto'
    }

    const now = new Date()
    const userMsg: ChatMessage = {
      id: crypto.randomUUID(), role: 'user', content: trimmed, timestamp: now,
    }
    setMessages(prev => [...prev, userMsg])
    setLoading(true)

    try {
      const { data: sessionData } = await supabase.auth.getSession()
      const token = sessionData.session?.access_token
      if (!token) throw new Error('No active session')

      const history = messages.map(m => ({ role: m.role, content: m.content }))

      const res = await fetch('/api/support/chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          message: trimmed,
          chat_id: chatId,
          history,
          language,
        }),
      })

      if (!res.ok) throw new Error(`API error (${res.status})`)
      const data = await res.json() as {
        reply: string
        suggested_actions?: Array<{ label: string; route: string }>
      }

      const botMsg: ChatMessage = {
        id: crypto.randomUUID(),
        role: 'assistant',
        content: data.reply,
        suggested_actions: data.suggested_actions ?? [],
        timestamp: new Date(),
      }
      setMessages(prev => [...prev, botMsg])
    } catch {
      setMessages(prev => [
        ...prev,
        {
          id: crypto.randomUUID(),
          role: 'assistant',
          content: "I'm having a moment — please try again shortly. If this keeps happening, email us at support@vtecgroup.co.ke.",
          suggested_actions: [],
          timestamp: new Date(),
        },
      ])
    } finally {
      setLoading(false)
    }
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      sendMessage(input)
    }
  }

  function downloadChat() {
    const text = messages
      .map(m => `[${m.role.toUpperCase()}] ${m.content}`)
      .join('\n\n')
    const blob = new Blob([text], { type: 'text/plain' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `miliki-support-${new Date().toISOString().slice(0, 10)}.txt`
    a.click()
    URL.revokeObjectURL(url)
    setMenuOpen(false)
  }

  function emailChat() {
    const body = encodeURIComponent(
      messages.map(m => `[${m.role.toUpperCase()}] ${m.content}`).join('\n\n')
    )
    window.open(`mailto:support@vtecgroup.co.ke?subject=MILIKI Chat Export&body=${body}`)
    setMenuOpen(false)
  }

  function clearConversation() {
    setMessages([])
    setMenuOpen(false)
  }

  return (
    <>
      <style>{GLOBAL_CSS}</style>

      {/* ── Floating Action Button ── */}
      {!open && (
        <div style={{ position: 'fixed', bottom: 80, right: 16, zIndex: 1000 }}>
          {/* Pulsing availability ring */}
          <span style={{
            position: 'absolute', inset: -4,
            borderRadius: '50%',
            border: `2px solid ${dotGreen}`,
            animation: 'miliki-pulse-ring 2s cubic-bezier(0.215,0.61,0.355,1) infinite',
            pointerEvents: 'none',
          }} />
          <button
            className="miliki-fab"
            onClick={() => setOpen(true)}
            aria-label="Open MILIKI support chat"
            style={{
              width: 54, height: 54,
              borderRadius: '50%',
              background: `linear-gradient(135deg, ${goldColor}, ${goldDim})`,
              border: 'none',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              cursor: 'pointer',
              boxShadow: `0 0 0 3px rgba(16,185,129,0.2), 0 6px 24px rgba(212,175,55,0.4)`,
              position: 'relative',
            }}
          >
            <AiNodeIcon />
          </button>
        </div>
      )}

      {/* ── Chat Panel ── */}
      {open && (
        <div
          style={{
            position: 'fixed', inset: 0, zIndex: 1001,
            display: 'flex', alignItems: 'flex-end',
            background: 'rgba(0,0,0,0.65)',
            backdropFilter: 'blur(6px)',
          }}
          onClick={e => { if (e.target === e.currentTarget) setOpen(false) }}
        >
          <div
            className="miliki-panel"
            style={{
              width: '100%',
              maxHeight: '92vh',
              background: panelBg,
              borderRadius: '20px 20px 0 0',
              border: `1px solid ${panelBorder}`,
              borderBottom: 'none',
              display: 'flex',
              flexDirection: 'column',
              overflow: 'hidden',
              boxShadow: `0 -12px 60px rgba(0,0,0,0.5), 0 0 0 1px rgba(212,175,55,0.08)`,
            }}
          >
            {/* ── Header ── */}
            <div style={{
              background: headerBg,
              borderBottom: `1px solid ${panelBorder}`,
              padding: '14px 16px',
              display: 'flex',
              alignItems: 'center',
              gap: 10,
              flexShrink: 0,
            }}>
              {/* Avatar */}
              <MilikiAvatar size={38} />

              {/* Name + Status */}
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{
                  fontFamily: 'Inter, sans-serif',
                  fontWeight: 700,
                  fontSize: 14,
                  color: goldColor,
                  letterSpacing: '0.01em',
                  lineHeight: 1.2,
                }}>
                  MILIKI Assistant
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 5, marginTop: 2 }}>
                  <span style={{
                    width: 7, height: 7, borderRadius: '50%',
                    background: dotGreen,
                    boxShadow: `0 0 6px ${dotGreen}`,
                    flexShrink: 0,
                  }} />
                  <span style={{
                    fontFamily: 'Inter, sans-serif',
                    fontSize: 11,
                    color: dotGreen,
                    fontWeight: 500,
                  }}>
                    Online now · 24/7
                  </span>
                </div>
              </div>

              {/* 3-dot menu */}
              <div ref={menuRef} style={{ position: 'relative' }}>
                <button
                  onClick={() => setMenuOpen(v => !v)}
                  style={{
                    background: 'transparent', border: 'none',
                    cursor: 'pointer', padding: 6,
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    color: textMuted, borderRadius: 8,
                  }}
                  aria-label="Chat options"
                >
                  <MoreVertical size={18} />
                </button>

                {/* Dropdown menu */}
                {menuOpen && (
                  <div
                    className="miliki-menu"
                    style={{
                      position: 'absolute', top: '110%', right: 0,
                      width: 220,
                      background: menuBg,
                      border: `1px solid ${menuBorder}`,
                      borderRadius: 12,
                      overflow: 'hidden',
                      zIndex: 10,
                      boxShadow: '0 8px 32px rgba(0,0,0,0.6)',
                    }}
                  >
                    {/* Title */}
                    <div style={{
                      padding: '10px 14px 6px',
                      fontFamily: 'Inter, sans-serif',
                      fontSize: 10,
                      fontWeight: 700,
                      letterSpacing: '0.12em',
                      color: goldColor,
                      textTransform: 'uppercase',
                      borderBottom: `1px solid ${menuBorder}`,
                    }}>
                      Chat Options
                    </div>

                    {/* Email */}
                    <button
                      className="miliki-menu-item"
                      onClick={emailChat}
                      style={{
                        width: '100%', background: 'transparent', border: 'none',
                        padding: '10px 14px', display: 'flex', alignItems: 'center',
                        gap: 10, cursor: 'pointer', textAlign: 'left',
                      }}
                    >
                      <Mail size={14} color={textMuted} />
                      <span style={{ fontFamily: 'Inter', fontSize: 13, color: textMuted }}>
                        Email me this chat
                      </span>
                    </button>

                    {/* Download */}
                    <button
                      className="miliki-menu-item"
                      onClick={downloadChat}
                      style={{
                        width: '100%', background: 'transparent', border: 'none',
                        padding: '10px 14px', display: 'flex', alignItems: 'center',
                        gap: 10, cursor: 'pointer', textAlign: 'left',
                      }}
                    >
                      <Download size={14} color={textMuted} />
                      <span style={{ fontFamily: 'Inter', fontSize: 13, color: textMuted }}>
                        Download chat
                      </span>
                    </button>

                    {/* Clear */}
                    <button
                      className="miliki-menu-item"
                      onClick={clearConversation}
                      style={{
                        width: '100%', background: 'transparent', border: 'none',
                        padding: '10px 14px', display: 'flex', alignItems: 'center',
                        gap: 10, cursor: 'pointer', textAlign: 'left',
                        borderTop: `1px solid ${menuBorder}`,
                      }}
                    >
                      <Trash2 size={14} color="#EF4444" />
                      <span style={{ fontFamily: 'Inter', fontSize: 13, color: '#EF4444' }}>
                        Clear conversation
                      </span>
                    </button>

                    {/* Language */}
                    <div style={{ borderTop: `1px solid ${menuBorder}`, padding: '10px 14px' }}>
                      <div style={{
                        display: 'flex', alignItems: 'center', gap: 6,
                        marginBottom: 8,
                      }}>
                        <Globe size={13} color={textMuted} />
                        <span style={{
                          fontFamily: 'Inter', fontSize: 10, fontWeight: 700,
                          color: textMuted, letterSpacing: '0.08em', textTransform: 'uppercase',
                        }}>
                          Reply language
                        </span>
                      </div>
                      <div style={{
                        display: 'flex',
                        background: '#1A1A1A',
                        borderRadius: 99,
                        padding: 3,
                        border: `1px solid ${menuBorder}`,
                        gap: 2,
                      }}>
                        {(['en', 'sw'] as Language[]).map(lang => (
                          <button
                            key={lang}
                            onClick={() => setLanguage(lang)}
                            style={{
                              flex: 1,
                              padding: '5px 0',
                              borderRadius: 99,
                              border: 'none',
                              cursor: 'pointer',
                              fontFamily: 'Inter',
                              fontSize: 12,
                              fontWeight: 600,
                              background: language === lang
                                ? 'linear-gradient(135deg, #1D4A3A, #0F3028)'
                                : 'transparent',
                              color: language === lang ? '#34D399' : textMuted,
                              transition: 'all 0.2s',
                            }}
                          >
                            {lang === 'en' ? 'English' : 'Kiswahili'}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Close */}
              <button
                onClick={() => setOpen(false)}
                style={{
                  background: 'rgba(255,255,255,0.06)', border: 'none',
                  cursor: 'pointer', width: 30, height: 30,
                  borderRadius: 8,
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  color: textMuted,
                  flexShrink: 0,
                }}
                aria-label="Close chat"
              >
                <X size={16} />
              </button>
            </div>

            {/* ── Chat Feed ── */}
            <div
              ref={scrollRef}
              className="miliki-scroll"
              style={{
                flex: 1,
                overflowY: 'auto',
                background: feedBg,
                padding: '12px 14px',
                display: 'flex',
                flexDirection: 'column',
                gap: 10,
                minHeight: 0,
              }}
            >
              {/* Timestamp banner */}
              {!initialising && (
                <div style={{
                  display: 'flex', alignItems: 'center', gap: 6,
                  justifyContent: 'center', padding: '4px 0 8px',
                  flexShrink: 0,
                }}>
                  <Clock size={11} color={textMuted} />
                  <span style={{
                    fontFamily: 'Inter, sans-serif',
                    fontSize: 10.5,
                    color: textMuted,
                    letterSpacing: '0.03em',
                  }}>
                    {formatTimestamp(chatStart)}
                  </span>
                </div>
              )}

              {/* Suggested prompts — shown when empty */}
              {!initialising && messages.length === 0 && (
                <>
                  {/* Empty state hero */}
                  <div style={{ textAlign: 'center', padding: '20px 16px 14px' }}>
                    <MilikiAvatar size={52} />
                    <p style={{
                      fontFamily: 'Inter, sans-serif', fontWeight: 700,
                      fontSize: 15, color: textPrimary, marginTop: 12, marginBottom: 4,
                    }}>
                      How can we help?
                    </p>
                    <p style={{
                      fontFamily: 'Inter, sans-serif',
                      fontSize: 12, color: textMuted, lineHeight: 1.6,
                    }}>
                      Ask anything about your MILIKI account, budget, or features.
                    </p>
                  </div>

                  {/* Suggested section */}
                  <div style={{ marginTop: 4 }}>
                    <div style={{
                      fontFamily: 'Inter, sans-serif',
                      fontSize: 9.5,
                      fontWeight: 700,
                      letterSpacing: '0.14em',
                      color: textMuted,
                      textTransform: 'uppercase',
                      marginBottom: 8,
                      paddingLeft: 2,
                    }}>
                      SUGGESTED
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
                      {SUGGESTED_PROMPTS.map(prompt => (
                        <button
                          key={prompt}
                          className="miliki-chip"
                          onClick={() => sendMessage(prompt)}
                          disabled={loading}
                          style={{
                            background: 'transparent',
                            border: `1px solid rgba(212,175,55,0.28)`,
                            borderRadius: 99,
                            padding: '9px 14px',
                            fontSize: 12.5,
                            fontWeight: 500,
                            color: goldColor,
                            cursor: 'pointer',
                            fontFamily: 'Inter, sans-serif',
                            display: 'flex', alignItems: 'center', gap: 8,
                            textAlign: 'left',
                            opacity: loading ? 0.5 : 1,
                          }}
                        >
                          <span style={{
                            width: 6, height: 6, borderRadius: '50%',
                            background: `rgba(212,175,55,0.5)`,
                            flexShrink: 0,
                          }} />
                          {prompt}
                        </button>
                      ))}
                    </div>
                  </div>
                </>
              )}

              {/* Initialising skeleton */}
              {initialising && (
                <div style={{
                  textAlign: 'center', padding: '40px 0',
                  fontFamily: 'Inter', fontSize: 13, color: textMuted,
                }}>
                  Loading conversation...
                </div>
              )}

              {/* Message bubbles */}
              {!initialising && messages.map(msg => (
                <div key={msg.id} className="miliki-msg" style={{
                  display: 'flex', flexDirection: 'column', gap: 5,
                  alignItems: msg.role === 'user' ? 'flex-end' : 'flex-start',
                }}>
                  {/* Bot has avatar on left */}
                  <div style={{
                    display: 'flex',
                    alignItems: 'flex-end',
                    gap: 8,
                    maxWidth: '82%',
                    flexDirection: msg.role === 'user' ? 'row-reverse' : 'row',
                  }}>
                    {msg.role === 'assistant' && <MilikiAvatar size={26} />}

                    <div style={
                      msg.role === 'user' ? {
                        background: `linear-gradient(135deg, ${goldColor}, ${goldDim})`,
                        color: '#0A0A0A',
                        borderRadius: '16px 16px 0 16px',
                        padding: '10px 14px',
                        fontSize: 13,
                        fontWeight: 500,
                        lineHeight: 1.5,
                        wordBreak: 'break-word',
                        fontFamily: 'Inter, sans-serif',
                      } : {
                        background: botBubbleBg,
                        border: `1px solid rgba(212,175,55,0.12)`,
                        color: textPrimary,
                        borderRadius: '0 16px 16px 16px',
                        padding: '10px 14px',
                        fontSize: 13,
                        lineHeight: 1.6,
                        wordBreak: 'break-word',
                        fontFamily: 'Inter, sans-serif',
                      }
                    }>
                      {msg.content}
                    </div>
                  </div>

                  {/* Suggested action chips (bot messages only) */}
                  {msg.role === 'assistant' && !!msg.suggested_actions?.length && (
                    <div style={{
                      display: 'flex', flexWrap: 'wrap', gap: 6,
                      paddingLeft: 34,
                    }}>
                      {msg.suggested_actions.map((action, i) => (
                        <button
                          key={i}
                          className="miliki-chip"
                          onClick={() => { setOpen(false); router.navigate({ to: action.route }) }}
                          style={{
                            background: 'transparent',
                            border: `1px solid rgba(212,175,55,0.28)`,
                            borderRadius: 99,
                            padding: '5px 12px',
                            fontSize: 11.5,
                            fontWeight: 500,
                            color: goldColor,
                            cursor: 'pointer',
                            fontFamily: 'Inter, sans-serif',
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
                <div className="miliki-msg" style={{
                  display: 'flex', alignItems: 'flex-end', gap: 8,
                }}>
                  <MilikiAvatar size={26} />
                  <div style={{
                    background: botBubbleBg,
                    border: `1px solid rgba(212,175,55,0.12)`,
                    borderRadius: '0 16px 16px 16px',
                    padding: '12px 16px',
                    display: 'flex', alignItems: 'center', gap: 4,
                  }}>
                    <span className="miliki-dot" style={{ background: goldColor }} />
                    <span className="miliki-dot" style={{ background: goldColor }} />
                    <span className="miliki-dot" style={{ background: goldColor }} />
                  </div>
                </div>
              )}
            </div>

            {/* ── Input Bar ── */}
            <div style={{
              borderTop: `1px solid ${panelBorder}`,
              padding: '10px 12px',
              display: 'flex',
              alignItems: 'flex-end',
              gap: 8,
              background: '#0A0A0A',
              flexShrink: 0,
            }}>
              {/* Mic button */}
              <button
                style={{
                  background: 'transparent', border: 'none',
                  cursor: 'pointer', padding: 6,
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  color: textMuted, flexShrink: 0,
                }}
                aria-label="Voice input (coming soon)"
                title="Voice input coming soon"
              >
                <Mic size={18} />
              </button>

              {/* Text input */}
              <textarea
                ref={inputRef}
                className="miliki-textarea"
                value={input}
                onChange={e => {
                  setInput(e.target.value)
                  e.target.style.height = 'auto'
                  e.target.style.height = `${Math.min(e.target.scrollHeight, 100)}px`
                }}
                onKeyDown={handleKeyDown}
                placeholder="Type your message..."
                rows={1}
                style={{
                  flex: 1,
                  background: inputBg,
                  border: `1px solid ${inputBorder}`,
                  borderRadius: 22,
                  padding: '9px 14px',
                  fontSize: 13,
                  fontFamily: 'Inter, sans-serif',
                  color: textPrimary,
                  resize: 'none',
                  lineHeight: 1.5,
                  maxHeight: 100,
                  overflowY: 'auto',
                  outline: 'none',
                  // placeholder color
                  caretColor: goldColor,
                }}
              />

              {/* Send button */}
              <button
                className="miliki-send"
                onClick={() => sendMessage(input)}
                disabled={loading || !input.trim()}
                aria-label="Send message"
                style={{
                  width: 38, height: 38,
                  borderRadius: '50%',
                  background: loading || !input.trim()
                    ? 'rgba(212,175,55,0.15)'
                    : `linear-gradient(135deg, ${goldColor}, ${goldDim})`,
                  border: 'none',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  cursor: loading || !input.trim() ? 'not-allowed' : 'pointer',
                  flexShrink: 0,
                }}
              >
                <Send
                  size={15}
                  color={loading || !input.trim() ? 'rgba(212,175,55,0.4)' : '#0A0A0A'}
                  strokeWidth={2.2}
                />
              </button>
            </div>

            {/* ── Watermark ── */}
            <div style={{
              background: '#0A0A0A',
              flexShrink: 0,
              paddingBottom: 10,
            }}>
              <div style={{
                height: 1,
                margin: '0 16px 8px',
                background: 'linear-gradient(90deg, transparent, rgba(212,175,55,0.15), transparent)',
              }} />
              <div style={{ textAlign: 'center', paddingBottom: 2 }}>
                <span style={{
                  fontFamily: 'Inter, sans-serif',
                  fontSize: 10.5,
                  fontWeight: 600,
                  letterSpacing: '0.04em',
                  background: `linear-gradient(90deg, ${goldColor}, ${goldDim}, ${goldColor})`,
                  WebkitBackgroundClip: 'text',
                  WebkitTextFillColor: 'transparent',
                  opacity: 0.6,
                }}>
                  🇰🇪 Powered by VTEC Intelligence
                </span>
              </div>
              <div style={{
                textAlign: 'center',
                marginTop: 4,
                fontFamily: 'Inter, sans-serif',
                fontSize: 10,
                color: 'rgba(245,245,240,0.25)',
              }}>
                Need a human?{' '}
                <a
                  href="mailto:support@vtecgroup.co.ke"
                  style={{ color: 'rgba(212,175,55,0.45)', textDecoration: 'none' }}
                >
                  support@vtecgroup.co.ke
                </a>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
