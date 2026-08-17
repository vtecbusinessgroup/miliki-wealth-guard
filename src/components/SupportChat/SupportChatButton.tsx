// File location in your repo: src/components/SupportChat/SupportChatButton.tsx
//
// Replaces src/components/FeedbackButton.tsx
// Drop-in: same fixed position, same gold FAB — but opens a full AI support chat.
//
// Usage (in your root layout, same spot as the old FeedbackButton):
//   import { SupportChatButton } from '@/components/SupportChat/SupportChatButton'
//   <SupportChatButton />
//
// The button auto-hides on /miliki-ai so it doesn't collide with the MaliChat UI.

import { useEffect, useRef, useState } from 'react'
import { useRouter, useLocation } from '@tanstack/react-router'
import { Headphones, X, Send, HelpCircle, ChevronRight } from 'lucide-react'
import { supabase } from '@/integrations/supabase/client'
import { useTheme } from '@/hooks/useTheme'
import { useAuth } from '@/hooks/useAuth'

// ── Types ──────────────────────────────────────────────────────────
interface ChatMessage {
  id: string
  role: 'user' | 'assistant'
  content: string
  suggested_actions?: Array<{ label: string; route: string }>
}

// ── Quick-action chips shown above the chat feed ───────────────────
const QUICK_PROMPTS = [
  'How do I upgrade my plan?',
  'Where is my Account ID?',
  'I found a bug.',
]

// ── Typing indicator dots animation (pure CSS via <style> tag) ─────
const BOUNCE_CSS = `
@keyframes miliki-bounce-dot {
  0%, 80%, 100% { transform: translateY(0); opacity: 0.4; }
  40%           { transform: translateY(-5px); opacity: 1; }
}
.miliki-dot {
  display: inline-block;
  width: 6px;
  height: 6px;
  border-radius: 50%;
  animation: miliki-bounce-dot 1.2s infinite ease-in-out;
}
.miliki-dot:nth-child(2) { animation-delay: 0.2s; }
.miliki-dot:nth-child(3) { animation-delay: 0.4s; }
`

// ── Routes on which the FAB should be hidden ──────────────────────
const HIDDEN_ROUTES = ['/miliki-ai', '/mali']

