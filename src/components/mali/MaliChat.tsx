import React, {
  useState,
  useRef,
  useEffect,
  useCallback,
  useMemo,
} from "react";
import { useNavigate } from "@tanstack/react-router";
import { createClient } from "@supabase/supabase-js";

// ─── Supabase client ────────────────────────────────────────────────────────
const supabase = createClient(
  import.meta.env.VITE_SUPABASE_URL,
  import.meta.env.VITE_SUPABASE_ANON_KEY
);

// ─── Types ───────────────────────────────────────────────────────────────────
interface Message {
  id: string;
  role: "user" | "assistant";
  content: string;
  timestamp: Date;
  actions?: ActionChip[];
}

interface ActionChip {
  label: string;
  prompt: string;
}

interface FinancialContext {
  user_name: string;
  monthly_income: number;
  total_spent: number;
  remaining_balance: number;
  budget_used_pct: number;
  active_goals: { name: string; target: number; current: number; progress: number }[];
  net_worth: number;
  portfolio: { asset: string; value: number; allocation_pct: number }[];
  subscription_plan: string;
  wealth_score: number;
  top_expense_categories: { name: string; amount: number }[];
}

interface Toast {
  id: string;
  type: "success" | "warning" | "error";
  message: string;
}

// ─── Icon Components ─────────────────────────────────────────────────────────
const BrainIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
    <path d="M9.5 2A2.5 2.5 0 0 1 12 4.5v15a2.5 2.5 0 0 1-4.96-.46 2.5 2.5 0 0 1-1.07-4.73A3 3 0 0 1 5 12a3 3 0 0 1-2-2.83 2.5 2.5 0 0 1 1.41-4.41A2.5 2.5 0 0 1 9.5 2Z"/>
    <path d="M14.5 2A2.5 2.5 0 0 0 12 4.5v15a2.5 2.5 0 0 0 4.96-.46 2.5 2.5 0 0 0 1.07-4.73A3 3 0 0 0 19 12a3 3 0 0 0 2-2.83 2.5 2.5 0 0 0-1.41-4.41A2.5 2.5 0 0 0 14.5 2Z"/>
  </svg>
);

const TrendingUpIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <polyline points="23 6 13.5 15.5 8.5 10.5 1 18"/>
    <polyline points="17 6 23 6 23 12"/>
  </svg>
);

const TargetIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/>
  </svg>
);

const BarChartIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <line x1="12" y1="20" x2="12" y2="10"/><line x1="18" y1="20" x2="18" y2="4"/><line x1="6" y1="20" x2="6" y2="16"/>
  </svg>
);

const ShieldCheckIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><polyline points="9 12 11 14 15 10"/>
  </svg>
);

const TrendingDownIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <polyline points="23 18 13.5 8.5 8.5 13.5 1 6"/>
    <polyline points="17 18 23 18 23 12"/>
  </svg>
);

const SendIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/>
  </svg>
);

const MailIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/>
    <polyline points="22,6 12,13 2,6"/>
  </svg>
);

const TrashIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/>
  </svg>
);

const BackIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <polyline points="15 18 9 12 15 6"/>
  </svg>
);

const XIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
    <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
  </svg>
);

