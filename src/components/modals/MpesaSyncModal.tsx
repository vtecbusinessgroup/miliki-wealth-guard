/**
 * MpesaSyncModal.tsx  — Hybrid 2-section layout
 *
 * Section A │ Auto-Sync Status
 *   • Reads profile.mpesa_sync_enabled
 *   • If ON  → pulsing green badge "Auto-Sync Active"
 *   • If OFF → "Enable Auto-Sync in Settings" button (closes modal, opens Connected Accounts)
 *   • NO SMSInboxReader calls — status display only, zero UNIMPLEMENTED risk
 *
 * Section B │ Manual Paste & Parse
 *   • Textarea for single / bulk M-Pesa SMS
 *   • "Parse Transactions" → parseMpesaBlob()
 *   • Inline review list → "Save" via useAddTransaction
 */
import { useState, useEffect, useCallback } from "react";
import {
  Radio, ClipboardPaste, Check, Trash2, Settings, ChevronRight,
  Smartphone, ArrowRight, Lock, Crown,
} from "lucide-react";
import { BottomSheet } from "./BottomSheet";
import { useAddTransaction } from "@/hooks/useMilikiData";
import { notify } from "@/lib/notify";
import { useTheme } from "@/hooks/useTheme";
import { type ParsedTx, parseMpesaBlob } from "@/utils/mpesaParser";
import { useSubscription } from "@/hooks/useSubscription";
import { useNavigate } from "@tanstack/react-router";

// Re-export parser helpers so callers that previously imported from here still work
export type { ParsedTx } from "@/utils/mpesaParser";
export { parseMpesaSMS, guessCategoryFromDescription } from "@/utils/mpesaParser";

// ── Keyframes ─────────────────────────────────────────────────────────────────
const MODAL_CSS = `
  @keyframes msm-fade-up {
    from { opacity:0; transform:translateY(8px); }
    to   { opacity:1; transform:translateY(0); }
  }
  @keyframes msm-pulse-ring {
    0%,100% { transform:scale(1);    opacity:0.6; }
    50%      { transform:scale(1.35); opacity:0.15; }
  }
  @keyframes msm-pulse-dot {
    0%,100% { opacity:1; }
    50%      { opacity:0.4; }
  }
  .msm-row { transition: all 0.15s ease; }
  .msm-row:active { transform:scale(0.985); }
`;

// ── Props ─────────────────────────────────────────────────────────────────────
export interface MpesaSyncModalProps {
  open: boolean;
  onClose: () => void;
  /** true  → Auto-Sync is enabled in the user's profile */
  autoSyncEnabled?: boolean;
  /** Called when user taps "Enable Auto-Sync in Settings" — parent should navigate */
  onOpenConnectedAccounts?: () => void;
}