// ═══════════════════════════════════════════════════════════════════
export function SupportChatButton() {
  // ✅ Step 1: ALL hooks must be declared unconditionally at the absolute top
  const theme    = useTheme()
  const router   = useRouter()
  const location = useLocation()
  const { user } = useAuth()

  const [open,    setOpen]    = useState(false)
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [input,   setInput]   = useState('')
  const [loading, setLoading] = useState(false)
  const [chatId,  setChatId]  = useState<string | null>(null)
  const [initialising, setInitialising] = useState(true)

  const scrollRef  = useRef<HTMLDivElement>(null)
  const inputRef   = useRef<HTMLTextAreaElement>(null)

  // ── Hide FAB on chat-heavy screens ──────────────────────────────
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

        // Look for an existing open chat for this user
        const { data: existing } = await supabase
          .from('support_chats')
          .select('id, messages')
          .eq('user_id', userId)
          .eq('status', 'open')
          .order('created_at', { ascending: false })
          .limit(1)
          .maybeSingle()

        if (cancelled) return

        if (existing) {
          setChatId(existing.id)
          const stored = (existing.messages ?? []) as Array<{ role: string; content: string; suggested_actions?: any[] }>
          setMessages(
            stored.map(m => ({
              id: crypto.randomUUID(),
              role: m.role as 'user' | 'assistant',
              content: m.content,
              suggested_actions: m.suggested_actions ?? [],
            }))
          )
        } else {
          // Create a fresh chat session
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

  // ── Auto-scroll to bottom on new messages / typing indicator ────
  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' })
  }, [messages, loading])

  // ── Focus input when modal opens ─────────────────────────────────
  useEffect(() => {
    if (open && !initialising) {
      setTimeout(() => inputRef.current?.focus(), 100)
    }
  }, [open, initialising])

  // ✅ Step 2: Now it is completely safe to early-return
  if (!user) return null
  if (hidden) return null

  const isDay    = theme.mode === 'day'

  // ── Send a message ───────────────────────────────────────────────
  async function sendMessage(text: string) {
    const trimmed = text.trim()
    if (!trimmed || loading) return
    setInput('')

    const userMsg: ChatMessage = { id: crypto.randomUUID(), role: 'user', content: trimmed }
    setMessages(prev => [...prev, userMsg])
    setLoading(true)

    try {
      const { data: sessionData } = await supabase.auth.getSession()
      const token = sessionData.session?.access_token
      if (!token) throw new Error('No active session')

      // Build history from current messages (exclude the one we just added)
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
        }),
      })

      if (!res.ok) throw new Error(`API error (${res.status})`)
      const data = await res.json() as { reply: string; suggested_actions?: Array<{ label: string; route: string }> }

      const botMsg: ChatMessage = {
        id: crypto.randomUUID(),
        role: 'assistant',
        content: data.reply,
        suggested_actions: data.suggested_actions ?? [],
      }
      setMessages(prev => [...prev, botMsg])
    } catch {
      setMessages(prev => [
        ...prev,
        {
          id: crypto.randomUUID(),
          role: 'assistant',
          content: "I couldn't connect right now. Please try again or email support@vtecgroup.co.ke.",
          suggested_actions: [],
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

  // ── Derived colours ───────────────────────────────────────────────
  const modalBg     = isDay ? '#FFFFFF'             : '#111111'
  const headerBg    = isDay ? '#F9F5EB'             : '#0A0A0A'
  const borderColor = isDay ? 'rgba(139,105,20,0.2)' : 'rgba(212,175,55,0.12)'
  const inputBg     = isDay ? '#F2EAD3'             : '#1A1A1A'
  const chipBg      = isDay ? 'rgba(139,105,20,0.08)' : 'rgba(212,175,55,0.06)'
  const chipBorder  = isDay ? 'rgba(139,105,20,0.3)'  : 'rgba(212,175,55,0.2)'
  const goldColor   = theme.gold
  const dotColor    = isDay ? '#A8860C' : '#D4AF37'

  // ── User bubble & bot bubble styles ──────────────────────────────
  const userBubble: React.CSSProperties = {
    alignSelf: 'flex-end',
    background: 'linear-gradient(135deg, #D4AF37, #A8860C)',
    color: '#0A0A0A',
    borderRadius: '16px 16px 0 16px',
    padding: '10px 14px',
    maxWidth: '80%',
    fontSize: 13,
    fontWeight: 500,
    lineHeight: 1.5,
    wordBreak: 'break-word',
  }

  const botBubble: React.CSSProperties = {
    alignSelf: 'flex-start',
    background: theme.surfaceBg,
    border: `1px solid ${theme.surfaceBorder}`,
    color: theme.textPrimary,
    borderRadius: '16px 16px 16px 0',
    padding: '10px 14px',
    maxWidth: '80%',
    fontSize: 13,
    lineHeight: 1.55,
    wordBreak: 'break-word',
  }

  return (
    <>
      {/* Bounce animation styles */}
      <style>{BOUNCE_CSS}</style>

      {/* ── Floating Action Button ── */}
      {!open && (
        <button
          onClick={() => setOpen(true)}
          aria-label="Open support chat"
          style={{
            position: 'fixed',
            bottom: 80,
            right: 16,
            width: 52,
            height: 52,
            borderRadius: '50%',
            background: `linear-gradient(135deg, ${goldColor}, #A8860C)`,
            border: 'none',
            boxShadow: `0 4px 20px rgba(212,175,55,0.35)`,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            cursor: 'pointer',
            zIndex: 1000,
          }}
        >
          <Headphones size={22} color="#0A0A0A" strokeWidth={2} />
        </button>
      )}

      {/* ── Chat Modal (slides up) ── */}
      {open && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 1001,
            display: 'flex',
            alignItems: 'flex-end',
            background: 'rgba(0,0,0,0.5)',
            backdropFilter: 'blur(4px)',
          }}
          onClick={e => { if (e.target === e.currentTarget) setOpen(false) }}
        >
          <div
            style={{
              width: '100%',
              maxHeight: '88vh',
              background: modalBg,
              borderRadius: '24px 24px 0 0',
              display: 'flex',
              flexDirection: 'column',
              overflow: 'hidden',
              boxShadow: '0 -8px 40px rgba(0,0,0,0.3)',
              animation: 'slideUp 0.25s ease-out',
            }}
          >
            <style>{`@keyframes slideUp { from { transform: translateY(100%); opacity: 0; } to { transform: translateY(0); opacity: 1; } }`}</style>

            {/* ── Header ── */}
            <div
              style={{
                background: headerBg,
                borderBottom: `1px solid ${borderColor}`,
                padding: '16px 20px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                flexShrink: 0,
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <HelpCircle size={18} color={goldColor} strokeWidth={1.75} />
                <span style={{ fontFamily: 'Inter', fontWeight: 700, fontSize: 15, color: theme.textPrimary }}>
                  Support Chat
                </span>
                <span
                  style={{
                    background: 'rgba(16,185,129,0.12)',
                    border: '1px solid rgba(16,185,129,0.3)',
                    color: '#10B981',
                    fontSize: 10,
                    fontWeight: 600,
                    padding: '2px 7px',
                    borderRadius: 99,
                    letterSpacing: '0.04em',
                  }}
                >
                  AI POWERED
                </span>
              </div>
              <button
                onClick={() => setOpen(false)}
                style={{
                  background: 'transparent',
                  border: 'none',
                  cursor: 'pointer',
                  padding: 4,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: theme.textMuted,
                }}
              >
                <X size={20} />
              </button>
            </div>

            {/* ── Quick-action chips ── */}
            <div
              style={{
                padding: '12px 16px 8px',
                display: 'flex',
                gap: 8,
                flexWrap: 'wrap',
                flexShrink: 0,
                borderBottom: `1px solid ${borderColor}`,
              }}
            >
              {QUICK_PROMPTS.map(prompt => (
                <button
                  key={prompt}
                  onClick={() => sendMessage(prompt)}
                  disabled={loading}
                  style={{
                    background: chipBg,
                    border: `1px solid ${chipBorder}`,
                    borderRadius: 99,
                    padding: '5px 12px',
                    fontSize: 11.5,
                    fontWeight: 500,
                    color: goldColor,
                    cursor: loading ? 'not-allowed' : 'pointer',
                    fontFamily: 'Inter',
                    opacity: loading ? 0.5 : 1,
                    transition: 'opacity 0.15s',
                  }}
                >
                  {prompt}
                </button>
              ))}
            </div>

            {/* ── Chat feed ── */}
            <div
              ref={scrollRef}
              style={{
                flex: 1,
                overflowY: 'auto',
                padding: '16px',
                display: 'flex',
                flexDirection: 'column',
                gap: 10,
                minHeight: 0,
              }}
            >
              {/* Initialising skeleton */}
              {initialising && (
                <div style={{ textAlign: 'center', padding: '32px 0', color: theme.textMuted, fontSize: 13 }}>
                  Loading conversation...
                </div>
              )}

              {/* Empty state */}
              {!initialising && messages.length === 0 && (
                <div style={{ textAlign: 'center', padding: '32px 16px' }}>
                  <Headphones size={36} color={goldColor} strokeWidth={1.5} style={{ margin: '0 auto 12px' }} />
                  <p style={{ fontFamily: 'Inter', fontWeight: 600, fontSize: 14, color: theme.textPrimary, marginBottom: 6 }}>
                    How can we help?
                  </p>
                  <p style={{ fontFamily: 'Inter', fontSize: 12, color: theme.textMuted, lineHeight: 1.6 }}>
                    Ask anything about your MILIKI account, subscription, or features. Our AI responds instantly.
                  </p>
                </div>
              )}

              {/* Message bubbles */}
              {!initialising && messages.map(msg => (
                <div key={msg.id} style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                  <div style={msg.role === 'user' ? userBubble : botBubble}>
                    {msg.content}
                  </div>

                  {/* Suggested action chips (bot messages only) */}
                  {msg.role === 'assistant' && !!msg.suggested_actions?.length && (
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, paddingLeft: 2 }}>
                      {msg.suggested_actions.map((action, i) => (
                        <button
                          key={i}
                          onClick={() => {
                            setOpen(false)
                            router.navigate({ to: action.route })
                          }}
                          style={{
                            background: chipBg,
                            border: `1px solid ${chipBorder}`,
                            borderRadius: 99,
                            padding: '5px 12px',
                            fontSize: 11.5,
                            fontWeight: 500,
                            color: goldColor,
                            cursor: 'pointer',
                            fontFamily: 'Inter',
                            display: 'flex',
                            alignItems: 'center',
                            gap: 4,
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
                <div style={{ ...botBubble, padding: '12px 16px', alignSelf: 'flex-start' }}>
                  <span className="miliki-dot" style={{ background: dotColor }} />
                  <span className="miliki-dot" style={{ background: dotColor, marginLeft: 4 }} />
                  <span className="miliki-dot" style={{ background: dotColor, marginLeft: 4 }} />
                </div>
              )}
            </div>

            {/* ── Input bar ── */}
            <div
              style={{
                borderTop: `1px solid ${borderColor}`,
                padding: '12px 16px',
                display: 'flex',
                alignItems: 'flex-end',
                gap: 10,
                background: modalBg,
                flexShrink: 0,
              }}
            >
              <textarea
                ref={inputRef}
                value={input}
                onChange={e => {
                  setInput(e.target.value)
                  // Auto-grow
                  e.target.style.height = 'auto'
                  e.target.style.height = `${Math.min(e.target.scrollHeight, 120)}px`
                }}
                onKeyDown={handleKeyDown}
                placeholder="Type your message..."
                rows={1}
                style={{
                  flex: 1,
                  background: inputBg,
                  border: `1px solid ${borderColor}`,
                  borderRadius: 12,
                  padding: '10px 14px',
                  fontSize: 13,
                  fontFamily: 'Inter',
                  color: theme.textPrimary,
                  outline: 'none',
                  resize: 'none',
                  lineHeight: 1.5,
                  maxHeight: 120,
                  overflowY: 'auto',
                }}
              />
              <button
                onClick={() => sendMessage(input)}
                disabled={loading || !input.trim()}
                aria-label="Send message"
                style={{
                  width: 40,
                  height: 40,
                  borderRadius: '50%',
                  background: loading || !input.trim()
                    ? 'rgba(212,175,55,0.2)'
                    : `linear-gradient(135deg, #D4AF37, #A8860C)`,
                  border: 'none',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  cursor: loading || !input.trim() ? 'not-allowed' : 'pointer',
                  flexShrink: 0,
                  transition: 'background 0.2s',
                }}
              >
                <Send size={16} color={loading || !input.trim() ? '#A8860C' : '#0A0A0A'} strokeWidth={2} />
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}