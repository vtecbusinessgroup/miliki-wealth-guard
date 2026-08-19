// src/components/FeedbackButton.tsx
// MILIKI 24/7 Support Chat — replaces the old star-rating feedback sheet.
// Same file path, same export name — zero changes needed anywhere else.

import { useEffect, useRef, useState } from "react";
import { Headphones, X, Send, HelpCircle, ChevronRight, Wifi, WifiOff } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";

// ─── Types ────────────────────────────────────────────────────────
interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  suggested_actions?: Array<{ label: string; route: string }>;
}

// ─── Quick-prompt chips ───────────────────────────────────────────
const QUICK_PROMPTS = [
  "How do I upgrade my plan?",
  "Where is my Account ID?",
  "I found a bug.",
];

// ─── FAB only visible on the /profile tab ────────────────────────
// The component is mounted in the root layout (appears on every route),
// so we use an ALLOWLIST — only render the FAB on /profile.
// This is the fix for the icon appearing on Home, Goals, Projector, Portfolio.
const ALLOWED_ROUTES = ["/profile"];

// ─── Bounce-dot keyframes injected once ──────────────────────────
const BOUNCE_CSS = `
@keyframes mk-bounce {
  0%,80%,100% { transform:translateY(0);   opacity:.35; }
  40%         { transform:translateY(-5px); opacity:1;   }
}
.mk-dot {
  display:inline-block; width:6px; height:6px; border-radius:50%;
  background:#D4AF37;
  animation:mk-bounce 1.3s infinite ease-in-out;
}
.mk-dot:nth-child(2){ animation-delay:.18s; }
.mk-dot:nth-child(3){ animation-delay:.36s; }
@keyframes mk-slide-up {
  from{ transform:translateY(60px); opacity:0; }
  to  { transform:translateY(0);    opacity:1; }
}
@keyframes mk-fade-in {
  from{ opacity:0; } to{ opacity:1; }
}
`;

// ─── Palette (dark-first; adapts lightly for day via bg swap) ────
const C = {
  gold:        "#D4AF37",
  goldDeep:    "#A8860C",
  goldGlow:    "rgba(212,175,55,0.18)",
  surface:     "#111111",
  surface2:    "#1A1A1A",
  border:      "rgba(212,175,55,0.13)",
  borderStrong:"rgba(212,175,55,0.28)",
  textPrimary: "#FFFFFF",
  textMuted:   "#A0A0A0",
  black:       "#0A0A0A",
  green:       "#10B981",
  greenDim:    "rgba(16,185,129,0.14)",
  greenBorder: "rgba(16,185,129,0.35)",
};

