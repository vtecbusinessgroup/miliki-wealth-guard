import { useState } from "react";
import {
  Smartphone,
  CheckCircle,
  Zap,
  Edit2,
  Trash2,
  RefreshCw,
  Copy,
  ClipboardPaste,
  ArrowRight,
  MessageSquare,
} from "lucide-react";
import { BottomSheet } from "./BottomSheet";
import { useAddTransaction } from "@/hooks/useMilikiData";
import { notify } from "@/lib/notify";

const CATEGORY_RULES: { keywords: string[]; category: string }[] = [
  { keywords: ["supermarket", "naivas", "carrefour", "quickmart", "food", "restaurant", "hotel", "kfc", "pizza", "java", "artcaffe", "cafe", "bakery", "mama", "groceries"], category: "Food" },
  { keywords: ["matatu", "uber", "bolt", "faras", "fuel", "petrol", "shell", "total", "kenol", "parking", "bus", "taxi", "tuk"], category: "Transport" },
  { keywords: ["rent", "landlord", "caretaker", "bedsitter", "apartment", "house"], category: "Rent" },
  { keywords: ["kplc", "water", "safaricom", "airtel", "telkom", "wifi", "internet", "electricity", "token"], category: "Utilities" },
  { keywords: ["netflix", "showmax", "dstv", "bar", "club", "cinema", "movie", "game", "sport"], category: "Entertainment" },
  { keywords: ["hospital", "pharmacy", "clinic", "doctor", "chemist", "medical", "health"], category: "Health" },
  { keywords: ["school", "fees", "university", "college", "tuition", "book"], category: "Education" },
  { keywords: ["salary", "payroll", "employer"], category: "Salary" },
  { keywords: ["business", "customer", "client", "payment received"], category: "Business" },
];

function detectCategory(text: string): string {
  const lower = text.toLowerCase();
  for (const rule of CATEGORY_RULES) {
    if (rule.keywords.some((k) => lower.includes(k))) return rule.category;
  }
  return "Other";
}

interface ParsedTx {
  id: string;
  type: "income" | "expense";
  amount: number;
  category: string;
  description: string;
  date: string;
}

function parseMpesaSMS(raw: string): ParsedTx | null {
  const text = raw.trim();
  const amountMatch = text.match(/Ksh\s?([\d,]+(?:\.\d{1,2})?)/i);
  if (!amountMatch) return null;
  const amount = parseFloat(amountMatch[1].replace(/,/g, ""));
  if (!amount || amount <= 0) return null;

  const dateMatch = text.match(/(\d{1,2})\/(\d{1,2})\/(\d{2,4})/);
  let date = new Date().toISOString().slice(0, 10);
  if (dateMatch) {
    const [, d, m, y] = dateMatch;
    const year = y.length === 2 ? `20${y}` : y;
    date = `${year}-${m.padStart(2, "0")}-${d.padStart(2, "0")}`;
  }

  const isIncome = /received|you have received|sent to you|paid to you|deposit/i.test(text);
  const type: "income" | "expense" = isIncome ? "income" : "expense";

  let description = "";
  const sentMatch = text.match(/sent to ([A-Za-z\s]+?)(?:\s+for|\s+on|\s+\d|\.)/i);
  const receivedMatch = text.match(/received from ([A-Za-z\s]+?)(?:\s+on|\s+\d|\.)/i);
  const paidMatch = text.match(/paid to ([A-Za-z\s]+?)(?:\s+on|\s+\d|\.)/i);
  if (sentMatch) description = sentMatch[1].trim();
  else if (receivedMatch) description = receivedMatch[1].trim();
  else if (paidMatch) description = paidMatch[1].trim();

  const category = detectCategory(text + " " + description);

  return {
    id: Math.random().toString(36).slice(2),
    type, amount, category,
    description: description || category,
    date,
  };
}

const EXPENSE_CATS = ["Food", "Transport", "Rent", "Utilities", "Entertainment", "Health", "Education", "Shopping", "Other"];
const INCOME_CATS = ["Salary", "Business", "Freelance", "Side Hustle", "Gift", "Other"];

type Step = "choose" | "guide" | "paste" | "review";

