import { useState } from "react";
import { Smartphone, CheckCircle, Zap, Edit2, Trash2 } from "lucide-react";
import { BottomSheet } from "./BottomSheet";
import { useAddTransaction } from "@/hooks/useMilikiData";
import { notify } from "@/lib/notify";

// ── M-Pesa SMS parser ────────────────────────────────────────────
const CATEGORY_RULES: { keywords: string[]; category: string }[] = [
  { keywords: ["supermarket", "naivas", "carrefour", "quickmart", "food", "restaurant", "hotel", "kfc", "pizza", "java", "artcaffe", "cafe", "bakery", "mama"], category: "Food" },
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
  raw: string;
}

function parseMpesaSMS(raw: string): ParsedTx | null {
  const text = raw.trim();

  // Amount pattern — KSh X,XXX or Ksh X,XXX.XX
  const amountMatch = text.match(/Ksh\s?([\d,]+(?:\.\d{1,2})?)/i);
  if (!amountMatch) return null;
  const amount = parseFloat(amountMatch[1].replace(/,/g, ""));
  if (!amount || amount <= 0) return null;

  // Date pattern — DD/MM/YY or D/M/YY
  const dateMatch = text.match(/(\d{1,2})\/(\d{1,2})\/(\d{2,4})/);
  let date = new Date().toISOString().slice(0, 10);
  if (dateMatch) {
    const [, d, m, y] = dateMatch;
    const year = y.length === 2 ? `20${y}` : y;
    date = `${year}-${m.padStart(2, "0")}-${d.padStart(2, "0")}`;
  }

  // Determine income vs expense
  const isIncome =
    /received|you have received|sent to you|paid to you|deposit/i.test(text);
  const type: "income" | "expense" = isIncome ? "income" : "expense";

  // Extract merchant/sender name for description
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
    type,
    amount,
    category,
    description: description || category,
    date,
    raw: text,
  };
}

const EXPENSE_CATS = ["Food", "Transport", "Rent", "Utilities", "Entertainment", "Health", "Education", "Shopping", "Other"];
const INCOME_CATS = ["Salary", "Business", "Freelance", "Side Hustle", "Gift", "Other"];

