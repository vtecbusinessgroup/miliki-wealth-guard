import { useState } from "react";
import {
  Smartphone,
  CheckCircle,
  Zap,
  Edit2,
  Trash2,
  RefreshCw,
  ExternalLink,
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

type Step = "choose" | "paste" | "review";

export function MpesaSyncModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [step, setStep] = useState<Step>("choose");
  const [smsText, setSmsText] = useState("");
  const [parsed, setParsed] = useState<ParsedTx[]>([]);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const add = useAddTransaction();

  const handleAutoDetect = () => {
    // Open M-Pesa SMS via SMS intent — works on Android
    const smsUrl = `sms:?body=`;
    const intentUrl = `intent://send?address=&body=#Intent;scheme=smsto;package=com.android.mms;end`;
    // Best available: deep link to SMS app filtered to Safaricom
    try {
      window.location.href = `sms:+254722000000`;
    } catch {
      // fallback
    }
    notify.info("Copy the M-Pesa SMS from your messages app, then paste it here.");
    setStep("paste");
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
      notify.success(`${parsed.length} transaction${parsed.length > 1 ? "s" : ""} saved`);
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

  return (
    <BottomSheet open={open} onClose={handleClose} title="M-Pesa Sync">

      {/* ── STEP 1: Choose method ─────────────────────── */}
      {step === "choose" && (
        <div style={{ paddingBottom: 32 }}>
          <div style={{ display: "flex", justifyContent: "center", marginBottom: 16 }}>
            <div style={{
              width: 60, height: 60, borderRadius: "50%",
              background: "linear-gradient(135deg, #1A1500, #0A0A0A)",
              border: "1px solid rgba(212,175,55,0.3)",
              display: "flex", alignItems: "center", justifyContent: "center",
            }}>
              <Smartphone size={28} color="#D4AF37" strokeWidth={1.5} />
            </div>
          </div>

          <h3 style={{ fontFamily: "Inter", fontSize: 17, color: "#FFFFFF", fontWeight: 700, textAlign: "center" }}>
            Import M-Pesa Transactions
          </h3>
          <p style={{ fontFamily: "Inter", fontSize: 12, color: "#A0A0A0", textAlign: "center", lineHeight: 1.6, marginTop: 6, marginBottom: 24 }}>
            Choose how to import your M-Pesa transactions into MILIKI.
          </p>

          {/* Auto detect option */}
          <button
            onClick={handleAutoDetect}
            style={{
              width: "100%", borderRadius: 16, marginBottom: 12,
              background: "linear-gradient(135deg, #1A1500, #141000)",
              border: "1px solid rgba(212,175,55,0.35)",
              padding: "16px 18px", cursor: "pointer",
              display: "flex", alignItems: "center", gap: 14, textAlign: "left",
            }}
          >
            <div style={{
              width: 40, height: 40, borderRadius: "50%", flexShrink: 0,
              background: "rgba(212,175,55,0.12)",
              display: "flex", alignItems: "center", justifyContent: "center",
            }}>
              <RefreshCw size={18} color="#D4AF37" strokeWidth={1.75} />
            </div>
            <div style={{ flex: 1 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 3 }}>
                <p style={{ fontFamily: "Inter", fontSize: 14, color: "#FFFFFF", fontWeight: 700 }}>
                  Auto-Detect
                </p>
                <span style={{
                  fontFamily: "Inter", fontSize: 9, fontWeight: 700,
                  color: "#0A0A0A", background: "#D4AF37",
                  borderRadius: 4, padding: "2px 6px", letterSpacing: 0.5,
                }}>
                  RECOMMENDED
                </span>
              </div>
              <p style={{ fontFamily: "Inter", fontSize: 11, color: "#A0A0A0", lineHeight: 1.5 }}>
                Opens your SMS app directly. Copy the M-Pesa message and paste it back here.
              </p>
            </div>
            <ExternalLink size={16} color="#D4AF37" />
          </button>

          {/* Manual paste option */}
          <button
            onClick={() => setStep("paste")}
            style={{
              width: "100%", borderRadius: 16,
              background: "#1A1A1A",
              border: "1px solid #2A2A2A",
              padding: "16px 18px", cursor: "pointer",
              display: "flex", alignItems: "center", gap: 14, textAlign: "left",
            }}
          >
            <div style={{
              width: 40, height: 40, borderRadius: "50%", flexShrink: 0,
              background: "rgba(255,255,255,0.05)",
              display: "flex", alignItems: "center", justifyContent: "center",
            }}>
              <Edit2 size={18} color="#A0A0A0" strokeWidth={1.75} />
            </div>
            <div>
              <p style={{ fontFamily: "Inter", fontSize: 14, color: "#FFFFFF", fontWeight: 700, marginBottom: 3 }}>
                Manual Paste
              </p>
              <p style={{ fontFamily: "Inter", fontSize: 11, color: "#A0A0A0", lineHeight: 1.5 }}>
                Paste one or more M-Pesa SMS messages directly.
              </p>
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

      {/* ── STEP 2: Paste ─────────────────────────────── */}
      {step === "paste" && (
        <div style={{ paddingBottom: 32 }}>
          <p style={{ fontFamily: "Inter", fontSize: 13, color: "#A0A0A0", lineHeight: 1.6, marginBottom: 16 }}>
            Paste your M-Pesa confirmation SMS below. Separate multiple messages with a blank line.
          </p>
          <label style={{ fontFamily: "Inter", fontSize: 11, color: "#A0A0A0", letterSpacing: 1 }}>
            PASTE SMS BELOW
          </label>
          <textarea
            value={smsText}
            onChange={(e) => setSmsText(e.target.value)}
            placeholder={"e.g.\nMPESA confirmed. Ksh500.00 sent to JOHN DOE on 20/6/26 at 10:23 AM.\n\n(Paste multiple SMS separated by blank lines)"}
            style={{
              width: "100%", minHeight: 130, marginTop: 8,
              background: "#1A1A1A", border: "1px solid rgba(212,175,55,0.2)",
              borderRadius: 12, padding: 14, fontFamily: "Inter", fontSize: 12,
              color: "#FFFFFF", lineHeight: 1.6, resize: "vertical", boxSizing: "border-box",
            }}
          />
          <div style={{ display: "flex", gap: 8, marginTop: 14 }}>
            <button onClick={() => setStep("choose")} style={{
              flex: 1, height: 46, borderRadius: 12,
              background: "transparent", border: "1px solid rgba(212,175,55,0.25)",
              color: "#D4AF37", fontFamily: "Inter", fontWeight: 700, fontSize: 13, cursor: "pointer",
            }}>
              Back
            </button>
            <button onClick={handleParse} disabled={!smsText.trim()} style={{
              flex: 2, height: 46, borderRadius: 12,
              background: smsText.trim() ? "linear-gradient(135deg, #D4AF37, #A8860C)" : "#2A2A2A",
              border: "none",
              color: smsText.trim() ? "#0A0A0A" : "#555",
              fontFamily: "Inter", fontWeight: 700, fontSize: 14,
              cursor: smsText.trim() ? "pointer" : "not-allowed",
              display: "flex", alignItems: "center", justifyContent: "center", gap: 8,
            }}>
              <Zap size={16} />
              Parse Transactions
            </button>
          </div>
        </div>
      )}

      {/* ── STEP 3: Review ────────────────────────────── */}
      {step === "review" && (
        <div style={{ paddingBottom: 32 }}>
          <p style={{ fontFamily: "Inter", fontSize: 12, color: "#A0A0A0", marginBottom: 16 }}>
            Found{" "}
            <span style={{ color: "#D4AF37", fontWeight: 700 }}>{parsed.length}</span>{" "}
            transaction{parsed.length !== 1 ? "s" : ""}. Review before saving.
          </p>

          <div style={{ display: "flex", flexDirection: "column", gap: 10, maxHeight: 340, overflowY: "auto" }}>
            {parsed.map((tx) => {
              const isIncome = tx.type === "income";
              const color = isIncome ? "#22C55E" : "#EF4444";
              const cats = isIncome ? INCOME_CATS : EXPENSE_CATS;
              const isEditing = editingId === tx.id;
              return (
                <div key={tx.id} style={{
                  background: "#1A1A1A",
                  border: `1px solid ${isEditing ? "rgba(212,175,55,0.4)" : "rgba(212,175,55,0.1)"}`,
                  borderRadius: 14, padding: 14,
                }}>
                  <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 8 }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                      <span style={{
                        fontFamily: "Inter", fontSize: 10, fontWeight: 700,
                        color: "#0A0A0A", background: color,
                        borderRadius: 5, padding: "2px 7px",
                      }}>
                        {isIncome ? "INCOME" : "EXPENSE"}
                      </span>
                      <span style={{ fontFamily: "Inter", fontSize: 15, fontWeight: 700, color }}>
                        KES {tx.amount.toLocaleString()}
                      </span>
                    </div>
                    <div style={{ display: "flex", gap: 10 }}>
                      <button onClick={() => setEditingId(isEditing ? null : tx.id)}>
                        <Edit2 size={14} color="#D4AF37" />
                      </button>
                      <button onClick={() => removeTx(tx.id)}>
                        <Trash2 size={14} color="#EF4444" />
                      </button>
                    </div>
                  </div>

                  {isEditing ? (
                    <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                      <input
                        value={tx.description}
                        onChange={(e) => updateTx(tx.id, "description", e.target.value)}
                        placeholder="Description"
                        style={{ background: "#111", border: "1px solid #333", borderRadius: 8, padding: "8px 12px", fontFamily: "Inter", fontSize: 12, color: "#FFF", width: "100%", boxSizing: "border-box" }}
                      />
                      <select
                        value={tx.category}
                        onChange={(e) => updateTx(tx.id, "category", e.target.value)}
                        style={{ background: "#111", border: "1px solid #333", borderRadius: 8, padding: "8px 12px", fontFamily: "Inter", fontSize: 12, color: "#FFF", width: "100%" }}
                      >
                        {cats.map((c) => <option key={c} value={c}>{c}</option>)}
                      </select>
                      <input
                        type="date"
                        value={tx.date}
                        onChange={(e) => updateTx(tx.id, "date", e.target.value)}
                        style={{ background: "#111", border: "1px solid #333", borderRadius: 8, padding: "8px 12px", fontFamily: "Inter", fontSize: 12, color: "#FFF", width: "100%", boxSizing: "border-box" }}
                      />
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
            <button onClick={() => setStep("paste")} style={{
              flex: 1, height: 46, borderRadius: 12,
              background: "transparent", border: "1px solid rgba(212,175,55,0.25)",
              color: "#D4AF37", fontFamily: "Inter", fontWeight: 700, fontSize: 13, cursor: "pointer",
            }}>
              Back
            </button>
            <button onClick={handleSaveAll} disabled={saving || parsed.length === 0} style={{
              flex: 2, height: 46, borderRadius: 12,
              background: "linear-gradient(135deg, #D4AF37, #A8860C)",
              border: "none", color: "#0A0A0A",
              fontFamily: "Inter", fontWeight: 700, fontSize: 14,
              cursor: saving ? "not-allowed" : "pointer",
            }}>
              {saving ? "Saving..." : `Save ${parsed.length} Transaction${parsed.length !== 1 ? "s" : ""}`}
            </button>
          </div>
        </div>
      )}
    </BottomSheet>
  );
}