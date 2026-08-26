import React, { useState, useRef, useEffect } from "react";
import { useNavigate } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { notify } from "@/lib/notify";
import {
  ArrowLeft, Mail, Trash2, Send, Brain, Target, BarChart2,
  TrendingUp, ShieldCheck, Sparkles, X
} from "lucide-react";

// ─── Types ───────────────────────────────────────────────────────────────────
interface Message {
  id: string;
  role: "user" | "assistant";
  content: string;
  timestamp: Date;
}

interface FinancialContext {
  user_name: string;
  monthly_income: number;
  total_spent: number;
  remaining_balance: number;
  budget_used_pct: number;
  active_goals: any[];
  net_worth: number;
  portfolio: any[];
  subscription_plan: string;
  wealth_score: number;
}

// ─── Markdown Renderer (Supports Tables, Bold, and Lists) ────────────────────
function renderInline(text: string) {
  const parts = text.split(/(\*\*.*?\*\*)/g);
  return parts.map((part, index) => {
    if (part.startsWith('**') && part.endsWith('**')) {
      return <strong key={index} style={{ color: '#FFFFFF', fontWeight: 700 }}>{part.slice(2, -2)}</strong>;
    }
    return <span key={index}>{part}</span>;
  });
}

function renderMarkdown(text: string) {
  const lines = text.split('\n');
  const elements: React.ReactNode[] = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];

    // Detect Markdown Tables
    if (line.trim().startsWith('|') && lines[i + 1]?.includes('|-')) {
      const headers = line.split('|').filter(Boolean).map(h => h.trim());
      i += 2; // skip header and separator
      const rows = [];
      while (i < lines.length && lines[i].trim().startsWith('|')) {
        rows.push(lines[i].split('|').filter(Boolean).map(c => c.trim()));
        i++;
      }
      elements.push(
        <div key={`table-${i}`} style={{ overflowX: 'auto', margin: '14px 0', borderRadius: 12, border: '1px solid rgba(212,175,55,0.25)' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
            <thead>
              <tr style={{ background: 'rgba(212,175,55,0.12)' }}>
                {headers.map((h, j) => (
                  <th key={j} style={{ padding: '10px 14px', color: '#D4AF37', fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: 1, borderBottom: '1px solid rgba(212,175,55,0.25)' }}>
                    {renderInline(h)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((row, ri) => (
                <tr key={ri} style={{ background: ri % 2 === 0 ? 'transparent' : 'rgba(255,255,255,0.02)' }}>
                  {row.map((cell, ci) => (
                    <td key={ci} style={{ padding: '10px 14px', color: '#E8E0CC', fontSize: 13, borderBottom: i < rows.length - 1 ? '1px solid rgba(255,255,255,0.05)' : 'none' }}>
                      {renderInline(cell)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
      continue;
    }

    // Detect Bullet Points
    if (line.trim().match(/^[-*•]\s+/)) {
      elements.push(
        <div key={`ul-${i}`} style={{ display: 'flex', gap: 10, margin: '6px 0', paddingLeft: 8 }}>
          <span style={{ color: '#D4AF37', marginTop: 1 }}>•</span>
          <span style={{ color: '#E8E0CC', fontSize: 14, lineHeight: 1.6 }}>{renderInline(line.replace(/^[-*•]\s+/, ''))}</span>
        </div>
      );
      i++;
      continue;
    }

    // Standard Text
    if (line.trim() !== '') {
      elements.push(
        <p key={`p-${i}`} style={{ color: '#E8E0CC', fontSize: 14, lineHeight: 1.6, margin: '0 0 10px 0' }}>
          {renderInline(line)}
        </p>
      );
    } else {
       elements.push(<div key={`br-${i}`} style={{ height: 4 }} />);
    }
    i++;
  }
  return elements;
}

const FEATURE_CARDS = [
  { icon: <BarChart2 size={20} />, title: "Cashflow Analysis", desc: "Live income vs expense diagnostics", prompt: "Run a full cashflow analysis for this month and tell me where I'm overspending." },
  { icon: <Target size={20} />, title: "Goal Intelligence", desc: "Smart savings path recommendations", prompt: "Give me a detailed table breakdown of all my active savings goals, including target, saved amount, and progress %." },
  { icon: <TrendingUp size={20} />, title: "Wealth Forecasting", desc: "Multi-scenario wealth projections", prompt: "Project my net worth and savings trajectory over the next 6 months in a table format." },
  { icon: <ShieldCheck size={20} />, title: "Financial Health", desc: "Institutional-grade score analysis", prompt: "Run a full financial health diagnostic and tell me exactly what's dragging my wealth score down." },
];

const QUICK_STARTS = [
  "Where did my money go this month?",
  "What will my wealth look like in 6 months?",
  "Give me a table breakdown of my active goals."
];

export function MaliChatScreen() {
  const navigate = useNavigate();
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [sendingReport, setSendingReport] = useState(false);
  const [showClearConfirm, setShowClearConfirm] = useState(false);
  const [financialCtx, setFinancialCtx] = useState<FinancialContext | null>(null);
  
  const bottomRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => { loadFinancialContext(); }, []);
  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: "smooth" }); }, [messages, loading]);

  async function loadFinancialContext() {
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) return;

      const [budgetRes, goalsRes, profileRes] = await Promise.all([
        supabase.from("budgets").select("*").eq("user_id", session.user.id).order("created_at", { ascending: false }).limit(1).single(),
        supabase.from("goals").select("*").eq("user_id", session.user.id).eq("status", "active"),
        supabase.from("profiles").select("*").eq("id", session.user.id).single(),
      ]);

      const monthly_income = budgetRes.data?.monthly_income ?? 0;
      const total_spent = budgetRes.data?.total_spent ?? 0;

      setFinancialCtx({
        user_name: profileRes.data?.full_name ?? session.user.email ?? "User",
        monthly_income,
        total_spent,
        remaining_balance: monthly_income - total_spent,
        budget_used_pct: monthly_income > 0 ? Math.round((total_spent / monthly_income) * 100) : 0,
        active_goals: goalsRes.data ?? [],
        net_worth: profileRes.data?.net_worth ?? 0,
        portfolio: profileRes.data?.portfolio ?? [],
        subscription_plan: profileRes.data?.plan ?? "Starter",
        wealth_score: profileRes.data?.wealth_score ?? 0,
      });
    } catch (err) {
      console.error("Failed to load financial context:", err);
    }
  }

  async function sendMessage(text: string) {
    if (!text.trim() || loading) return;
    setInput("");
    if (inputRef.current) inputRef.current.style.height = "auto";

    const userMsg: Message = { id: Date.now().toString(), role: "user", content: text.trim(), timestamp: new Date() };
    setMessages(prev => [...prev, userMsg]);
    setLoading(true);

    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) throw new Error("Not authenticated");

      const history = [...messages, userMsg].map(m => ({
        role: m.role === "user" ? "user" : "model",
        parts: [{ text: m.content }],
      }));

      const resp = await fetch(`${import.meta.env.VITE_SUPABASE_URL}/functions/v1/mali-chat`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({ messages: history, financial_context: financialCtx }),
      });

      const data = await resp.json();
      if (!data.success) throw new Error(data.error ?? "Failed to connect to MILIKI AI");

      setMessages(prev => [...prev, {
        id: (Date.now() + 1).toString(),
        role: "assistant",
        content: data.message,
        timestamp: new Date(),
      }]);
    } catch (err: any) {
      notify.warning(err.message ?? "Connection error. Please try again.");
    } finally {
      setLoading(false);
      setTimeout(() => inputRef.current?.focus(), 100);
    }
  }

  async function sendEmailReport() {
    if (sendingReport) return;
    setSendingReport(true);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) throw new Error("Not authenticated");

      const resp = await fetch(`${import.meta.env.VITE_SUPABASE_URL}/functions/v1/email-financial-report`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${session.access_token}`,
        },
        body: JSON.stringify(financialCtx),
      });

      const data = await resp.json();
      if (!data.success) throw new Error(data.error ?? "Server configuration error");
      notify.success("Financial report generated and sent to your email!");
    } catch (err: any) {
      notify.warning(err.message ?? "Failed to send report");
    } finally {
      setSendingReport(false);
    }
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", height: "100dvh", background: "#0A0A0A", fontFamily: "Inter, sans-serif" }}>
      
      {/* ── Header ── */}
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "16px 20px", background: "#111111", borderBottom: "1px solid rgba(212,175,55,0.15)", flexShrink: 0 }}>
        <button onClick={() => navigate({ to: "/home" })} style={{ background: "transparent", border: "none", color: "#D4AF37", cursor: "pointer", display: "flex", alignItems: "center" }}>
          <ArrowLeft size={20} />
        </button>
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <div style={{ width: 8, height: 8, borderRadius: "50%", background: "#22C55E", boxShadow: "0 0 8px #22C55E" }} />
          <span style={{ color: "#D4AF37", fontWeight: 800, fontSize: 15, letterSpacing: 1 }}>MILIKI AI</span>
          <span style={{ background: "rgba(212,175,55,0.15)", border: "1px solid rgba(212,175,55,0.3)", color: "#D4AF37", fontSize: 9, fontWeight: 700, padding: "2px 6px", borderRadius: 12 }}>v2.6</span>
        </div>
        <div style={{ display: "flex", gap: 14 }}>
          <button onClick={sendEmailReport} disabled={sendingReport} style={{ background: "transparent", border: "none", color: "#D4AF37", cursor: sendingReport ? "not-allowed" : "pointer", opacity: sendingReport ? 0.5 : 1 }}>
            {sendingReport ? <Sparkles size={18} className="animate-spin" /> : <Mail size={18} />}
          </button>
          <button onClick={() => setShowClearConfirm(true)} style={{ background: "transparent", border: "none", color: "#D4AF37", cursor: "pointer" }}>
            <Trash2 size={18} />
          </button>
        </div>
      </div>

      {/* ── Clear Confirm Modal ── */}
      {showClearConfirm && (
        <div style={{ position: "fixed", inset: 0, zIndex: 999, background: "rgba(0,0,0,0.85)", display: "flex", alignItems: "center", justifyContent: "center", padding: 20 }} onClick={() => setShowClearConfirm(false)}>
          <div style={{ width: "100%", maxWidth: 320, background: "#111111", border: "1px solid rgba(212,175,55,0.3)", borderRadius: 20, padding: 24 }} onClick={e => e.stopPropagation()}>
            <h3 style={{ color: "#FFFFFF", fontSize: 16, fontWeight: 700, marginBottom: 8 }}>Clear Conversation?</h3>
            <p style={{ color: "#A0A0A0", fontSize: 13, marginBottom: 24, lineHeight: 1.5 }}>This will permanently wipe this session's chat history.</p>
            <div style={{ display: "flex", gap: 10 }}>
              <button onClick={() => setShowClearConfirm(false)} style={{ flex: 1, padding: "12px", background: "transparent", border: "1px solid #333", borderRadius: 10, color: "#FFF", fontWeight: 600, cursor: "pointer" }}>Cancel</button>
              <button onClick={() => { setMessages([]); setShowClearConfirm(false); notify.success("Chat cleared"); }} style={{ flex: 1, padding: "12px", background: "#EF4444", border: "none", borderRadius: 10, color: "#FFF", fontWeight: 700, cursor: "pointer" }}>Clear All</button>
            </div>
          </div>
        </div>
      )}

      {/* ── Scroll Area ── */}
      <div style={{ flex: 1, overflowY: "auto", padding: "20px", scrollbarWidth: "none" }}>
        {messages.length === 0 && (
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", paddingTop: 20 }}>
            <div style={{ width: 64, height: 64, background: "rgba(212,175,55,0.08)", border: "1px solid rgba(212,175,55,0.25)", borderRadius: 20, display: "flex", alignItems: "center", justifyContent: "center", color: "#D4AF37", marginBottom: 16 }}>
              <Brain size={32} />
            </div>
            <h1 style={{ fontSize: 24, fontWeight: 900, color: "#D4AF37", letterSpacing: 2, marginBottom: 8 }}>MILIKI AI</h1>
            <p style={{ color: "#A0A0A0", fontSize: 13, textAlign: "center", maxWidth: 280, lineHeight: 1.6, marginBottom: 32 }}>Your personal financial intelligence engine — powered by live data.</p>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, width: "100%", marginBottom: 32 }}>
              {FEATURE_CARDS.map((card, i) => (
                <button key={i} onClick={() => sendMessage(card.prompt)} style={{ background: "#111111", border: "1px solid rgba(212,175,55,0.15)", borderRadius: 16, padding: "16px", textAlign: "left", cursor: "pointer", transition: "all 0.2s ease" }} onMouseEnter={e => e.currentTarget.style.borderColor = "rgba(212,175,55,0.5)"} onMouseLeave={e => e.currentTarget.style.borderColor = "rgba(212,175,55,0.15)"}>
                  <div style={{ color: "#D4AF37", marginBottom: 8 }}>{card.icon}</div>
                  <div style={{ color: "#FFFFFF", fontSize: 13, fontWeight: 700, marginBottom: 4 }}>{card.title}</div>
                  <div style={{ color: "#888888", fontSize: 11, lineHeight: 1.4 }}>{card.desc}</div>
                </button>
              ))}
            </div>

            <div style={{ width: "100%" }}>
              <p style={{ fontSize: 10, color: "#555", fontWeight: 700, letterSpacing: 2, textAlign: "center", marginBottom: 12 }}>QUICK START</p>
              {QUICK_STARTS.map((qs, i) => (
                <button key={i} onClick={() => sendMessage(qs)} style={{ width: "100%", background: "#111111", border: "1px solid rgba(212,175,55,0.1)", borderRadius: 12, padding: "14px 16px", color: "#D4AF37", fontSize: 13, fontWeight: 500, textAlign: "left", marginBottom: 8, cursor: "pointer" }}>
                  {qs}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Chat Bubbles */}
        {messages.map(msg => (
          <div key={msg.id} style={{ display: "flex", flexDirection: "column", alignItems: msg.role === "user" ? "flex-end" : "flex-start", marginBottom: 20 }}>
            {msg.role === "assistant" && (
              <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 6 }}>
                <div style={{ width: 24, height: 24, background: "rgba(212,175,55,0.15)", borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center" }}><Brain size={12} color="#D4AF37" /></div>
                <span style={{ fontSize: 10, color: "#888", fontWeight: 700, letterSpacing: 1 }}>MILIKI AI</span>
              </div>
            )}
            <div style={msg.role === "user" ? {
              background: "linear-gradient(135deg, #D4AF37, #A8860C)", color: "#0A0A0A", borderRadius: "18px 18px 4px 18px", padding: "12px 16px", maxWidth: "85%", fontSize: 14, fontWeight: 600, lineHeight: 1.5
            } : {
              background: "#111111", border: "1px solid rgba(212,175,55,0.25)", color: "#FFFFFF", borderRadius: "4px 18px 18px 18px", padding: "16px", maxWidth: "95%"
            }}>
              {msg.role === "user" ? msg.content : renderMarkdown(msg.content)}
            </div>
          </div>
        ))}

        {loading && (
          <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-start", marginBottom: 20 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 6 }}>
              <div style={{ width: 24, height: 24, background: "rgba(212,175,55,0.15)", borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center" }}><Brain size={12} color="#D4AF37" /></div>
              <span style={{ fontSize: 10, color: "#888", fontWeight: 700, letterSpacing: 1 }}>MILIKI AI</span>
            </div>
            <div style={{ background: "#111111", border: "1px solid rgba(212,175,55,0.25)", borderRadius: "4px 18px 18px 18px", padding: "16px 20px", display: "flex", gap: 6 }}>
              {[0, 1, 2].map(i => (
                <div key={i} style={{ width: 6, height: 6, background: "#D4AF37", borderRadius: "50%", animation: `pulse 1s ease-in-out ${i * 0.2}s infinite` }} />
              ))}
            </div>
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      {/* ── Input Bar ── */}
      <div style={{ padding: "12px 16px 20px", background: "#0A0A0A", borderTop: "1px solid rgba(212,175,55,0.15)", flexShrink: 0 }}>
        <div style={{ display: "flex", alignItems: "flex-end", gap: 10, background: "#111111", border: "1px solid rgba(212,175,55,0.3)", borderRadius: 20, padding: "10px 10px 10px 16px" }}>
          <textarea
            ref={inputRef} value={input}
            onChange={e => { setInput(e.target.value); e.target.style.height = "auto"; e.target.style.height = Math.min(e.target.scrollHeight, 120) + "px"; }}
            onKeyDown={e => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); sendMessage(input); } }}
            placeholder="Ask MILIKI AI to run financial diagnostics..."
            rows={1} disabled={loading}
            style={{ flex: 1, background: "transparent", border: "none", outline: "none", resize: "none", color: "#FFFFFF", fontSize: 14, lineHeight: 1.5, maxHeight: 120, padding: 0 }}
          />
          <button
            onClick={() => sendMessage(input)}
            disabled={!input.trim() || loading}
            style={{ width: 38, height: 38, flexShrink: 0, borderRadius: 12, border: "none", background: input.trim() && !loading ? "linear-gradient(135deg, #D4AF37, #A8860C)" : "rgba(212,175,55,0.1)", color: input.trim() && !loading ? "#0A0A0A" : "rgba(212,175,55,0.4)", display: "flex", alignItems: "center", justifyContent: "center", cursor: input.trim() && !loading ? "pointer" : "not-allowed" }}
          >
            <Send size={16} />
          </button>
        </div>
      </div>

      <style>{`
        @keyframes pulse { 0%, 100% { opacity: 0.3; transform: scale(0.8); } 50% { opacity: 1; transform: scale(1.1); } }
        @keyframes spin { 100% { transform: rotate(360deg); } }
        .animate-spin { animation: spin 1s linear infinite; }
        textarea::-webkit-scrollbar { width: 0px; }
      `}</style>
    </div>
  );
}

// To use this file, export MaliChatScreen as Route in your router file, e.g.:
// export const Route = createFileRoute("/mali")({ component: MaliChatScreen });