export function MpesaSyncModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [step, setStep] = useState<"paste" | "review">("paste");
  const [smsText, setSmsText] = useState("");
  const [parsed, setParsed] = useState<ParsedTx[]>([]);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const add = useAddTransaction();

  const handleParse = () => {
    // Split by double newline or common SMS separators
    const chunks = smsText
      .split(/\n{2,}|---+/)
      .map((s) => s.trim())
      .filter((s) => s.length > 10);

    const results: ParsedTx[] = [];
    for (const chunk of chunks) {
      const tx = parseMpesaSMS(chunk);
      if (tx) results.push(tx);
    }

    // Also try parsing the whole text as one SMS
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
    setParsed((prev) =>
      prev.map((t) => (t.id === id ? { ...t, [field]: value } : t))
    );
  };

  const removeTx = (id: string) => {
    setParsed((prev) => prev.filter((t) => t.id !== id));
  };

  const handleSaveAll = async () => {
    if (parsed.length === 0) return;
    setSaving(true);
    try {
      for (const tx of parsed) {
        await add.mutateAsync({
          type: tx.type,
          amount: tx.amount,
          category: tx.category,
          description: tx.description,
          date: tx.date,
        });
      }
      notify.success(`${parsed.length} transaction${parsed.length > 1 ? "s" : ""} saved!`);
      setSmsText("");
      setParsed([]);
      setStep("paste");
      onClose();
    } catch (e: any) {
      notify.warning(e.message ?? "Could not save transactions");
    } finally {
      setSaving(false);
    }
  };

  const handleClose = () => {
    setSmsText("");
    setParsed([]);
    setStep("paste");
    onClose();
  };

  return (
    <BottomSheet open={open} onClose={handleClose} title="M-Pesa Sync">
      {step === "paste" ? (
        <div style={{ paddingBottom: 32 }}>
          {/* Icon + heading */}
          <div style={{ display: "flex", justifyContent: "center", marginBottom: 12 }}>
            <div
              style={{
                width: 56, height: 56, borderRadius: "50%",
                background: "linear-gradient(135deg, #1A1500, #0A0A0A)",
                border: "1px solid rgba(212,175,55,0.3)",
                display: "flex", alignItems: "center", justifyContent: "center",
              }}
            >
              <Smartphone size={28} color="#D4AF37" strokeWidth={1.5} />
            </div>
          </div>
          <h3 style={{ fontFamily: "Inter", fontSize: 17, color: "#FFFFFF", fontWeight: 700, textAlign: "center" }}>
            Paste M-Pesa SMS
          </h3>
          <p style={{ fontFamily: "Inter", fontSize: 12, color: "#A0A0A0", textAlign: "center", lineHeight: 1.6, marginTop: 6, marginBottom: 20 }}>
            Copy your M-Pesa confirmation SMS and paste below. We'll read the amount, date and auto-categorize it for you.
          </p>

          {/* Features */}
          {[
            "Detects income and expense automatically",
            "Auto-categorizes by merchant name",
            "Paste multiple SMS at once",
          ].map((f) => (
            <div key={f} style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 10 }}>
              <CheckCircle size={15} color="#D4AF37" />
              <span style={{ fontFamily: "Inter", fontSize: 13, color: "#FFFFFF" }}>{f}</span>
            </div>
          ))}

          <div style={{ height: 1, background: "rgba(212,175,55,0.15)", margin: "16px 0" }} />

          <label style={{ fontFamily: "Inter", fontSize: 11, color: "#A0A0A0", letterSpacing: 1 }}>
            PASTE SMS BELOW
          </label>
          <textarea
            value={smsText}
            onChange={(e) => setSmsText(e.target.value)}
            placeholder={"e.g.\nMPESA confirmed. Ksh500.00 sent to JOHN DOE on 20/6/26 at 10:23 AM.\n\n(Paste multiple SMS separated by blank lines)"}
            style={{
              width: "100%",
              minHeight: 120,
              marginTop: 8,
              background: "#1A1A1A",
              border: "1px solid rgba(212,175,55,0.2)",
              borderRadius: 12,
              padding: 14,
              fontFamily: "Inter",
              fontSize: 12,
              color: "#FFFFFF",
              lineHeight: 1.6,
              resize: "vertical",
              boxSizing: "border-box",
            }}
          />

          <button
            onClick={handleParse}
            disabled={!smsText.trim()}
            style={{
              width: "100%", height: 48, borderRadius: 12, marginTop: 14,
              background: smsText.trim()
                ? "linear-gradient(135deg, #D4AF37, #A8860C)"
                : "#2A2A2A",
              border: "none",
              color: smsText.trim() ? "#0A0A0A" : "#555",
              fontFamily: "Inter", fontWeight: 700, fontSize: 14,
              cursor: smsText.trim() ? "pointer" : "not-allowed",
              display: "flex", alignItems: "center", justifyContent: "center", gap: 8,
            }}
          >
            <Zap size={16} />
            Parse Transactions
          </button>
        </div>
      ) : (
        <div style={{ paddingBottom: 32 }}>
          <p style={{ fontFamily: "Inter", fontSize: 12, color: "#A0A0A0", marginBottom: 16 }}>
            Found <span style={{ color: "#D4AF37", fontWeight: 700 }}>{parsed.length}</span> transaction{parsed.length !== 1 ? "s" : ""}. Review and edit before saving.
          </p>

          <div style={{ display: "flex", flexDirection: "column", gap: 10, maxHeight: 360, overflowY: "auto" }}>
            {parsed.map((tx) => {
              const isIncome = tx.type === "income";
              const color = isIncome ? "#22C55E" : "#EF4444";
              const cats = isIncome ? INCOME_CATS : EXPENSE_CATS;
              const isEditing = editingId === tx.id;

              return (
                <div
                  key={tx.id}
                  style={{
                    background: "#1A1A1A",
                    border: `1px solid ${isEditing ? "rgba(212,175,55,0.4)" : "rgba(212,175,55,0.12)"}`,
                    borderRadius: 14,
                    padding: 14,
                  }}
                >
                  <div className="flex items-center justify-between" style={{ marginBottom: 8 }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                      <span
                        style={{
                          fontFamily: "Inter", fontSize: 11, fontWeight: 700,
                          color: "#0A0A0A",
                          background: color,
                          borderRadius: 6, padding: "2px 8px",
                        }}
                      >
                        {isIncome ? "INCOME" : "EXPENSE"}
                      </span>
                      <span style={{ fontFamily: "Inter", fontSize: 14, fontWeight: 700, color }}>
                        KES {tx.amount.toLocaleString()}
                      </span>
                    </div>
                    <div style={{ display: "flex", gap: 8 }}>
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
                        style={{
                          background: "#111", border: "1px solid #333", borderRadius: 8,
                          padding: "8px 12px", fontFamily: "Inter", fontSize: 12, color: "#FFF",
                          width: "100%", boxSizing: "border-box",
                        }}
                      />
                      <select
                        value={tx.category}
                        onChange={(e) => updateTx(tx.id, "category", e.target.value)}
                        style={{
                          background: "#111", border: "1px solid #333", borderRadius: 8,
                          padding: "8px 12px", fontFamily: "Inter", fontSize: 12, color: "#FFF",
                          width: "100%",
                        }}
                      >
                        {cats.map((c) => <option key={c} value={c}>{c}</option>)}
                      </select>
                      <input
                        type="date"
                        value={tx.date}
                        onChange={(e) => updateTx(tx.id, "date", e.target.value)}
                        style={{
                          background: "#111", border: "1px solid #333", borderRadius: 8,
                          padding: "8px 12px", fontFamily: "Inter", fontSize: 12, color: "#FFF",
                          width: "100%", boxSizing: "border-box",
                        }}
                      />
                    </div>
                  ) : (
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                      <div>
                        <p style={{ fontFamily: "Inter", fontSize: 13, color: "#FFF", fontWeight: 600 }}>
                          {tx.description}
                        </p>
                        <p style={{ fontFamily: "Inter", fontSize: 11, color: "#A0A0A0", marginTop: 2 }}>
                          {tx.category} · {tx.date}
                        </p>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          <div style={{ display: "flex", gap: 8, marginTop: 16 }}>
            <button
              onClick={() => setStep("paste")}
              style={{
                flex: 1, height: 44, borderRadius: 12,
                background: "transparent", border: "1px solid rgba(212,175,55,0.3)",
                color: "#D4AF37", fontFamily: "Inter", fontWeight: 700, fontSize: 13,
                cursor: "pointer",
              }}
            >
              ← Back
            </button>
            <button
              onClick={handleSaveAll}
              disabled={saving || parsed.length === 0}
              style={{
                flex: 2, height: 44, borderRadius: 12,
                background: "linear-gradient(135deg, #D4AF37, #A8860C)",
                border: "none", color: "#0A0A0A",
                fontFamily: "Inter", fontWeight: 700, fontSize: 14,
                cursor: saving ? "not-allowed" : "pointer",
              }}
            >
              {saving ? "Saving..." : `Save ${parsed.length} Transaction${parsed.length !== 1 ? "s" : ""}`}
            </button>
          </div>
        </div>
      )}
    </BottomSheet>
  );
}