// ─────────────────────────────────────────────────────────────────
export function FeedbackButton() {
  // ✅ Step 1: All hook declarations first
  const [open,    setOpen]    = useState(false);
  const [messages,setMessages]= useState<ChatMessage[]>([]);
  const [input,   setInput]   = useState("");
  const [loading, setLoading] = useState(false);
  const [chatId,  setChatId]  = useState<string | null>(null);
  const [booting, setBooting] = useState(false);
  const [online,  setOnline]  = useState(true);

  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef  = useRef<HTMLTextAreaElement>(null);

  // ✅ Step 2: ALL useEffect hooks move up here
  // Online/offline indicator
  useEffect(() => {
    const up   = () => setOnline(true);
    const down = () => setOnline(false);
    window.addEventListener("online",  up);
    window.addEventListener("offline", down);
    return () => { window.removeEventListener("online", up); window.removeEventListener("offline", down); };
  }, []);

  // Bootstrap chat session when modal opens
  useEffect(() => {
    if (!open) return;
    let cancelled = false;

    async function boot() {
      setBooting(true);
      try {
        const { data: session } = await supabase.auth.getSession();
        const userId = session.session?.user?.id;
        if (!userId) return;

        const { data: existing } = await supabase
          .from("support_chats")
          .select("id, messages")
          .eq("user_id", userId)
          .eq("status", "open")
          .order("created_at", { ascending: false })
          .limit(1)
          .maybeSingle();

        if (cancelled) return;

        if (existing) {
          setChatId(existing.id);
          const stored = (existing.messages ?? []) as any[];
          setMessages(stored.map((m: any) => ({
            id: crypto.randomUUID(),
            role: m.role as "user" | "assistant",
            content: m.content,
            suggested_actions: m.suggested_actions ?? [],
          })));
        } else {
          const { data: created } = await supabase
            .from("support_chats")
            .insert({ user_id: userId, messages: [], status: "open" })
            .select("id")
            .single();
          if (!cancelled && created) {
            setChatId(created.id);
            setMessages([]);
          }
        }
      } finally {
        if (!cancelled) setBooting(false);
      }
    }

    boot();
    return () => { cancelled = true; };
  }, [open]);

  // Auto-scroll
  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, loading]);

  // Focus input once loaded
  useEffect(() => {
    if (open && !booting) setTimeout(() => inputRef.current?.focus(), 80);
  }, [open, booting]);

  // ✅ Step 3: Safe to early-return now
  // ALLOWLIST: only show on /profile tab and its sub-paths.
  // Returns null on every other tab (Home, Goals, Projector, Portfolio, MILIKI AI).
  const onProfileTab = ALLOWED_ROUTES.some(r =>
    window.location.pathname === r || window.location.pathname.startsWith(r + "/")
  );
  if (!onProfileTab) return null;

  // Send message
  async function send(text: string) {
    const trimmed = text.trim();
    if (!trimmed || loading) return;
    setInput("");
    // Reset textarea height
    if (inputRef.current) inputRef.current.style.height = "auto";

    const userMsg: ChatMessage = { id: crypto.randomUUID(), role: "user", content: trimmed };
    setMessages(prev => [...prev, userMsg]);
    setLoading(true);

    try {
      const { data: sessionData } = await supabase.auth.getSession();
      const token = sessionData.session?.access_token;
      if (!token) throw new Error("No session");

      const history = messages.map(m => ({ role: m.role, content: m.content }));

      const res = await fetch("/api/support/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ message: trimmed, chat_id: chatId, history }),
      });

      if (!res.ok) throw new Error(`${res.status}`);
      const data = await res.json() as { reply: string; suggested_actions?: Array<{ label: string; route: string }> };

      setMessages(prev => [...prev, {
        id: crypto.randomUUID(),
        role: "assistant",
        content: data.reply,
        suggested_actions: data.suggested_actions ?? [],
      }]);
    } catch {
      setMessages(prev => [...prev, {
        id: crypto.randomUUID(),
        role: "assistant",
        content: "I couldn't connect right now. Try again or email support@vtecgroup.co.ke.",
        suggested_actions: [],
      }]);
    } finally {
      setLoading(false);
    }
  }

  function onKey(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(input); }
  }

  // ─── Render ─────────────────────────────────────────────────────
  return (
    <>
      <style>{BOUNCE_CSS}</style>

      {/* ── FAB ── */}
      {!open && (
        <button
          onClick={() => setOpen(true)}
          aria-label="Open support chat"
          className="miliki-press"
          style={{
            position: "fixed", bottom: 80, right: 16,
            width: 50, height: 50, borderRadius: "50%",
            background: `linear-gradient(135deg, ${C.gold}, ${C.goldDeep})`,
            boxShadow: `0 4px 20px ${C.goldGlow}, 0 0 0 3px rgba(212,175,55,0.10)`,
            border: "none", cursor: "pointer", zIndex: 60,
            display: "flex", alignItems: "center", justifyContent: "center",
          }}
        >
          <Headphones size={22} color={C.black} strokeWidth={2.25} />
        </button>
      )}

      {/* ── Backdrop ── */}
      {open && (
        <div
          onClick={() => setOpen(false)}
          style={{
            position: "fixed", inset: 0, zIndex: 100,
            background: "rgba(0,0,0,0.65)",
            backdropFilter: "blur(6px)",
            display: "flex", alignItems: "flex-end",
            animation: "mk-fade-in 0.2s ease-out",
          }}
        >
          {/* ── Modal sheet ── */}
          <div
            onClick={e => e.stopPropagation()}
            style={{
              width: "100%", maxWidth: 480, margin: "0 auto",
              background: C.surface,
              borderRadius: "24px 24px 0 0",
              border: `1px solid ${C.borderStrong}`,
              borderBottom: "none",
              boxShadow: `0 -12px 60px rgba(0,0,0,0.5), 0 -1px 0 ${C.borderStrong}`,
              display: "flex", flexDirection: "column",
              maxHeight: "88vh", overflow: "hidden",
              animation: "mk-slide-up 0.28s cubic-bezier(0.34,1.1,0.64,1)",
            }}
          >
            {/* ── Header ── */}
            <div style={{
              padding: "18px 20px 14px",
              borderBottom: `1px solid ${C.border}`,
              display: "flex", alignItems: "center", justifyContent: "space-between",
              flexShrink: 0,
              background: "#0D0D0D",
            }}>
              <div style={{ display: "flex", alignItems: "center", gap: 9 }}>
                {/* Gold circle icon */}
                <div style={{
                  width: 34, height: 34, borderRadius: "50%",
                  background: `linear-gradient(135deg, ${C.gold}, ${C.goldDeep})`,
                  display: "flex", alignItems: "center", justifyContent: "center",
                  boxShadow: `0 2px 10px ${C.goldGlow}`,
                  flexShrink: 0,
                }}>
                  <HelpCircle size={16} color={C.black} strokeWidth={2.5} />
                </div>

                <div>
                  <div style={{ display: "flex", alignItems: "center", gap: 7 }}>
                    <span style={{ fontFamily: "Inter", fontWeight: 700, fontSize: 15, color: C.textPrimary }}>
                      Support Chat
                    </span>
                    {/* Online pill */}
                    <span style={{
                      display: "flex", alignItems: "center", gap: 4,
                      background: online ? C.greenDim : "rgba(239,68,68,0.12)",
                      border: `1px solid ${online ? C.greenBorder : "rgba(239,68,68,0.35)"}`,
                      color: online ? C.green : "#EF4444",
                      fontSize: 10, fontWeight: 600,
                      padding: "2px 8px", borderRadius: 99,
                      letterSpacing: "0.04em",
                    }}>
                      {online
                        ? <><Wifi size={9} strokeWidth={2.5}/> LIVE</>
                        : <><WifiOff size={9} strokeWidth={2.5}/> OFFLINE</>
                      }
                    </span>
                  </div>
                  <p style={{ fontFamily: "Inter", fontSize: 11, color: C.textMuted, marginTop: 1 }}>
                    AI-powered · Usually replies instantly
                  </p>
                </div>
              </div>

              <button
                onClick={() => setOpen(false)}
                aria-label="Close"
                style={{ background: "transparent", border: "none", cursor: "pointer", padding: 4, color: "#555" }}
              >
                <X size={20} color="#555555" />
              </button>
            </div>

            {/* ── Quick chips ── */}
            <div style={{
              display: "flex", gap: 8, padding: "12px 16px 10px",
              overflowX: "auto", flexShrink: 0,
              borderBottom: `1px solid ${C.border}`,
            }}>
              {QUICK_PROMPTS.map(p => (
                <button
                  key={p}
                  onClick={() => send(p)}
                  disabled={loading}
                  style={{
                    flexShrink: 0,
                    background: "rgba(212,175,55,0.07)",
                    border: `1px solid rgba(212,175,55,0.22)`,
                    borderRadius: 999,
                    padding: "6px 13px",
                    fontFamily: "Inter", fontSize: 12, fontWeight: 500,
                    color: C.gold,
                    cursor: loading ? "not-allowed" : "pointer",
                    opacity: loading ? 0.5 : 1,
                    transition: "background 0.15s, opacity 0.15s",
                    whiteSpace: "nowrap",
                  }}
                  onMouseEnter={e => { if (!loading) (e.currentTarget.style.background = "rgba(212,175,55,0.14)"); }}
                  onMouseLeave={e => { (e.currentTarget.style.background = "rgba(212,175,55,0.07)"); }}
                >
                  {p}
                </button>
              ))}
            </div>

            {/* ── Chat feed ── */}
            <div
              ref={scrollRef}
              style={{
                flex: 1, overflowY: "auto", minHeight: 0,
                padding: "16px", display: "flex", flexDirection: "column", gap: 12,
              }}
            >
              {/* Booting skeleton */}
              {booting && (
                <div style={{ textAlign: "center", padding: "40px 0", color: C.textMuted, fontSize: 13 }}>
                  Loading conversation...
                </div>
              )}

              {/* Empty state */}
              {!booting && messages.length === 0 && (
                <div style={{ textAlign: "center", padding: "36px 20px" }}>
                  <div style={{
                    width: 56, height: 56, borderRadius: "50%", margin: "0 auto 14px",
                    background: `linear-gradient(135deg, ${C.gold}, ${C.goldDeep})`,
                    display: "flex", alignItems: "center", justifyContent: "center",
                    boxShadow: `0 4px 20px ${C.goldGlow}`,
                  }}>
                    <Headphones size={26} color={C.black} strokeWidth={2} />
                  </div>
                  <p style={{ fontFamily: "Inter", fontWeight: 700, fontSize: 15, color: C.textPrimary, marginBottom: 6 }}>
                    How can we help you today?
                  </p>
                  <p style={{ fontFamily: "Inter", fontSize: 12.5, color: C.textMuted, lineHeight: 1.65, maxWidth: 260, margin: "0 auto" }}>
                    Ask about your account, plan limits, or any feature. Our AI responds instantly, 24/7.
                  </p>
                </div>
              )}

              {/* Messages */}
              {!booting && messages.map(msg => (
                <div key={msg.id} style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                  {msg.role === "user" ? (
                    /* User bubble */
                    <div style={{
                      alignSelf: "flex-end",
                      background: `linear-gradient(135deg, ${C.gold}, ${C.goldDeep})`,
                      color: C.black,
                      borderRadius: "16px 16px 2px 16px",
                      padding: "10px 14px",
                      maxWidth: "80%",
                      fontFamily: "Inter", fontSize: 13, fontWeight: 500, lineHeight: 1.5,
                      wordBreak: "break-word",
                      boxShadow: `0 2px 12px rgba(212,175,55,0.2)`,
                    }}>
                      {msg.content}
                    </div>
                  ) : (
                    /* Bot bubble */
                    <div style={{ display: "flex", flexDirection: "column", gap: 7, alignSelf: "flex-start", maxWidth: "85%" }}>
                      {/* Avatar + bubble row */}
                      <div style={{ display: "flex", gap: 8, alignItems: "flex-start" }}>
                        <div style={{
                          width: 26, height: 26, borderRadius: "50%", flexShrink: 0, marginTop: 2,
                          background: `linear-gradient(135deg, rgba(212,175,55,0.25), rgba(212,175,55,0.08))`,
                          border: `1px solid rgba(212,175,55,0.25)`,
                          display: "flex", alignItems: "center", justifyContent: "center",
                        }}>
                          <span style={{ width: 7, height: 7, borderRadius: "50%", background: C.gold, display: "block" }} />
                        </div>
                        <div style={{
                          background: C.surface2,
                          border: `1px solid rgba(212,175,55,0.10)`,
                          color: C.textPrimary,
                          borderRadius: "16px 16px 16px 2px",
                          padding: "10px 14px",
                          fontFamily: "Inter", fontSize: 13, lineHeight: 1.6,
                          wordBreak: "break-word",
                        }}>
                          {msg.content}
                        </div>
                      </div>

                      {/* Suggested action chips */}
                      {!!msg.suggested_actions?.length && (
                        <div style={{ display: "flex", flexWrap: "wrap", gap: 6, paddingLeft: 34 }}>
                          {msg.suggested_actions.map((a, i) => (
                            <button
                              key={i}
                              onClick={() => { setOpen(false); window.location.href = a.route; }}
                              style={{
                                display: "flex", alignItems: "center", gap: 4,
                                background: "rgba(212,175,55,0.07)",
                                border: `1px solid rgba(212,175,55,0.25)`,
                                borderRadius: 999,
                                padding: "5px 12px",
                                fontFamily: "Inter", fontSize: 11.5, fontWeight: 500,
                                color: C.gold, cursor: "pointer",
                              }}
                            >
                              {a.label}
                              <ChevronRight size={11} strokeWidth={2.5} />
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              ))}

              {/* Typing indicator */}
              {loading && (
                <div style={{
                  alignSelf: "flex-start",
                  display: "flex", alignItems: "flex-start", gap: 8,
                }}>
                  <div style={{
                    width: 26, height: 26, borderRadius: "50%", flexShrink: 0, marginTop: 2,
                    background: `linear-gradient(135deg, rgba(212,175,55,0.25), rgba(212,175,55,0.08))`,
                    border: `1px solid rgba(212,175,55,0.25)`,
                    display: "flex", alignItems: "center", justifyContent: "center",
                  }}>
                    <span style={{ width: 7, height: 7, borderRadius: "50%", background: C.gold, display: "block" }} />
                  </div>
                  <div style={{
                    background: C.surface2,
                    border: `1px solid rgba(212,175,55,0.10)`,
                    borderRadius: "16px 16px 16px 2px",
                    padding: "13px 16px",
                    display: "flex", alignItems: "center", gap: 0,
                  }}>
                    <span className="mk-dot" />
                    <span className="mk-dot" />
                    <span className="mk-dot" />
                  </div>
                </div>
              )}
            </div>

            {/* ── Input bar ── */}
            <div style={{
              borderTop: `1px solid ${C.border}`,
              padding: "12px 14px",
              display: "flex", alignItems: "flex-end", gap: 10,
              background: "#0D0D0D", flexShrink: 0,
            }}>
              <textarea
                ref={inputRef}
                value={input}
                placeholder="Ask us anything..."
                rows={1}
                onChange={e => {
                  setInput(e.target.value);
                  e.target.style.height = "auto";
                  e.target.style.height = `${Math.min(e.target.scrollHeight, 110)}px`;
                }}
                onKeyDown={onKey}
                onFocus={e  => (e.currentTarget.style.borderColor = "rgba(212,175,55,0.5)")}
                onBlur={e   => (e.currentTarget.style.borderColor = "rgba(212,175,55,0.15)")}
                style={{
                  flex: 1, resize: "none", overflowY: "auto", maxHeight: 110,
                  background: C.surface2,
                  border: "1px solid rgba(212,175,55,0.15)",
                  borderRadius: 14, padding: "10px 14px",
                  fontFamily: "Inter", fontSize: 13, color: C.textPrimary,
                  outline: "none", lineHeight: 1.5,
                  transition: "border-color 0.15s",
                }}
              />

              <button
                onClick={() => send(input)}
                disabled={loading || !input.trim()}
                aria-label="Send"
                className="miliki-press"
                style={{
                  width: 42, height: 42, flexShrink: 0, borderRadius: "50%", border: "none",
                  background: loading || !input.trim()
                    ? "rgba(212,175,55,0.15)"
                    : `linear-gradient(135deg, ${C.gold}, ${C.goldDeep})`,
                  cursor: loading || !input.trim() ? "not-allowed" : "pointer",
                  display: "flex", alignItems: "center", justifyContent: "center",
                  transition: "background 0.2s",
                  boxShadow: !loading && input.trim() ? `0 2px 12px ${C.goldGlow}` : "none",
                }}
              >
                <Send size={16}
                  color={!loading && input.trim() ? C.black : "rgba(212,175,55,0.4)"}
                  strokeWidth={2.25}
                />
              </button>
            </div>

            {/* ── Footer note ── */}
            <div style={{
              textAlign: "center", padding: "8px 16px 14px",
              fontFamily: "Inter", fontSize: 10.5, color: "#444444",
              background: "#0D0D0D",
            }}>
              MILIKI Support · support@vtecgroup.co.ke
            </div>
          </div>
        </div>
      )}
    </>
  );
}