// ─── Markdown renderer (tables, bold, lists) ──────────────────────────────
function renderMarkdown(text: string): React.ReactNode {
  const lines = text.split("\n");
  const elements: React.ReactNode[] = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];

    // Table detection
    if (line.trim().startsWith("|") && lines[i + 1]?.trim().startsWith("|---")) {
      const headerLine = line;
      const headers = headerLine.split("|").filter(Boolean).map(h => h.trim());
      i += 2; // skip separator
      const rows: string[][] = [];
      while (i < lines.length && lines[i].trim().startsWith("|")) {
        rows.push(lines[i].split("|").filter(Boolean).map(c => c.trim()));
        i++;
      }
      elements.push(
        <div key={i} style={{ overflowX: "auto", margin: "12px 0" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
            <thead>
              <tr>
                {headers.map((h, j) => (
                  <th key={j} style={{
                    padding: "8px 12px",
                    background: "rgba(212,175,55,0.12)",
                    color: "#D4AF37",
                    fontWeight: 700,
                    fontSize: 11,
                    letterSpacing: "0.08em",
                    textTransform: "uppercase",
                    borderBottom: "1px solid rgba(212,175,55,0.25)",
                    textAlign: "left",
                    whiteSpace: "nowrap",
                  }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((row, ri) => (
                <tr key={ri} style={{ background: ri % 2 === 0 ? "transparent" : "rgba(255,255,255,0.02)" }}>
                  {row.map((cell, ci) => (
                    <td key={ci} style={{
                      padding: "8px 12px",
                      color: "#E8E0CC",
                      fontSize: 13,
                      borderBottom: "1px solid rgba(255,255,255,0.05)",
                    }}>{renderInline(cell)}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
      continue;
    }

    // Bullet list
    if (line.trim().match(/^[-*•]\s+/)) {
      const items: string[] = [];
      while (i < lines.length && lines[i].trim().match(/^[-*•]\s+/)) {
        items.push(lines[i].trim().replace(/^[-*•]\s+/, ""));
        i++;
      }
      elements.push(
        <ul key={i} style={{ margin: "8px 0", paddingLeft: 20, listStyle: "none" }}>
          {items.map((item, j) => (
            <li key={j} style={{ color: "#E8E0CC", fontSize: 14, lineHeight: 1.6, marginBottom: 4, display: "flex", gap: 8 }}>
              <span style={{ color: "#D4AF37", marginTop: 1 }}>▸</span>
              <span>{renderInline(item)}</span>
            </li>
          ))}
        </ul>
      );
      continue;
    }

    // Numbered list
    if (line.trim().match(/^\d+\.\s+/)) {
      const items: string[] = [];
      let num = 1;
      while (i < lines.length && lines[i].trim().match(/^\d+\.\s+/)) {
        items.push(lines[i].trim().replace(/^\d+\.\s+/, ""));
        i++;
      }
      elements.push(
        <ol key={i} style={{ margin: "8px 0", paddingLeft: 20, listStyle: "none" }}>
          {items.map((item, j) => (
            <li key={j} style={{ color: "#E8E0CC", fontSize: 14, lineHeight: 1.6, marginBottom: 4, display: "flex", gap: 10 }}>
              <span style={{ color: "#D4AF37", fontWeight: 700, minWidth: 18, fontSize: 12 }}>{j + 1}.</span>
              <span>{renderInline(item)}</span>
            </li>
          ))}
        </ol>
      );
      continue;
    }

    // H3 heading
    if (line.trim().startsWith("### ")) {
      elements.push(
        <div key={i} style={{ color: "#D4AF37", fontWeight: 700, fontSize: 13, letterSpacing: "0.06em", textTransform: "uppercase", margin: "14px 0 6px" }}>
          {line.trim().replace(/^### /, "")}
        </div>
      );
      i++;
      continue;
    }

    // H2 heading
    if (line.trim().startsWith("## ")) {
      elements.push(
        <div key={i} style={{ color: "#D4AF37", fontWeight: 800, fontSize: 15, margin: "16px 0 8px", borderBottom: "1px solid rgba(212,175,55,0.2)", paddingBottom: 6 }}>
          {line.trim().replace(/^## /, "")}
        </div>
      );
      i++;
      continue;
    }

    // Horizontal rule
    if (line.trim().match(/^[─━-]{3,}$/)) {
      elements.push(<div key={i} style={{ borderTop: "1px solid rgba(212,175,55,0.15)", margin: "12px 0" }} />);
      i++;
      continue;
    }

    // Empty line
    if (line.trim() === "") {
      elements.push(<div key={i} style={{ height: 6 }} />);
      i++;
      continue;
    }

    // Normal paragraph
    elements.push(
      <p key={i} style={{ margin: "0 0 4px", color: "#E8E0CC", fontSize: 14, lineHeight: 1.65 }}>
        {renderInline(line)}
      </p>
    );
    i++;
  }

  return <>{elements}</>;
}

function renderInline(text: string): React.ReactNode {
  const parts = text.split(/(\*\*[^*]+\*\*|`[^`]+`)/g);
  return parts.map((part, i) => {
    if (part.startsWith("**") && part.endsWith("**")) {
      return <strong key={i} style={{ color: "#F0E0A0", fontWeight: 700 }}>{part.slice(2, -2)}</strong>;
    }
    if (part.startsWith("`") && part.endsWith("`")) {
      return <code key={i} style={{ background: "rgba(212,175,55,0.12)", color: "#D4AF37", padding: "1px 5px", borderRadius: 4, fontSize: 12, fontFamily: "monospace" }}>{part.slice(1, -1)}</code>;
    }
    return <span key={i}>{part}</span>;
  });
}

// ─── Toast system ─────────────────────────────────────────────────────────
function useToasts() {
  const [toasts, setToasts] = useState<Toast[]>([]);

  const add = useCallback((type: Toast["type"], message: string) => {
    const id = Math.random().toString(36).slice(2);
    setToasts(t => [...t, { id, type, message }]);
    setTimeout(() => setToasts(t => t.filter(x => x.id !== id)), 4000);
  }, []);

  const remove = useCallback((id: string) => {
    setToasts(t => t.filter(x => x.id !== id));
  }, []);

  const notify = useMemo(() => ({
    success: (m: string) => add("success", m),
    warning: (m: string) => add("warning", m),
    error: (m: string) => add("error", m),
  }), [add]);

  return { toasts, notify, remove };
}

// ─── Suggested action chips per feature ──────────────────────────────────
const QUICK_STARTS = [
  { icon: <TrendingDownIcon />, label: "Where did my money go this month?", prompt: "Give me a full breakdown of where my money went this month, with a table sorted by largest expense category." },
  { icon: <BarChartIcon />, label: "What will my wealth look like in 6 months?", prompt: "Project my net worth and savings trajectory over the next 6 months based on my current income, expenses, and goals." },
  { icon: <TargetIcon />, label: "Give me a table breakdown of my active goals.", prompt: "Give me a detailed table breakdown of all my active savings goals, including target, saved amount, progress %, and estimated completion date." },
];

const FEATURE_CARDS = [
  { icon: <BarChartIcon />, title: "Cashflow Analysis", desc: "Live income vs expense diagnostics", prompt: "Run a full cashflow analysis for this month and tell me where I'm overspending." },
  { icon: <TargetIcon />, title: "Goal Intelligence", desc: "Smart savings path recommendations", prompt: "Analyse my active goals and recommend the optimal savings strategy to hit all of them." },
  { icon: <TrendingUpIcon />, title: "Wealth Forecasting", desc: "Multi-scenario wealth projections", prompt: "Give me a 12-month wealth forecast with optimistic, base, and pessimistic scenarios." },
  { icon: <ShieldCheckIcon />, title: "Financial Health", desc: "Institutional-grade score analysis", prompt: "Run a full financial health diagnostic and tell me exactly what's dragging my wealth score down." },
];

// ─── Main Component ───────────────────────────────────────────────────────
export default function MaliChat() {
  const navigate = useNavigate();
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [sendingReport, setSendingReport] = useState(false);
  const [showClearConfirm, setShowClearConfirm] = useState(false);
  const [financialCtx, setFinancialCtx] = useState<FinancialContext | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const { toasts, notify, remove } = useToasts();

  // Load financial context on mount
  useEffect(() => {
    loadFinancialContext();
  }, []);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  async function loadFinancialContext() {
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) return;

      // Fetch user's real financial data from your Supabase tables
      const [budgetRes, goalsRes, profileRes] = await Promise.all([
        supabase.from("budgets").select("*").eq("user_id", session.user.id).order("created_at", { ascending: false }).limit(1).single(),
        supabase.from("goals").select("*").eq("user_id", session.user.id).eq("status", "active"),
        supabase.from("profiles").select("*").eq("id", session.user.id).single(),
      ]);

      const budget = budgetRes.data;
      const goals = goalsRes.data ?? [];
      const profile = profileRes.data;

      const monthly_income = budget?.monthly_income ?? 0;
      const total_spent = budget?.total_spent ?? 0;
      const remaining = monthly_income - total_spent;
      const pct = monthly_income > 0 ? Math.round((total_spent / monthly_income) * 100) : 0;

      setFinancialCtx({
        user_name: profile?.full_name ?? session.user.email ?? "User",
        monthly_income,
        total_spent,
        remaining_balance: remaining,
        budget_used_pct: pct,
        active_goals: goals.map((g: any) => ({
          name: g.name,
          target: g.target_amount,
          current: g.current_amount,
          progress: Math.round((g.current_amount / g.target_amount) * 100),
        })),
        net_worth: profile?.net_worth ?? 0,
        portfolio: profile?.portfolio ?? [],
        subscription_plan: profile?.subscription_plan ?? "Starter",
        wealth_score: profile?.wealth_score ?? 0,
        top_expense_categories: budget?.expense_categories ?? [],
      });
    } catch (err) {
      console.error("Failed to load financial context:", err);
    }
  }

  async function sendMessage(text: string) {
    if (!text.trim() || loading) return;
    setInput("");

    const userMsg: Message = {
      id: Date.now().toString(),
      role: "user",
      content: text.trim(),
      timestamp: new Date(),
    };

    setMessages(prev => [...prev, userMsg]);
    setLoading(true);

    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) throw new Error("Not authenticated");

      // Build Gemini message history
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
        body: JSON.stringify({
          messages: history,
          financial_context: financialCtx ?? buildDefaultCtx(session.user.email ?? "User"),
        }),
      });

      const data = await resp.json();
      if (!data.success) throw new Error(data.error ?? "Failed to get response");

      // Auto-generate action chips based on content
      const actions = extractActions(data.message);

      const assistantMsg: Message = {
        id: (Date.now() + 1).toString(),
        role: "assistant",
        content: data.message,
        timestamp: new Date(),
        actions,
      };
      setMessages(prev => [...prev, assistantMsg]);
    } catch (err: any) {
      notify.error(err.message ?? "Failed to connect to MILIKI AI");
    } finally {
      setLoading(false);
      setTimeout(() => inputRef.current?.focus(), 100);
    }
  }

  function buildDefaultCtx(name: string): FinancialContext {
    return {
      user_name: name,
      monthly_income: 0, total_spent: 0, remaining_balance: 0,
      budget_used_pct: 0, active_goals: [], net_worth: 0,
      portfolio: [], subscription_plan: "Starter", wealth_score: 0,
      top_expense_categories: [],
    };
  }

  function extractActions(text: string): ActionChip[] {
    const chips: ActionChip[] = [];
    if (text.toLowerCase().includes("goal")) chips.push({ label: "Set a new goal", prompt: "Help me set up a new savings goal." });
    if (text.toLowerCase().includes("expense") || text.toLowerCase().includes("spent")) chips.push({ label: "Deep-dive expenses", prompt: "Break down my expenses in detail, including which ones I should cut first." });
    if (text.toLowerCase().includes("forecast") || text.toLowerCase().includes("project")) chips.push({ label: "6-month forecast", prompt: "Project my finances 6 months forward under current conditions." });
    return chips.slice(0, 3);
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
        body: JSON.stringify(financialCtx ?? buildDefaultCtx(session.user.email ?? "User")),
      });

      const data = await resp.json();
      if (!data.success) throw new Error(data.error ?? "Failed to send report");
      notify.success("Financial report sent to your email ✓");
    } catch (err: any) {
      notify.error(err.message ?? "Failed to send report");
    } finally {
      setSendingReport(false);
    }
  }

  function clearChat() {
    setMessages([]);
    setShowClearConfirm(false);
    notify.success("Conversation cleared");
  }

  function handleKeyDown(e: React.KeyboardEvent) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendMessage(input);
    }
  }

  const isEmptyChat = messages.length === 0;

  return (
    <div style={styles.root}>

      {/* ── Toast Container ── */}
      <div style={styles.toastContainer}>
        {toasts.map(t => (
          <div key={t.id} style={{ ...styles.toast, ...styles[`toast_${t.type}` as keyof typeof styles] as React.CSSProperties }}>
            <span style={{ fontSize: 14 }}>
              {t.type === "success" ? "✓" : t.type === "warning" ? "⚠" : "✕"}
            </span>
            <span style={styles.toastText}>{t.message}</span>
            <button onClick={() => remove(t.id)} style={styles.toastClose}><XIcon /></button>
          </div>
        ))}
      </div>

      {/* ── Header ── */}
      <div style={styles.header}>
        <button onClick={() => navigate(-1)} style={styles.headerBtn} aria-label="Go back">
          <BackIcon />
        </button>

        <div style={styles.headerCenter}>
          <div style={styles.statusDot} />
          <span style={styles.headerTitle}>MILIKI AI</span>
          <div style={styles.versionBadge}>v2.6</div>
        </div>

        <div style={{ display: "flex", gap: 8 }}>
          <button
            onClick={sendEmailReport}
            disabled={sendingReport}
            style={{ ...styles.headerBtn, ...(sendingReport ? styles.headerBtnLoading : {}) }}
            title="Email financial report"
            aria-label="Send email report"
          >
            {sendingReport
              ? <div style={styles.spinner} />
              : <MailIcon />}
          </button>
          <button
            onClick={() => setShowClearConfirm(true)}
            style={styles.headerBtn}
            title="Clear chat"
            aria-label="Clear chat history"
          >
            <TrashIcon />
          </button>
        </div>
      </div>

      {/* ── Clear Confirm Modal ── */}
      {showClearConfirm && (
        <div style={styles.modalOverlay} onClick={() => setShowClearConfirm(false)}>
          <div style={styles.modal} onClick={e => e.stopPropagation()}>
            <div style={styles.modalTitle}>Clear Conversation?</div>
            <div style={styles.modalBody}>This will permanently delete all messages in this session.</div>
            <div style={styles.modalActions}>
              <button onClick={() => setShowClearConfirm(false)} style={styles.modalCancel}>Cancel</button>
              <button onClick={clearChat} style={styles.modalConfirm}>Clear All</button>
            </div>
          </div>
        </div>
      )}

      {/* ── Main Scroll Area ── */}
      <div style={styles.scrollArea}>

        {isEmptyChat && (
          <div style={styles.hero}>
            {/* Hero header */}
            <div style={styles.heroHeader}>
              <div style={styles.heroIcon}>
                <BrainIcon />
              </div>
              <div style={styles.heroGlow} />
            </div>
            <h1 style={styles.heroTitle}>MILIKI AI</h1>
            <p style={styles.heroSubtitle}>Your personal financial intelligence engine — powered by live data.</p>

            {/* Feature cards */}
            <div style={styles.featureGrid}>
              {FEATURE_CARDS.map((card, i) => (
                <button
                  key={i}
                  onClick={() => sendMessage(card.prompt)}
                  style={styles.featureCard}
                  onMouseEnter={e => {
                    (e.currentTarget as HTMLElement).style.borderColor = "rgba(212,175,55,0.5)";
                    (e.currentTarget as HTMLElement).style.transform = "translateY(-2px)";
                    (e.currentTarget as HTMLElement).style.boxShadow = "0 8px 32px rgba(212,175,55,0.12)";
                  }}
                  onMouseLeave={e => {
                    (e.currentTarget as HTMLElement).style.borderColor = "rgba(212,175,55,0.15)";
                    (e.currentTarget as HTMLElement).style.transform = "translateY(0)";
                    (e.currentTarget as HTMLElement).style.boxShadow = "none";
                  }}
                >
                  <div style={styles.featureCardIcon}>{card.icon}</div>
                  <div style={styles.featureCardTitle}>{card.title}</div>
                  <div style={styles.featureCardDesc}>{card.desc}</div>
                </button>
              ))}
            </div>

            {/* Quick start */}
            <div style={styles.quickStartLabel}>QUICK START</div>
            <div style={styles.quickStartList}>
              {QUICK_STARTS.map((qs, i) => (
                <button
                  key={i}
                  onClick={() => sendMessage(qs.prompt)}
                  style={styles.quickStartItem}
                  onMouseEnter={e => {
                    (e.currentTarget as HTMLElement).style.borderColor = "rgba(212,175,55,0.35)";
                    (e.currentTarget as HTMLElement).style.background = "rgba(212,175,55,0.04)";
                  }}
                  onMouseLeave={e => {
                    (e.currentTarget as HTMLElement).style.borderColor = "rgba(212,175,55,0.1)";
                    (e.currentTarget as HTMLElement).style.background = "#111111";
                  }}
                >
                  <div style={styles.quickStartIcon}>{qs.icon}</div>
                  <span style={styles.quickStartText}>{qs.label}</span>
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="rgba(212,175,55,0.5)" strokeWidth="2">
                    <polyline points="9 18 15 12 9 6"/>
                  </svg>
                </button>
              ))}
            </div>

            <p style={styles.disclaimer}>MILIKI AI analyses your live financial data. All insights are for informational purposes only.</p>
          </div>
        )}

        {/* Chat messages */}
        {messages.map((msg) => (
          <div key={msg.id} style={{ ...styles.msgRow, justifyContent: msg.role === "user" ? "flex-end" : "flex-start" }}>

            {msg.role === "assistant" && (
              <div style={styles.avatar}>
                <BrainIcon />
              </div>
            )}

            <div style={{ maxWidth: "80%", display: "flex", flexDirection: "column", gap: 8, alignItems: msg.role === "user" ? "flex-end" : "flex-start" }}>
              <div style={msg.role === "user" ? styles.userBubble : styles.assistantBubble}>
                {msg.role === "user"
                  ? <p style={styles.userBubbleText}>{msg.content}</p>
                  : <div style={styles.assistantBubbleText}>{renderMarkdown(msg.content)}</div>}
              </div>

              {/* Action chips */}
              {msg.role === "assistant" && msg.actions && msg.actions.length > 0 && (
                <div style={styles.actionChips}>
                  {msg.actions.map((action, ai) => (
                    <button
                      key={ai}
                      onClick={() => sendMessage(action.prompt)}
                      style={styles.actionChip}
                      onMouseEnter={e => { (e.currentTarget as HTMLElement).style.background = "rgba(212,175,55,0.12)"; }}
                      onMouseLeave={e => { (e.currentTarget as HTMLElement).style.background = "rgba(212,175,55,0.06)"; }}
                    >
                      {action.label}
                    </button>
                  ))}
                </div>
              )}

              <div style={styles.msgTimestamp}>
                {msg.timestamp.toLocaleTimeString("en-KE", { hour: "2-digit", minute: "2-digit" })}
              </div>
            </div>

          </div>
        ))}

        {/* Typing indicator */}
        {loading && (
          <div style={{ ...styles.msgRow, justifyContent: "flex-start" }}>
            <div style={styles.avatar}><BrainIcon /></div>
            <div style={{ ...styles.assistantBubble, padding: "16px 20px" }}>
              <div style={styles.typingDots}>
                {[0, 1, 2].map(i => (
                  <div key={i} style={{ ...styles.typingDot, animationDelay: `${i * 0.2}s` }} />
                ))}
              </div>
            </div>
          </div>
        )}

        <div ref={bottomRef} />
      </div>

      {/* ── Input Bar ── */}
      <div style={styles.inputBar}>
        <div style={styles.inputWrapper}>
          <textarea
            ref={inputRef}
            value={input}
            onChange={e => {
              setInput(e.target.value);
              e.target.style.height = "auto";
              e.target.style.height = Math.min(e.target.scrollHeight, 120) + "px";
            }}
            onKeyDown={handleKeyDown}
            placeholder="Ask MILIKI AI anything about your money..."
            rows={1}
            disabled={loading}
            style={styles.input}
            onFocus={e => {
              (e.currentTarget.parentElement as HTMLElement).style.borderColor = "rgba(212,175,55,0.6)";
              (e.currentTarget.parentElement as HTMLElement).style.boxShadow = "0 0 0 2px rgba(212,175,55,0.12)";
            }}
            onBlur={e => {
              (e.currentTarget.parentElement as HTMLElement).style.borderColor = "rgba(212,175,55,0.2)";
              (e.currentTarget.parentElement as HTMLElement).style.boxShadow = "none";
            }}
          />
          <button
            onClick={() => sendMessage(input)}
            disabled={!input.trim() || loading}
            style={{
              ...styles.sendBtn,
              ...(input.trim() && !loading ? styles.sendBtnActive : {}),
            }}
            aria-label="Send message"
          >
            <SendIcon />
          </button>
        </div>
      </div>

      <style>{`
        @keyframes spin { to { transform: rotate(360deg); } }
        @keyframes pulse { 0%, 100% { opacity: 0.3; transform: scale(0.85); } 50% { opacity: 1; transform: scale(1); } }
        @keyframes slideIn { from { opacity: 0; transform: translateX(20px); } to { opacity: 1; transform: translateX(0); } }
        textarea::-webkit-scrollbar { width: 4px; }
        textarea::-webkit-scrollbar-track { background: transparent; }
        textarea::-webkit-scrollbar-thumb { background: rgba(212,175,55,0.3); border-radius: 2px; }
        * { -webkit-tap-highlight-color: transparent; }
      `}</style>
    </div>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────
const styles = {
  root: {
    display: "flex",
    flexDirection: "column" as const,
    height: "100dvh",
    background: "#0A0A0A",
    color: "#E8E0CC",
    fontFamily: "-apple-system, BlinkMacSystemFont, 'SF Pro Display', 'Segoe UI', sans-serif",
    position: "relative" as const,
    overflow: "hidden",
  },

  // Header
  header: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    padding: "14px 16px",
    borderBottom: "1px solid rgba(212,175,55,0.12)",
    background: "rgba(10,10,10,0.95)",
    backdropFilter: "blur(20px)",
    WebkitBackdropFilter: "blur(20px)",
    zIndex: 10,
    flexShrink: 0,
  },
  headerBtn: {
    width: 40, height: 40,
    borderRadius: 12,
    border: "1px solid rgba(212,175,55,0.15)",
    background: "rgba(212,175,55,0.04)",
    color: "#D4AF37",
    display: "flex", alignItems: "center", justifyContent: "center",
    cursor: "pointer",
    transition: "all 0.15s ease",
    outline: "none",
  },
  headerBtnLoading: { opacity: 0.6, cursor: "not-allowed" },
  headerCenter: {
    display: "flex", alignItems: "center", gap: 8,
  },
  statusDot: {
    width: 8, height: 8,
    background: "#22C55E",
    borderRadius: "50%",
    boxShadow: "0 0 8px #22C55E",
    animation: "none",
  },
  headerTitle: {
    color: "#D4AF37",
    fontWeight: 800,
    fontSize: 16,
    letterSpacing: "0.1em",
  },
  versionBadge: {
    background: "rgba(212,175,55,0.1)",
    border: "1px solid rgba(212,175,55,0.3)",
    color: "#D4AF37",
    fontSize: 10,
    fontWeight: 700,
    padding: "2px 7px",
    borderRadius: 20,
    letterSpacing: "0.04em",
  },

  // Scroll area
  scrollArea: {
    flex: 1,
    overflowY: "auto" as const,
    padding: "0 0 8px",
    scrollbarWidth: "none" as const,
    msOverflowStyle: "none" as const,
  },

  // Hero
  hero: {
    padding: "32px 20px 24px",
    display: "flex",
    flexDirection: "column" as const,
    alignItems: "center",
  },
  heroHeader: {
    position: "relative" as const,
    marginBottom: 16,
  },
  heroIcon: {
    width: 72, height: 72,
    background: "linear-gradient(135deg, #1A1400, #2A1F00)",
    border: "1px solid rgba(212,175,55,0.3)",
    borderRadius: 20,
    display: "flex", alignItems: "center", justifyContent: "center",
    color: "#D4AF37",
    position: "relative" as const,
    zIndex: 1,
  },
  heroGlow: {
    position: "absolute" as const,
    inset: -20,
    background: "radial-gradient(circle, rgba(212,175,55,0.08) 0%, transparent 70%)",
    borderRadius: "50%",
    zIndex: 0,
  },
  heroTitle: {
    fontSize: 28, fontWeight: 900, color: "#D4AF37",
    letterSpacing: "0.12em", margin: "0 0 8px",
  },
  heroSubtitle: {
    fontSize: 14, color: "#8B7D5A", textAlign: "center" as const,
    lineHeight: 1.5, margin: "0 0 28px", maxWidth: 280,
  },

  // Feature cards
  featureGrid: {
    display: "grid",
    gridTemplateColumns: "1fr 1fr",
    gap: 10,
    width: "100%",
    marginBottom: 28,
  },
  featureCard: {
    background: "#111111",
    border: "1px solid rgba(212,175,55,0.15)",
    borderRadius: 14,
    padding: "18px 14px",
    display: "flex",
    flexDirection: "column" as const,
    alignItems: "flex-start",
    gap: 6,
    cursor: "pointer",
    transition: "all 0.2s ease",
    textAlign: "left" as const,
    outline: "none",
  },
  featureCardIcon: {
    width: 36, height: 36,
    background: "rgba(212,175,55,0.08)",
    border: "1px solid rgba(212,175,55,0.2)",
    borderRadius: 10,
    display: "flex", alignItems: "center", justifyContent: "center",
    color: "#D4AF37",
    marginBottom: 4,
  },
  featureCardTitle: {
    color: "#E8E0CC", fontWeight: 700, fontSize: 13, lineHeight: 1.2,
  },
  featureCardDesc: {
    color: "#6B5D3F", fontSize: 11, lineHeight: 1.4,
  },

  // Quick start
  quickStartLabel: {
    fontSize: 10, fontWeight: 700, color: "#4A4033",
    letterSpacing: "0.2em", textTransform: "uppercase" as const,
    margin: "0 0 12px",
    display: "flex", alignItems: "center", gap: 8,
    width: "100%",
  },
  quickStartList: {
    display: "flex", flexDirection: "column" as const, gap: 8, width: "100%",
    marginBottom: 24,
  },
  quickStartItem: {
    background: "#111111",
    border: "1px solid rgba(212,175,55,0.1)",
    borderRadius: 12,
    padding: "14px 16px",
    display: "flex",
    alignItems: "center",
    gap: 12,
    cursor: "pointer",
    transition: "all 0.15s ease",
    outline: "none",
    width: "100%",
    textAlign: "left" as const,
  },
  quickStartIcon: {
    color: "#D4AF37", flexShrink: 0,
  },
  quickStartText: {
    flex: 1, color: "#C4B48A", fontSize: 14, fontWeight: 400,
  },
  disclaimer: {
    fontSize: 11, color: "#3A3028", textAlign: "center" as const,
    lineHeight: 1.5, maxWidth: 280,
  },

  // Messages
  msgRow: {
    display: "flex",
    alignItems: "flex-end",
    gap: 10,
    padding: "6px 16px",
  },
  avatar: {
    width: 32, height: 32, flexShrink: 0,
    background: "linear-gradient(135deg, #1A1400, #2A1F00)",
    border: "1px solid rgba(212,175,55,0.25)",
    borderRadius: 10,
    display: "flex", alignItems: "center", justifyContent: "center",
    color: "#D4AF37",
  },
  userBubble: {
    background: "linear-gradient(135deg, #D4AF37 0%, #A8860C 100%)",
    borderRadius: "18px 18px 4px 18px",
    padding: "12px 16px",
    maxWidth: "100%",
  },
  userBubbleText: {
    margin: 0,
    color: "#0A0A0A",
    fontSize: 14,
    fontWeight: 600,
    lineHeight: 1.55,
  },
  assistantBubble: {
    background: "#111111",
    border: "1px solid rgba(212,175,55,0.15)",
    borderRadius: "18px 18px 18px 4px",
    padding: "14px 16px",
    maxWidth: "100%",
  },
  assistantBubbleText: {
    margin: 0, fontSize: 14, lineHeight: 1.65,
  },
  actionChips: {
    display: "flex", flexWrap: "wrap" as const, gap: 6,
  },
  actionChip: {
    background: "rgba(212,175,55,0.06)",
    border: "1px solid rgba(212,175,55,0.25)",
    borderRadius: 20,
    padding: "6px 12px",
    color: "#D4AF37",
    fontSize: 12,
    fontWeight: 600,
    cursor: "pointer",
    transition: "background 0.15s ease",
    outline: "none",
  },
  msgTimestamp: {
    fontSize: 10, color: "#4A4033", paddingLeft: 4,
  },

  // Typing
  typingDots: {
    display: "flex", gap: 5, alignItems: "center",
  },
  typingDot: {
    width: 7, height: 7,
    background: "#D4AF37",
    borderRadius: "50%",
    animation: "pulse 1.2s ease-in-out infinite",
  },

  // Input
  inputBar: {
    padding: "12px 16px 20px",
    background: "rgba(10,10,10,0.95)",
    borderTop: "1px solid rgba(212,175,55,0.08)",
    backdropFilter: "blur(20px)",
    flexShrink: 0,
  },
  inputWrapper: {
    display: "flex",
    alignItems: "flex-end",
    gap: 10,
    background: "#111111",
    border: "1px solid rgba(212,175,55,0.2)",
    borderRadius: 20,
    padding: "10px 10px 10px 16px",
    transition: "border-color 0.2s ease, box-shadow 0.2s ease",
  },
  input: {
    flex: 1,
    background: "transparent",
    border: "none",
    outline: "none",
    resize: "none" as const,
    color: "#E8E0CC",
    fontSize: 14,
    lineHeight: 1.5,
    fontFamily: "inherit",
    maxHeight: 120,
    padding: 0,
  },
  sendBtn: {
    width: 38, height: 38, flexShrink: 0,
    background: "rgba(212,175,55,0.1)",
    border: "1px solid rgba(212,175,55,0.2)",
    borderRadius: 12,
    color: "rgba(212,175,55,0.4)",
    display: "flex", alignItems: "center", justifyContent: "center",
    cursor: "not-allowed",
    transition: "all 0.15s ease",
    outline: "none",
  },
  sendBtnActive: {
    background: "linear-gradient(135deg, #D4AF37, #A8860C)",
    border: "none",
    color: "#0A0A0A",
    cursor: "pointer",
    boxShadow: "0 4px 16px rgba(212,175,55,0.3)",
  },

  // Spinner
  spinner: {
    width: 16, height: 16,
    border: "2px solid rgba(212,175,55,0.2)",
    borderTopColor: "#D4AF37",
    borderRadius: "50%",
    animation: "spin 0.8s linear infinite",
  },

  // Toast
  toastContainer: {
    position: "fixed" as const,
    top: 70, right: 16,
    zIndex: 100,
    display: "flex", flexDirection: "column" as const, gap: 8,
    maxWidth: 320,
  },
  toast: {
    display: "flex", alignItems: "center", gap: 10,
    padding: "12px 14px",
    borderRadius: 12,
    backdropFilter: "blur(20px)",
    animation: "slideIn 0.25s ease",
    border: "1px solid",
    minWidth: 240,
  },
  toast_success: {
    background: "rgba(34,197,94,0.12)",
    borderColor: "rgba(34,197,94,0.3)",
    color: "#4ADE80",
  } as React.CSSProperties,
  toast_warning: {
    background: "rgba(212,175,55,0.1)",
    borderColor: "rgba(212,175,55,0.3)",
    color: "#D4AF37",
  } as React.CSSProperties,
  toast_error: {
    background: "rgba(239,68,68,0.1)",
    borderColor: "rgba(239,68,68,0.3)",
    color: "#F87171",
  } as React.CSSProperties,
  toastText: { flex: 1, fontSize: 13, fontWeight: 500 },
  toastClose: {
    background: "none", border: "none", cursor: "pointer",
    color: "inherit", opacity: 0.6, padding: 0,
    display: "flex", alignItems: "center",
  },

  // Modal
  modalOverlay: {
    position: "fixed" as const,
    inset: 0,
    background: "rgba(0,0,0,0.8)",
    backdropFilter: "blur(8px)",
    zIndex: 50,
    display: "flex", alignItems: "center", justifyContent: "center",
    padding: 24,
  },
  modal: {
    background: "#111111",
    border: "1px solid rgba(212,175,55,0.25)",
    borderRadius: 20,
    padding: "28px 24px",
    maxWidth: 320, width: "100%",
  },
  modalTitle: {
    color: "#E8E0CC", fontSize: 17, fontWeight: 700, marginBottom: 10,
  },
  modalBody: {
    color: "#8B7D5A", fontSize: 14, lineHeight: 1.5, marginBottom: 24,
  },
  modalActions: {
    display: "flex", gap: 10,
  },
  modalCancel: {
    flex: 1, padding: "12px",
    background: "rgba(212,175,55,0.06)",
    border: "1px solid rgba(212,175,55,0.2)",
    borderRadius: 12, color: "#D4AF37",
    fontSize: 14, fontWeight: 600, cursor: "pointer", outline: "none",
  },
  modalConfirm: {
    flex: 1, padding: "12px",
    background: "linear-gradient(135deg, #D4AF37, #A8860C)",
    border: "none",
    borderRadius: 12, color: "#0A0A0A",
    fontSize: 14, fontWeight: 700, cursor: "pointer", outline: "none",
  },
} satisfies Record<string, React.CSSProperties | Record<string, React.CSSProperties>>;