// ── Main component ────────────────────────────────────────────────────────────
export function MpesaSyncModal({
  open,
  onClose,
  autoSyncEnabled = false,
  onOpenConnectedAccounts,
}: MpesaSyncModalProps) {
  const th    = useTheme();
  const isDay = th.mode === "day";
  const gold  = th.gold;
  const sub   = useSubscription();
  const navigate = useNavigate();

  // ── M-Pesa sync limit gate ───────────────────────────────────
  // mpesaSyncLimit mirrors txLimit: starter=100, wealth_builder=200, trial/ff=unlimited
  const mpesaLimit  = sub.mpesaSyncLimit;   // null = unlimited
  const monthlyUsed = sub.monthlyTxCount;
  const remainingSlots = mpesaLimit !== null ? Math.max(0, mpesaLimit - monthlyUsed) : null;
  const isAtMpesaLimit = mpesaLimit !== null && monthlyUsed >= mpesaLimit;

  // ── Theme tokens ─────────────────────────────────────────────────────────
  const cardBg       = isDay ? "#EDE5CF" : "#1A1A1A";
  const cardBorder   = isDay ? "rgba(168,134,12,0.25)" : "rgba(212,175,55,0.15)";
  const inputBg      = isDay ? "#FBF6EC"  : "#111111";
  const inputBorder  = isDay ? "rgba(168,134,12,0.30)" : "rgba(212,175,55,0.20)";
  const textPrimary  = th.textPrimary;
  const textMuted    = th.textMuted;
  const sectionLabel = {
    fontFamily: "Inter", fontSize: 10, fontWeight: 800,
    letterSpacing: 1.5, textTransform: "uppercase" as const,
    color: textMuted, marginBottom: 10,
  };

  // ── Manual paste state ───────────────────────────────────────────────────
  const [smsText, setSmsText] = useState("");
  const [parsed,  setParsed]  = useState<ParsedTx[]>([]);
  const [saving,  setSaving]  = useState(false);

  const add = useAddTransaction();

  // Reset when modal closes
  useEffect(() => {
    if (!open) {
      setSmsText("");
      setParsed([]);
    }
  }, [open]);

  // ── Clipboard paste helper ────────────────────────────────────────────────
  const handleClipboardPaste = useCallback(async () => {
    try {
      const text = await navigator.clipboard.readText();
      if (text?.trim()) {
        setSmsText(text.trim());
        notify.info("Clipboard pasted — review below then tap Parse.");
      } else {
        notify.warning("Clipboard is empty. Copy an M-Pesa SMS first.");
      }
    } catch {
      notify.warning("Clipboard access denied. Please paste manually.");
    }
  }, []);

  // ── Parse ─────────────────────────────────────────────────────────────────
  const handleParse = () => {
    const results = parseMpesaBlob(smsText);
    if (results.length === 0) {
      notify.warning("No M-Pesa transactions detected. Check the format and try again.");
      return;
    }
    setParsed(results);
    notify.success(`${results.length} transaction${results.length > 1 ? "s" : ""} detected.`);
  };

  // ── Inline edits ─────────────────────────────────────────────────────────
  const updateTx = (id: string, field: keyof ParsedTx, value: string) =>
    setParsed(prev => prev.map(t => t.id === id ? { ...t, [field]: value } : t));

  const removeTx = (id: string) =>
    setParsed(prev => prev.filter(t => t.id !== id));

  // ── Save ──────────────────────────────────────────────────────────────────
  const handleSaveAll = async () => {
    if (parsed.length === 0) return;

    // ── Plan gate: trim to remaining slots ─────────────────────
    if (isAtMpesaLimit) {
      notify.warning(`Monthly M-Pesa import limit of ${mpesaLimit} reached. Upgrade to import more.`);
      onClose();
      navigate({ to: "/subscription" });
      return;
    }

    // If importing would exceed the limit, trim the batch
    let toSave = parsed;
    if (remainingSlots !== null && parsed.length > remainingSlots) {
      toSave = parsed.slice(0, remainingSlots);
      notify.info(`Importing ${remainingSlots} of ${parsed.length} — monthly limit reached. Upgrade for more.`);
    }

    setSaving(true);
    try {
      for (const tx of toSave) {
        await add.mutateAsync({
          type:        tx.type,
          amount:      tx.amount,
          category:    tx.category,
          description: tx.description,
          date:        tx.date,
        });
      }
      notify.success(`${toSave.length} transaction${toSave.length > 1 ? "s" : ""} saved.`);
      setSmsText("");
      setParsed([]);
      onClose();
    } catch (e: any) {
      notify.warning(e?.message ?? "Could not save transactions.");
    } finally {
      setSaving(false);
    }
  };

  // ── Navigate to Settings → Connected Accounts ─────────────────────────────
  const handleGoToSettings = () => {
    onClose();
    onOpenConnectedAccounts?.();
  };

  // ── Shared card wrapper ───────────────────────────────────────────────────
  const Card = ({ children, style = {} }: { children: React.ReactNode; style?: React.CSSProperties }) => (
    <div
      style={{
        background: cardBg,
        border: `1px solid ${cardBorder}`,
        borderRadius: 16,
        padding: "16px 18px",
        ...style,
      }}
    >
      {children}
    </div>
  );

  // ─────────────────────────────────────────────────────────────────────────
  return (
    <BottomSheet open={open} onClose={onClose} title="M-Pesa Sync" isDay={isDay}>
      <style>{MODAL_CSS}</style>

      <div style={{ display: "flex", flexDirection: "column", gap: 24, paddingBottom: 32 }}>

        {/* ── M-Pesa import limit banner ──────────────────────────── */}
        {mpesaLimit !== null && (
          <div style={{
            background: isAtMpesaLimit
              ? (isDay ? "#FFF8E8" : "#1A1300")
              : (isDay ? "#F8F8F0" : "#111111"),
            border: isAtMpesaLimit
              ? "1.5px solid rgba(212,175,55,0.5)"
              : `1px solid ${cardBorder}`,
            borderRadius: 14, padding: "12px 14px",
            display: "flex", alignItems: "center", justifyContent: "space-between",
          }}>
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              {isAtMpesaLimit
                ? <Lock size={14} color="#D4AF37" />
                : <Smartphone size={14} color={gold} />
              }
              <div>
                <p style={{ fontFamily: "Inter", fontSize: 11, fontWeight: 700, color: isDay ? "#1A1400" : "#FFFFFF" }}>
                  {isAtMpesaLimit ? "Import limit reached" : "M-Pesa import this month"}
                </p>
                <p style={{ fontFamily: "Inter", fontSize: 10, color: isDay ? "#6B5A2A" : "#A0A0A0", marginTop: 2 }}>
                  {monthlyUsed} / {mpesaLimit} transactions used
                </p>
              </div>
            </div>
            {isAtMpesaLimit ? (
              <button
                onClick={() => { onClose(); navigate({ to: "/subscription" }); }}
                style={{ height: 30, borderRadius: 8, background: "linear-gradient(135deg, #D4AF37, #A8860C)", border: "none", color: "#0A0A0A", fontFamily: "Inter", fontSize: 11, fontWeight: 700, cursor: "pointer", padding: "0 12px", display: "flex", alignItems: "center", gap: 5, flexShrink: 0 }}
              >
                <Crown size={11} color="#0A0A0A" /> Upgrade
              </button>
            ) : (
              <span style={{ fontFamily: "Inter", fontSize: 11, fontWeight: 700, color: remainingSlots !== null && remainingSlots <= 20 ? "#F59E0B" : gold }}>
                {remainingSlots} left
              </span>
            )}
          </div>
        )}

        {/* ══ SECTION A — Auto-Sync Status ══════════════════════════════════ */}
        <div style={{ animation: "msm-fade-up 0.3s ease both" }}>
          <p style={sectionLabel}>Auto-Sync</p>

          <Card>
            {autoSyncEnabled ? (
              /* ── Enabled state: pulsing green badge ── */
              <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
                {/* Pulsing ring icon */}
                <div style={{ position: "relative", width: 44, height: 44, flexShrink: 0 }}>
                  <span style={{
                    position: "absolute", inset: 0, borderRadius: "50%",
                    border: "2px solid #22C55E",
                    animation: "msm-pulse-ring 2s ease-in-out infinite",
                  }} />
                  <span style={{
                    position: "absolute", inset: 8, borderRadius: "50%",
                    border: "1.5px solid rgba(34,197,94,0.5)",
                    animation: "msm-pulse-ring 2s ease-in-out 0.5s infinite",
                  }} />
                  <div style={{
                    position: "absolute", inset: 14,
                    borderRadius: "50%",
                    background: "rgba(34,197,94,0.2)",
                    display: "flex", alignItems: "center", justifyContent: "center",
                  }}>
                    <Radio size={12} color="#22C55E" strokeWidth={2} />
                  </div>
                </div>

                {/* Text */}
                <div style={{ flex: 1 }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 3 }}>
                    <span style={{
                      fontFamily: "Inter", fontSize: 10, fontWeight: 800,
                      color: "#22C55E", letterSpacing: 1.2, textTransform: "uppercase",
                      animation: "msm-pulse-dot 2.5s ease-in-out infinite",
                    }}>
                      ● Live
                    </span>
                    <span style={{
                      fontFamily: "Inter", fontSize: 13, fontWeight: 700, color: textPrimary,
                    }}>
                      Auto-Sync Active
                    </span>
                  </div>
                  <p style={{ fontFamily: "Inter", fontSize: 11, color: textMuted, lineHeight: 1.5 }}>
                    Background listening enabled · M-Pesa confirmations import automatically.
                  </p>
                </div>
              </div>
            ) : (
              /* ── Disabled state: CTA to Settings ── */
              <div>
                <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 14 }}>
                  <div style={{
                    width: 40, height: 40, borderRadius: "50%", flexShrink: 0,
                    background: isDay ? "rgba(168,134,12,0.10)" : "rgba(212,175,55,0.10)",
                    display: "flex", alignItems: "center", justifyContent: "center",
                  }}>
                    <Smartphone size={18} color={gold} strokeWidth={1.75} />
                  </div>
                  <div>
                    <p style={{ fontFamily: "Inter", fontSize: 13, fontWeight: 700, color: textPrimary, marginBottom: 2 }}>
                      Auto-Sync is off
                    </p>
                    <p style={{ fontFamily: "Inter", fontSize: 11, color: textMuted, lineHeight: 1.5 }}>
                      Enable it in Connected Accounts to auto-import M-Pesa messages.
                    </p>
                  </div>
                </div>

                <button
                  onClick={handleGoToSettings}
                  className="msm-row"
                  style={{
                    width: "100%", height: 44, borderRadius: 12,
                    background: `linear-gradient(135deg, ${gold}, #A8860C)`,
                    border: "none",
                    color: isDay ? "#FFFFFF" : "#0A0A0A",
                    fontFamily: "Inter", fontWeight: 700, fontSize: 13,
                    display: "flex", alignItems: "center", justifyContent: "center", gap: 8,
                    cursor: "pointer",
                    boxShadow: `0 4px 16px ${gold}35`,
                  }}
                >
                  <Settings size={14} />
                  Enable Auto-Sync in Settings
                  <ChevronRight size={14} />
                </button>
              </div>
            )}
          </Card>
        </div>

        {/* Divider */}
        <div style={{
          height: 1,
          background: isDay ? "rgba(168,134,12,0.12)" : "rgba(212,175,55,0.08)",
        }} />

        {/* ══ SECTION B — Manual Paste & Parse ══════════════════════════════ */}
        <div style={{ animation: "msm-fade-up 0.35s ease 0.05s both" }}>
          <p style={sectionLabel}>Manual Import</p>

          {/* Clipboard shortcut */}
          <button
            onClick={handleClipboardPaste}
            className="msm-row"
            style={{
              width: "100%", marginBottom: 10,
              background: isDay ? "rgba(168,134,12,0.07)" : "rgba(212,175,55,0.06)",
              border: `1px dashed ${isDay ? "rgba(168,134,12,0.35)" : "rgba(212,175,55,0.25)"}`,
              borderRadius: 12, padding: "11px 14px",
              display: "flex", alignItems: "center", gap: 10,
              cursor: "pointer", textAlign: "left",
            }}
          >
            <ClipboardPaste size={16} color={gold} />
            <span style={{ fontFamily: "Inter", fontSize: 12, color: textMuted, flex: 1 }}>
              Paste from clipboard
            </span>
            <ArrowRight size={13} color={gold} />
          </button>

          {/* Textarea */}
          <textarea
            value={smsText}
            onChange={e => setSmsText(e.target.value)}
            placeholder={
              "Paste one or more M-Pesa SMS messages here…\n\nExample:\nFB2K3L9Q Confirmed.\nKsh260.00 paid to JAVA HOUSE…"
            }
            style={{
              width: "100%", boxSizing: "border-box",
              height: 160,
              background: inputBg,
              border: `1px solid ${inputBorder}`,
              borderRadius: 12, padding: 14,
              fontFamily: "Inter", fontSize: 12, color: textPrimary,
              lineHeight: 1.6, resize: "none", outline: "none",
            }}
          />

          {/* Parse button */}
          <button
            onClick={handleParse}
            disabled={!smsText.trim()}
            style={{
              width: "100%", height: 46, marginTop: 10, borderRadius: 12,
              background: smsText.trim()
                ? `linear-gradient(135deg, ${gold}, #A8860C)`
                : (isDay ? "#D5CCB8" : "#2A2A2A"),
              border: "none",
              color: smsText.trim() ? (isDay ? "#FFFFFF" : "#0A0A0A") : textMuted,
              fontFamily: "Inter", fontWeight: 700, fontSize: 13,
              cursor: smsText.trim() ? "pointer" : "not-allowed",
              display: "flex", alignItems: "center", justifyContent: "center", gap: 6,
              boxShadow: smsText.trim() ? `0 4px 16px ${gold}35` : "none",
              transition: "all 0.2s ease",
            }}
          >
            Parse Transactions
            <ArrowRight size={14} />
          </button>
        </div>

        {/* ══ REVIEW LIST (appears after parse) ════════════════════════════ */}
        {parsed.length > 0 && (
          <div style={{ animation: "msm-fade-up 0.3s ease both" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
              <p style={{ fontFamily: "Inter", fontSize: 13, color: textMuted }}>
                <span style={{ color: gold, fontWeight: 700 }}>{parsed.length}</span>
                {' '}transaction{parsed.length !== 1 ? "s" : ""} detected
              </p>
              <button
                onClick={() => { setSmsText(""); setParsed([]); }}
                style={{
                  background: "none", border: "none",
                  fontFamily: "Inter", fontSize: 11, color: textMuted,
                  cursor: "pointer",
                }}
              >
                Clear
              </button>
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: 10, maxHeight: 300, overflowY: "auto" }}>
              {parsed.map((tx, i) => (
                <div
                  key={tx.id}
                  style={{
                    background: cardBg, border: `1px solid ${cardBorder}`,
                    borderRadius: 14, padding: "12px 14px",
                    animation: `msm-fade-up 0.25s ease ${i * 0.05}s both`,
                  }}
                >
                  {/* Amount row */}
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
                    <span style={{
                      fontFamily: "Inter", fontSize: 10, fontWeight: 800,
                      color: tx.type === "income" ? "#22C55E" : "#EF4444",
                      textTransform: "uppercase", letterSpacing: 0.8,
                    }}>
                      {tx.type}
                    </span>
                    <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                      <span style={{
                        fontFamily: "Inter", fontSize: 14, fontWeight: 800,
                        color: tx.type === "income" ? "#22C55E" : "#EF4444",
                      }}>
                        KES {tx.amount.toLocaleString()}
                      </span>
                      <button
                        onClick={() => removeTx(tx.id)}
                        style={{
                          width: 24, height: 24, borderRadius: "50%",
                          background: "rgba(239,68,68,0.12)", border: "none",
                          cursor: "pointer",
                          display: "flex", alignItems: "center", justifyContent: "center",
                        }}
                      >
                        <Trash2 size={12} color="#EF4444" />
                      </button>
                    </div>
                  </div>

                  {/* Editable fields */}
                  <div style={{ display: "flex", gap: 8 }}>
                    <input
                      value={tx.category}
                      onChange={e => updateTx(tx.id, "category", e.target.value)}
                      placeholder="Category"
                      style={{
                        flex: 1, background: inputBg,
                        border: `1px solid ${inputBorder}`,
                        borderRadius: 8, padding: "6px 10px",
                        fontFamily: "Inter", fontSize: 11, color: textPrimary, outline: "none",
                      }}
                    />
                    <input
                      value={tx.date}
                      onChange={e => updateTx(tx.id, "date", e.target.value)}
                      type="date"
                      style={{
                        flex: 1, background: inputBg,
                        border: `1px solid ${inputBorder}`,
                        borderRadius: 8, padding: "6px 10px",
                        fontFamily: "Inter", fontSize: 11, color: textPrimary, outline: "none",
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>

            {/* Save button */}
            <button
              onClick={handleSaveAll}
              disabled={saving || parsed.length === 0}
              style={{
                width: "100%", height: 52, borderRadius: 14, border: "none",
                marginTop: 14,
                background: saving
                  ? (isDay ? "#D5CCB8" : "#2A2A2A")
                  : `linear-gradient(135deg, ${gold}, #A8860C)`,
                color: saving ? textMuted : (isDay ? "#FFFFFF" : "#0A0A0A"),
                fontFamily: "Inter", fontWeight: 700, fontSize: 15,
                display: "flex", alignItems: "center", justifyContent: "center", gap: 8,
                cursor: saving ? "not-allowed" : "pointer",
                boxShadow: saving ? "none" : `0 4px 20px ${gold}40`,
                transition: "all 0.2s ease",
              }}
            >
              {saving
                ? "Saving…"
                : (<><Check size={16} /> Save {parsed.length} Transaction{parsed.length !== 1 ? "s" : ""}</>)
              }
            </button>
          </div>
        )}
      </div>
    </BottomSheet>
  );
}