// ── Step indicator ────────────────────────────────────────────
function StepDots({ current, total }: { current: number; total: number }) {
  return (
    <div style={{ display: "flex", justifyContent: "center", gap: 6, marginBottom: 20 }}>
      {Array.from({ length: total }, (_, i) => (
        <div key={i} style={{
          width: i === current ? 20 : 6,
          height: 6, borderRadius: 999,
          background: i === current ? "#D4AF37" : "rgba(212,175,55,0.25)",
          transition: "width 0.3s ease, background 0.3s ease",
        }} />
      ))}
    </div>
  );
}

export function MpesaSyncModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [step, setStep] = useState<Step>("choose");
  const [smsText, setSmsText] = useState("");
  const [parsed, setParsed] = useState<ParsedTx[]>([]);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [clipboardLoading, setClipboardLoading] = useState(false);
  const add = useAddTransaction();

  // ── Fixed Auto-Detect: opens MPESA sender thread, not a phone number ──
  const handleAutoDetect = () => {
    // Android deep link to open SMS thread with sender name "MPESA"
    // This opens the message thread for the MPESA shortcode, not a phone number
    try {
      window.open("sms:MPESA", "_blank");
    } catch {
      // fallback: let guide walk user through it
    }
    // Always go to the guided flow — the SMS open is supplementary
    setStep("guide");
  };

  // ── Clipboard paste (Web Clipboard API) ──────────────────────
  const handleClipboardPaste = async () => {
    setClipboardLoading(true);
    try {
      if (!navigator.clipboard?.readText) {
        notify.info("Tap inside the text box below and long-press to paste.");
        setStep("paste");
        return;
      }
      const text = await navigator.clipboard.readText();
      if (!text.trim()) {
        notify.warning("Clipboard is empty. Copy your M-Pesa SMS first.");
        setStep("paste");
        return;
      }
      setSmsText(text);
      // Auto-parse immediately if it looks like M-Pesa
      if (/ksh/i.test(text)) {
        const chunks = text.split(/\n{2,}|---+/).map((s) => s.trim()).filter((s) => s.length > 10);
        const results: ParsedTx[] = [];
        for (const chunk of chunks) {
          const tx = parseMpesaSMS(chunk);
          if (tx) results.push(tx);
        }
        if (results.length === 0) {
          const tx = parseMpesaSMS(text);
          if (tx) results.push(tx);
        }
        if (results.length > 0) {
          setParsed(results);
          setStep("review");
          notify.success(`${results.length} M-Pesa transaction${results.length > 1 ? "s" : ""} detected from clipboard`);
          return;
        }
      }
      setStep("paste");
    } catch (err) {
      // Clipboard permission denied — go to manual paste
      notify.info("Paste your M-Pesa SMS in the box below.");
      setStep("paste");
    } finally {
      setClipboardLoading(false);
    }
  };

  const handleParse = () => {
    const chunks = smsText.split(/\n{2,}|---+/).map((s) => s.trim()).filter((s) => s.length > 10);
    const results: ParsedTx[] = [];
    for (const chunk of chunks) {
      const tx = parseMpesaSMS(chunk);
      if (tx) results.push(tx);
    }
    if (results.length === 0) {
      const tx = parseMpesaSMS(smsText);
      if (tx) results.push(tx);
    }
    if (results.length === 0) {
      notify.warning("No M-Pesa transactions detected. Check the SMS format.");
      return;
    }
    setParsed(results);
    setStep("review");
  };

  const updateTx = (id: string, field: keyof ParsedTx, value: string) => {
    setParsed((prev) => prev.map((t) => (t.id === id ? { ...t, [field]: value } : t)));
  };

  const removeTx = (id: string) => setParsed((prev) => prev.filter((t) => t.id !== id));

  const handleSaveAll = async () => {
    if (parsed.length === 0) return;
    setSaving(true);
    try {
      for (const tx of parsed) {
        await add.mutateAsync({ type: tx.type, amount: tx.amount, category: tx.category, description: tx.description, date: tx.date });
      }
      notify.success(`${parsed.length} transaction${parsed.length > 1 ? "s" : ""} saved to MILIKI`);
      setSmsText(""); setParsed([]); setStep("choose"); onClose();
    } catch (e: any) {
      notify.warning(e.message ?? "Could not save");
    } finally {
      setSaving(false);
    }
  };

  const handleClose = () => {
    setSmsText(""); setParsed([]); setStep("choose"); onClose();
  };

  const stepIndex = { choose: 0, guide: 1, paste: 2, review: 3 }[step];

  return (
    <BottomSheet open={open} onClose={handleClose} title="M-Pesa Sync">

      <StepDots current={stepIndex} total={4} />

      {/* ══════════════════════════════════════════
          STEP 1 — Choose method
      ══════════════════════════════════════════ */}
      {step === "choose" && (
        <div style={{ paddingBottom: 32 }}>
          <div style={{ display: "flex", justifyContent: "center", marginBottom: 16 }}>
            <div style={{ width: 60, height: 60, borderRadius: "50%", background: "linear-gradient(135deg, #1A1500, #0A0A0A)", border: "1px solid rgba(212,175,55,0.3)", display: "flex", alignItems: "center", justifyContent: "center" }}>
              <Smartphone size={28} color="#D4AF37" strokeWidth={1.5} />
            </div>
          </div>
          <h3 style={{ fontFamily: "Inter", fontSize: 17, color: "#FFFFFF", fontWeight: 700, textAlign: "center" }}>Import M-Pesa Transactions</h3>
          <p style={{ fontFamily: "Inter", fontSize: 12, color: "#A0A0A0", textAlign: "center", lineHeight: 1.6, marginTop: 6, marginBottom: 24 }}>
            Choose how to import your M-Pesa messages into MILIKI.
          </p>

          {/* Option 1: Auto-Detect (opens MPESA thread) */}
          <button
            onClick={handleAutoDetect}
            style={{ width: "100%", borderRadius: 16, marginBottom: 12, background: "linear-gradient(135deg, #1A1500, #141000)", border: "1px solid rgba(212,175,55,0.35)", padding: "16px 18px", cursor: "pointer", display: "flex", alignItems: "center", gap: 14, textAlign: "left" }}
          >
            <div style={{ width: 40, height: 40, borderRadius: "50%", flexShrink: 0, background: "rgba(212,175,55,0.12)", display: "flex", alignItems: "center", justifyContent: "center" }}>
              <MessageSquare size={18} color="#D4AF37" strokeWidth={1.75} />
            </div>
            <div style={{ flex: 1 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 3 }}>
                <p style={{ fontFamily: "Inter", fontSize: 14, color: "#FFFFFF", fontWeight: 700 }}>Open M-Pesa Messages</p>
                <span style={{ fontFamily: "Inter", fontSize: 9, fontWeight: 700, color: "#0A0A0A", background: "#D4AF37", borderRadius: 4, padding: "2px 6px", letterSpacing: 0.5 }}>EASIEST</span>
              </div>
              <p style={{ fontFamily: "Inter", fontSize: 11, color: "#A0A0A0", lineHeight: 1.5 }}>
                Opens your MPESA message thread. Copy the SMS, come back and paste.
              </p>
            </div>
            <ArrowRight size={16} color="#D4AF37" />
          </button>

          {/* Option 2: Clipboard paste */}
          <button
            onClick={handleClipboardPaste}
            disabled={clipboardLoading}
            style={{ width: "100%", borderRadius: 16, marginBottom: 12, background: "#1A1A1A", border: "1px solid rgba(212,175,55,0.2)", padding: "16px 18px", cursor: "pointer", display: "flex", alignItems: "center", gap: 14, textAlign: "left" }}
          >
            <div style={{ width: 40, height: 40, borderRadius: "50%", flexShrink: 0, background: "rgba(212,175,55,0.08)", display: "flex", alignItems: "center", justifyContent: "center" }}>
              <ClipboardPaste size={18} color="#D4AF37" strokeWidth={1.75} />
            </div>
            <div style={{ flex: 1 }}>
              <p style={{ fontFamily: "Inter", fontSize: 14, color: "#FFFFFF", fontWeight: 700, marginBottom: 3 }}>
                {clipboardLoading ? "Reading clipboard..." : "Paste from Clipboard"}
              </p>
              <p style={{ fontFamily: "Inter", fontSize: 11, color: "#A0A0A0", lineHeight: 1.5 }}>
                Already copied an M-Pesa SMS? Tap to paste and auto-import instantly.
              </p>
            </div>
            <ArrowRight size={16} color="#D4AF37" />
          </button>

          {/* Option 3: Manual paste */}
          <button
            onClick={() => setStep("paste")}
            style={{ width: "100%", borderRadius: 16, background: "#111111", border: "1px solid #2A2A2A", padding: "16px 18px", cursor: "pointer", display: "flex", alignItems: "center", gap: 14, textAlign: "left" }}
          >
            <div style={{ width: 40, height: 40, borderRadius: "50%", flexShrink: 0, background: "rgba(255,255,255,0.04)", display: "flex", alignItems: "center", justifyContent: "center" }}>
              <Edit2 size={18} color="#A0A0A0" strokeWidth={1.75} />
            </div>
            <div>
              <p style={{ fontFamily: "Inter", fontSize: 14, color: "#FFFFFF", fontWeight: 700, marginBottom: 3 }}>Type / Paste Manually</p>
              <p style={{ fontFamily: "Inter", fontSize: 11, color: "#A0A0A0", lineHeight: 1.5 }}>Paste one or more M-Pesa SMS messages directly.</p>
            </div>
          </button>

          <div style={{ height: 1, background: "rgba(212,175,55,0.1)", margin: "20px 0" }} />
          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            {["Auto-categorizes by merchant name", "Detects income and expenses", "Supports bulk import"].map((f) => (
              <div key={f} style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <CheckCircle size={14} color="#D4AF37" />
                <span style={{ fontFamily: "Inter", fontSize: 12, color: "#A0A0A0" }}>{f}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ══════════════════════════════════════════
          STEP 2 — Guide: How to copy from MPESA thread
      ══════════════════════════════════════════ */}
      {step === "guide" && (
        <div style={{ paddingBottom: 32 }}>
          <div style={{ display: "flex", justifyContent: "center", marginBottom: 16 }}>
            <div style={{ width: 56, height: 56, borderRadius: "50%", background: "rgba(212,175,55,0.1)", border: "1px solid rgba(212,175,55,0.3)", display: "flex", alignItems: "center", justifyContent: "center" }}>
              <MessageSquare size={26} color="#D4AF37" strokeWidth={1.5} />
            </div>
          </div>

          <h3 style={{ fontFamily: "Inter", fontSize: 16, color: "#FFFFFF", fontWeight: 700, textAlign: "center", marginBottom: 6 }}>
            Copy Your M-Pesa SMS
          </h3>
          <p style={{ fontFamily: "Inter", fontSize: 12, color: "#A0A0A0", textAlign: "center", lineHeight: 1.6, marginBottom: 20 }}>
            Follow these steps to copy your M-Pesa message:
          </p>

          {/* Step-by-step guide */}
          {[
            {
              num: "1",
              title: "Open your Messages app",
              body: 'Search for "MPESA" in your SMS inbox to find the M-Pesa thread.',
              color: "#D4AF37",
            },
            {
              num: "2",
              title: "Find the transaction SMS",
              body: "Long-press on any M-Pesa confirmation message you want to import.",
              color: "#22C55E",
            },
            {
              num: "3",
              title: "Copy the message",
              body: 'Tap "Copy" in the menu that appears. You can select multiple messages.',
              color: "#3B82F6",
            },
            {
              num: "4",
              title: "Come back and paste",
              body: 'Return to MILIKI and tap "Paste from Clipboard" or use the box below.',
              color: "#A884FF",
            },
          ].map((s) => (
            <div key={s.num} style={{ display: "flex", gap: 14, marginBottom: 16, alignItems: "flex-start" }}>
              <div style={{ width: 28, height: 28, borderRadius: "50%", background: `${s.color}18`, border: `1px solid ${s.color}44`, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0, marginTop: 1 }}>
                <span style={{ fontFamily: "Inter", fontSize: 11, fontWeight: 800, color: s.color }}>{s.num}</span>
              </div>
              <div>
                <p style={{ fontFamily: "Inter", fontSize: 13, color: "#FFFFFF", fontWeight: 700 }}>{s.title}</p>
                <p style={{ fontFamily: "Inter", fontSize: 11, color: "#A0A0A0", lineHeight: 1.5, marginTop: 2 }}>{s.body}</p>
              </div>
            </div>
          ))}

          {/* Example SMS preview */}
          <div style={{ background: "#0A0A0A", border: "1px solid rgba(212,175,55,0.15)", borderRadius: 12, padding: 14, marginBottom: 20 }}>
            <p style={{ fontFamily: "Inter", fontSize: 9, color: "rgba(212,175,55,0.6)", letterSpacing: 1.5, marginBottom: 8 }}>EXAMPLE M-PESA SMS</p>
            <p style={{ fontFamily: "Inter", fontSize: 11, color: "#A0A0A0", lineHeight: 1.7 }}>
              <span style={{ color: "#22C55E" }}>ABC123DE</span> Confirmed. Ksh<span style={{ color: "#D4AF37" }}>500.00</span> sent to JOHN DOE on <span style={{ color: "#D4AF37" }}>20/6/26</span> at 10:23 AM. New M-PESA balance is Ksh2,500.00.
            </p>
          </div>

          <div style={{ display: "flex", gap: 8 }}>
            <button onClick={() => setStep("choose")} style={{ flex: 1, height: 46, borderRadius: 12, background: "transparent", border: "1px solid rgba(212,175,55,0.25)", color: "#D4AF37", fontFamily: "Inter", fontWeight: 700, fontSize: 13, cursor: "pointer" }}>
              Back
            </button>
            <button
              onClick={handleClipboardPaste}
              disabled={clipboardLoading}
              style={{ flex: 2, height: 46, borderRadius: 12, background: "linear-gradient(135deg, #D4AF37, #A8860C)", border: "none", color: "#0A0A0A", fontFamily: "Inter", fontWeight: 700, fontSize: 13, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", gap: 8 }}
            >
              <ClipboardPaste size={16} />
              {clipboardLoading ? "Reading..." : "Paste from Clipboard"}
            </button>
          </div>
          <button onClick={() => setStep("paste")} style={{ width: "100%", marginTop: 10, height: 40, borderRadius: 12, background: "transparent", border: "none", color: "#A0A0A0", fontFamily: "Inter", fontSize: 12, cursor: "pointer" }}>
            Type manually instead →
          </button>
        </div>
      )}

      {/* ══════════════════════════════════════════
          STEP 3 — Paste SMS
      ══════════════════════════════════════════ */}
      {step === "paste" && (
        <div style={{ paddingBottom: 32 }}>
          <p style={{ fontFamily: "Inter", fontSize: 13, color: "#A0A0A0", lineHeight: 1.6, marginBottom: 12 }}>
            Paste your M-Pesa confirmation SMS below. Separate multiple messages with a blank line.
          </p>

          {/* Quick clipboard button inside paste step */}
          <button
            onClick={handleClipboardPaste}
            disabled={clipboardLoading}
            style={{ width: "100%", height: 40, borderRadius: 10, background: "rgba(212,175,55,0.08)", border: "1px solid rgba(212,175,55,0.2)", color: "#D4AF37", fontFamily: "Inter", fontSize: 12, fontWeight: 600, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", gap: 8, marginBottom: 12 }}
          >
            <ClipboardPaste size={14} />
            {clipboardLoading ? "Reading clipboard..." : "Tap to paste from clipboard"}
          </button>

          <label style={{ fontFamily: "Inter", fontSize: 10, color: "#A0A0A0", letterSpacing: 1.5 }}>OR TYPE / PASTE BELOW</label>
          <textarea
            value={smsText}
            onChange={(e) => setSmsText(e.target.value)}
            placeholder={"e.g.\nMPESA confirmed. Ksh500.00 sent to JOHN DOE on 20/6/26 at 10:23 AM.\n\n(Paste multiple SMS separated by blank lines)"}
            style={{ width: "100%", minHeight: 130, marginTop: 8, background: "#1A1A1A", border: "1px solid rgba(212,175,55,0.2)", borderRadius: 12, padding: 14, fontFamily: "Inter", fontSize: 12, color: "#FFFFFF", lineHeight: 1.6, resize: "vertical", boxSizing: "border-box" }}
          />
          <div style={{ display: "flex", gap: 8, marginTop: 14 }}>
            <button onClick={() => setStep("guide")} style={{ flex: 1, height: 46, borderRadius: 12, background: "transparent", border: "1px solid rgba(212,175,55,0.25)", color: "#D4AF37", fontFamily: "Inter", fontWeight: 700, fontSize: 13, cursor: "pointer" }}>
              Back
            </button>
            <button onClick={handleParse} disabled={!smsText.trim()} style={{ flex: 2, height: 46, borderRadius: 12, background: smsText.trim() ? "linear-gradient(135deg, #D4AF37, #A8860C)" : "#2A2A2A", border: "none", color: smsText.trim() ? "#0A0A0A" : "#555", fontFamily: "Inter", fontWeight: 700, fontSize: 14, cursor: smsText.trim() ? "pointer" : "not-allowed", display: "flex", alignItems: "center", justifyContent: "center", gap: 8 }}>
              <Zap size={16} />
              Parse Transactions
            </button>
          </div>
        </div>
      )}

      {/* ══════════════════════════════════════════
          STEP 4 — Review & Save
      ══════════════════════════════════════════ */}
      {step === "review" && (
        <div style={{ paddingBottom: 32 }}>
          <p style={{ fontFamily: "Inter", fontSize: 12, color: "#A0A0A0", marginBottom: 16 }}>
            Found <span style={{ color: "#D4AF37", fontWeight: 700 }}>{parsed.length}</span> transaction{parsed.length !== 1 ? "s" : ""}. Review before saving.
          </p>

          <div style={{ display: "flex", flexDirection: "column", gap: 10, maxHeight: 340, overflowY: "auto" }}>
            {parsed.map((tx) => {
              const isIncome = tx.type === "income";
              const color = isIncome ? "#22C55E" : "#EF4444";
              const cats = isIncome ? INCOME_CATS : EXPENSE_CATS;
              const isEditing = editingId === tx.id;
              return (
                <div key={tx.id} style={{ background: "#1A1A1A", border: `1px solid ${isEditing ? "rgba(212,175,55,0.4)" : "rgba(212,175,55,0.1)"}`, borderRadius: 14, padding: 14 }}>
                  <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 8 }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                      <span style={{ fontFamily: "Inter", fontSize: 10, fontWeight: 700, color: "#0A0A0A", background: color, borderRadius: 5, padding: "2px 7px" }}>
                        {isIncome ? "INCOME" : "EXPENSE"}
                      </span>
                      <span style={{ fontFamily: "Inter", fontSize: 15, fontWeight: 700, color }}>
                        KES {tx.amount.toLocaleString()}
                      </span>
                    </div>
                    <div style={{ display: "flex", gap: 10 }}>
                      <button onClick={() => setEditingId(isEditing ? null : tx.id)} style={{ background: "none", border: "none", cursor: "pointer", padding: 4 }}>
                        <Edit2 size={14} color="#D4AF37" />
                      </button>
                      <button onClick={() => removeTx(tx.id)} style={{ background: "none", border: "none", cursor: "pointer", padding: 4 }}>
                        <Trash2 size={14} color="#EF4444" />
                      </button>
                    </div>
                  </div>

                  {isEditing ? (
                    <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                      <input value={tx.description} onChange={(e) => updateTx(tx.id, "description", e.target.value)} placeholder="Description" style={{ background: "#111", border: "1px solid #333", borderRadius: 8, padding: "8px 12px", fontFamily: "Inter", fontSize: 12, color: "#FFF", width: "100%", boxSizing: "border-box" }} />
                      <select value={tx.category} onChange={(e) => updateTx(tx.id, "category", e.target.value)} style={{ background: "#111", border: "1px solid #333", borderRadius: 8, padding: "8px 12px", fontFamily: "Inter", fontSize: 12, color: "#FFF", width: "100%" }}>
                        {cats.map((c) => <option key={c} value={c}>{c}</option>)}
                      </select>
                      <input type="date" value={tx.date} onChange={(e) => updateTx(tx.id, "date", e.target.value)} style={{ background: "#111", border: "1px solid #333", borderRadius: 8, padding: "8px 12px", fontFamily: "Inter", fontSize: 12, color: "#FFF", width: "100%", boxSizing: "border-box" }} />
                    </div>
                  ) : (
                    <div>
                      <p style={{ fontFamily: "Inter", fontSize: 13, color: "#FFF", fontWeight: 600 }}>{tx.description}</p>
                      <p style={{ fontFamily: "Inter", fontSize: 11, color: "#A0A0A0", marginTop: 2 }}>{tx.category} · {tx.date}</p>
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          <div style={{ display: "flex", gap: 8, marginTop: 16 }}>
            <button onClick={() => setStep("paste")} style={{ flex: 1, height: 46, borderRadius: 12, background: "transparent", border: "1px solid rgba(212,175,55,0.25)", color: "#D4AF37", fontFamily: "Inter", fontWeight: 700, fontSize: 13, cursor: "pointer" }}>
              Back
            </button>
            <button onClick={handleSaveAll} disabled={saving || parsed.length === 0} style={{ flex: 2, height: 46, borderRadius: 12, background: "linear-gradient(135deg, #D4AF37, #A8860C)", border: "none", color: "#0A0A0A", fontFamily: "Inter", fontWeight: 700, fontSize: 14, cursor: saving ? "not-allowed" : "pointer" }}>
              {saving ? "Saving..." : `Save ${parsed.length} Transaction${parsed.length !== 1 ? "s" : ""}`}
            </button>
          </div>
        </div>
      )}
    </BottomSheet>
  );
}
