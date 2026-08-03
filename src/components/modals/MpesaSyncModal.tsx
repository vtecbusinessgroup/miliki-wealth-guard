import { useState, useEffect } from "react";
import {
  Smartphone, MessageSquare, ClipboardPaste, Edit2,
  ArrowRight, CheckCircle, ChevronLeft, Trash2, Check,
  Radio,
} from "lucide-react";
import { BottomSheet } from "./BottomSheet";
import { useAddTransaction } from "@/hooks/useMilikiData";
import { notify } from "@/lib/notify";
import { useTheme } from "@/hooks/useTheme";
// ── Shared parser (Task 1) ────────────────────────────────────
// All parsing logic now lives in a single source of truth so both this
// modal and the native bridge hook can import from the same place.
export type { ParsedTx } from "@/utils/mpesaParser";
export { parseMpesaSMS, guessCategoryFromDescription } from "@/utils/mpesaParser";
import { type ParsedTx, parseMpesaSMS, parseMpesaBlob } from "@/utils/mpesaParser";
// ── Hybrid sync hook (Task 2) ─────────────────────────────────
import { useMpesaSync } from "@/hooks/useMpesaSync";

const MPESA_CSS = `
  @keyframes ms-fade-up {
    from { opacity:0; transform:translateY(10px); }
    to   { opacity:1; transform:translateY(0); }
  }
  @keyframes ms-step-in {
    from { opacity:0; transform:translateX(18px); }
    to   { opacity:1; transform:translateX(0); }
  }
  @keyframes ms-icon-pop {
    0%   { transform:scale(0.7) rotate(-10deg); opacity:0; }
    60%  { transform:scale(1.12) rotate(3deg); }
    100% { transform:scale(1) rotate(0deg); opacity:1; }
  }
  @keyframes ms-dot-pulse {
    0%,100% { opacity:0.3; transform:scale(0.8); }
    50%      { opacity:1;   transform:scale(1); }
  }
  @keyframes ms-scan-ring {
    0%   { transform:scale(1);   opacity:0.7; }
    50%  { transform:scale(1.35); opacity:0.25; }
    100% { transform:scale(1);   opacity:0.7; }
  }
  @keyframes ms-scan-ring-2 {
    0%   { transform:scale(1);   opacity:0.5; }
    50%  { transform:scale(1.6); opacity:0.1; }
    100% { transform:scale(1);   opacity:0.5; }
  }
  @keyframes ms-blink {
    0%,100% { opacity:1; }
    50%      { opacity:0.4; }
  }
  .ms-option { transition:all 0.15s ease; }
  .ms-option:hover { transform:translateY(-1px); }
  .ms-option:active { transform:scale(0.98); }
  .ms-step { animation: ms-step-in 0.35s ease both; }
  .ms-icon-pop { animation: ms-icon-pop 0.5s cubic-bezier(0.34,1.56,0.64,1) both; }
`;

type Step = "choose" | "autoscan" | "guide" | "paste" | "review";

function StepDots({ current, total, isDay, gold }: { current:number; total:number; isDay:boolean; gold:string }) {
  return (
    <div style={{ display:"flex", justifyContent:"center", gap:6, marginBottom:20 }}>
      {Array.from({ length: total }).map((_,i) => (
        <div key={i} style={{
          width: i === current ? 20 : 7, height:7, borderRadius:999,
          background: i === current ? gold : (isDay ? "rgba(0,0,0,0.15)" : "rgba(255,255,255,0.15)"),
          transition:"all 0.3s ease",
          animation: i > current ? `ms-dot-pulse 2s ease-in-out ${i*0.2}s infinite` : "none",
        }} />
      ))}
    </div>
  );
}

export function MpesaSyncModal({
  open,
  onClose,
  autoSyncEnabled = false,
  isNativeDevice  = false,
}: {
  open: boolean;
  onClose: () => void;
  /** Pass true when profile.mpesa_sync_enabled is true */
  autoSyncEnabled?: boolean;
  /** Pass true when window.MilikiNative?.readMpesaSms is a function */
  isNativeDevice?: boolean;
}) {
  const th = useTheme();
  const isDay = th.mode === "day";
  const gold = th.gold;

  // ── Hybrid sync hook wires up native listener + clipboard helper ──
  const {
    parsedTxs: hookParsed,
    isLoading: hookLoading,
    readClipboard,
    startNativeListener,
    clearParsed: clearHookParsed,
    setParsedTxs: setHookParsed,
  } = useMpesaSync();

  // Determine initial step based on autoSyncEnabled + isNativeDevice
  const initialStep: Step =
    autoSyncEnabled && isNativeDevice ? "autoscan" : "choose";

  const [step, setStep]                   = useState<Step>(initialStep);
  const [smsText, setSmsText]             = useState("");
  const [parsed, setParsed]               = useState<ParsedTx[]>([]);
  const [saving, setSaving]               = useState(false);
  const [clipboardLoading, setClipboardLoading] = useState(false);

  const add = useAddTransaction();
  const stepIndex = { autoscan:0, choose:0, guide:1, paste:2, review:3 }[step];

  // Theme tokens
  const surfaceBg     = isDay ? "#E8DEC8" : "#1A1A1A";
  const surfaceBorder = isDay ? "rgba(168,134,12,0.25)" : "#2A2A2A";
  const inputBg       = isDay ? "#FBF6EC" : "#111111";
  const inputBorder   = isDay ? "rgba(168,134,12,0.30)" : "rgba(212,175,55,0.20)";
  const textPrimary   = th.textPrimary;
  const textMuted     = th.textMuted;
  const iconCircleBg  = isDay ? "rgba(168,134,12,0.12)" : "rgba(212,175,55,0.12)";

  // ── Reset step when modal opens ───────────────────────────────────
  useEffect(() => {
    if (!open) return;
    setStep(autoSyncEnabled && isNativeDevice ? "autoscan" : "choose");
    setSmsText("");
    setParsed([]);
    clearHookParsed();
  }, [open]); // eslint-disable-line react-hooks/exhaustive-deps

  // ── Auto-scan: start native listener when in autoscan step ────────
  useEffect(() => {
    if (!open || step !== "autoscan" || !isNativeDevice) return;
    startNativeListener();
  }, [open, step, isNativeDevice]); // eslint-disable-line react-hooks/exhaustive-deps

  // ── Promote hook-parsed txs to review when native messages arrive ──
  useEffect(() => {
    if (step !== "autoscan" || hookParsed.length === 0) return;
    setParsed(hookParsed);
    setStep("review");
    notify.success(
      `${hookParsed.length} M-Pesa transaction${hookParsed.length > 1 ? "s" : ""} detected automatically`
    );
  }, [hookParsed, step]);

  // ── Auto-detect: silently read clipboard when modal first opens ───
  // If the user had already copied an M-Pesa SMS before opening,
  // we jump straight to review — no tap needed. (Web path only.)
  useEffect(() => {
    if (!open || step !== "choose") return;
    let cancelled = false;

    const tryAutoDetect = async () => {
      try {
        const text = await navigator.clipboard.readText();
        if (cancelled || !text) return;
        if (!/ksh/i.test(text)) return; // not an M-Pesa message

        const results = parseMpesaBlob(text);

        if (results.length > 0 && !cancelled) {
          setParsed(results);
          setStep("review");
          notify.success(`Auto-detected ${results.length} M-Pesa transaction${results.length > 1 ? "s" : ""} from clipboard`);
        }
      } catch {
        // Clipboard permission denied or API unavailable — silently ignore.
        // User will pick a manual method from the choose step.
      }
    };

    // Short delay so the modal animation completes before we read the clipboard.
    const timer = setTimeout(tryAutoDetect, 650);
    return () => { cancelled = true; clearTimeout(timer); };
  }, [open, step]);

  const handleAutoDetect = () => {
    window.open("sms:MPESA", "_blank");
    setTimeout(() => setStep("guide"), 800);
  };

  const handleClipboardPaste = async () => {
    setClipboardLoading(true);
    try {
      const text = await navigator.clipboard.readText();
      if (/ksh/i.test(text)) {
        const results = parseMpesaBlob(text);
        if (results.length > 0) {
          setParsed(results); setStep("review");
          notify.success(`${results.length} M-Pesa transaction${results.length>1?"s":""} detected`);
          return;
        }
      }
      setStep("paste");
    } catch { notify.info("Paste your M-Pesa SMS below."); setStep("paste"); }
    finally { setClipboardLoading(false); }
  };

  const handleParse = () => {
    const results = parseMpesaBlob(smsText);
    if (results.length === 0) { notify.warning("No M-Pesa transactions detected. Check the format."); return; }
    setParsed(results); setStep("review");
  };

  const updateTx = (id:string, field:keyof ParsedTx, value:string) =>
    setParsed(prev => prev.map(t => t.id===id ? {...t,[field]:value} : t));

  const removeTx = (id:string) => setParsed(prev => prev.filter(t => t.id!==id));

  const handleSaveAll = async () => {
    if (parsed.length === 0) return;
    setSaving(true);
    try {
      for (const tx of parsed) await add.mutateAsync({ type:tx.type, amount:tx.amount, category:tx.category, description:tx.description, date:tx.date });
      notify.success(`${parsed.length} transaction${parsed.length>1?"s":""} saved`);
      setSmsText(""); setParsed([]); setStep("choose"); onClose();
    } catch (e:any) { notify.warning(e.message ?? "Could not save"); }
    finally { setSaving(false); }
  };

  const handleClose = () => {
    setSmsText(""); setParsed([]); clearHookParsed();
    setStep(autoSyncEnabled && isNativeDevice ? "autoscan" : "choose");
    onClose();
  };

  const optionStyle = (highlight=false): React.CSSProperties => ({
    width:"100%", borderRadius:16, marginBottom:12, cursor:"pointer",
    background: highlight
      ? (isDay ? "linear-gradient(135deg,#F5E9C8,#EDE0B0)" : "linear-gradient(135deg,#1A1500,#141000)")
      : (isDay ? "#EDE5CF" : "#1A1A1A"),
    border: `1.5px solid ${highlight ? (isDay ? "rgba(168,134,12,0.55)" : "rgba(212,175,55,0.35)") : surfaceBorder}`,
    padding:"16px 18px", display:"flex", alignItems:"center", gap:14, textAlign:"left" as const,
    boxShadow: highlight ? `0 4px 20px ${gold}20` : "none",
    transition:"all 0.2s ease",
  });

  return (
    <BottomSheet open={open} onClose={handleClose} title="M-Pesa Sync" isDay={isDay}>
      <style>{MPESA_CSS}</style>
      <StepDots current={stepIndex} total={4} isDay={isDay} gold={gold} />

      {/* ══ STEP 0 — Auto-Scan (native + autoSyncEnabled) ══ */}
      {step === "autoscan" && (
        <div className="ms-step" style={{ paddingBottom: 32, textAlign: "center" }}>
          {/* Pulsating green scanner rings */}
          <div style={{ position: "relative", width: 100, height: 100, margin: "0 auto 24px" }}>
            {/* Outer ring */}
            <span style={{
              position: "absolute", inset: 0, borderRadius: "50%",
              border: "2px solid #22C55E",
              animation: "ms-scan-ring-2 2.4s ease-in-out infinite",
            }} />
            {/* Middle ring */}
            <span style={{
              position: "absolute", inset: 10, borderRadius: "50%",
              border: "2px solid #22C55E",
              animation: "ms-scan-ring 2s ease-in-out infinite",
            }} />
            {/* Icon circle */}
            <div style={{
              position: "absolute", inset: 22,
              borderRadius: "50%",
              background: "rgba(34,197,94,0.15)", border: "1.5px solid rgba(34,197,94,0.5)",
              display: "flex", alignItems: "center", justifyContent: "center",
            }}>
              <Radio size={22} color="#22C55E" strokeWidth={1.5} />
            </div>
          </div>

          <p style={{
            fontFamily: "Inter", fontSize: 11, fontWeight: 800, color: "#22C55E",
            letterSpacing: 2, textTransform: "uppercase", marginBottom: 8,
            animation: "ms-blink 2s ease-in-out infinite",
          }}>
            Live Scan Active
          </p>
          <p style={{ fontFamily: "Inter", fontSize: 15, color: textPrimary, fontWeight: 700, marginBottom: 8 }}>
            MILIKI is monitoring your device
          </p>
          <p style={{ fontFamily: "Inter", fontSize: 12, color: textMuted, lineHeight: 1.7, maxWidth: 280, margin: "0 auto 28px" }}>
            MILIKI is monitoring your device for new M-Pesa confirmations. Any incoming transaction will be imported automatically — no tapping required.
          </p>

          {/* Fallback: let user switch to manual paste while waiting */}
          <button
            onClick={() => setStep("choose")}
            style={{
              background: "none", border: `1px solid ${isDay ? "rgba(0,0,0,0.15)" : "rgba(255,255,255,0.12)"}`,
              borderRadius: 10, padding: "10px 20px",
              fontFamily: "Inter", fontSize: 12, color: textMuted, cursor: "pointer",
            }}
          >
            Import manually instead
          </button>
        </div>
      )}

      {/* ══ STEP 1 — Choose (web or manual override) ══ */}
      {/* Web fallback note when autoSyncEnabled but not native */}
      {step === "choose" && autoSyncEnabled && !isNativeDevice && (
        <div style={{
          display: "flex", gap: 10, alignItems: "flex-start",
          background: "rgba(34,197,94,0.06)", border: "1px solid rgba(34,197,94,0.2)",
          borderRadius: 12, padding: "12px 14px", marginBottom: 16,
        }}>
          <Radio size={14} color="#22C55E" style={{ marginTop: 2, flexShrink: 0 }} />
          <p style={{ fontFamily: "Inter", fontSize: 11.5, color: textMuted, lineHeight: 1.5 }}>
            <span style={{ color: "#22C55E", fontWeight: 700 }}>Auto-Sync is on</span> — waiting for the native app installation. Use Manual Paste for now.
          </p>
        </div>
      )}

      {step === "choose" && (
        <div className="ms-step" style={{ paddingBottom:32 }}>
          <div style={{ display:"flex", justifyContent:"center", marginBottom:16 }}>
            <div className="ms-icon-pop" style={{ width:64, height:64, borderRadius:"50%", background: isDay ? "linear-gradient(135deg,#EDE0B0,#D4C88A)" : "linear-gradient(135deg,#1A1500,#0A0A0A)", border:`1.5px solid ${isDay ? "rgba(168,134,12,0.4)" : "rgba(212,175,55,0.3)"}`, display:"flex", alignItems:"center", justifyContent:"center", boxShadow:`0 4px 20px ${gold}25` }}>
              <Smartphone size={30} color={gold} strokeWidth={1.5} />
            </div>
          </div>
          <h3 style={{ fontFamily:"Inter", fontSize:17, color:textPrimary, fontWeight:700, textAlign:"center" }}>Import M-Pesa Transactions</h3>
          <p style={{ fontFamily:"Inter", fontSize:12, color:textMuted, textAlign:"center", lineHeight:1.6, marginTop:6, marginBottom:24 }}>
            Choose how to import your M-Pesa messages into MILIKI.
          </p>

          <button onClick={handleAutoDetect} className="ms-option" style={optionStyle(true)}>
            <div style={{ width:40, height:40, borderRadius:"50%", flexShrink:0, background:iconCircleBg, display:"flex", alignItems:"center", justifyContent:"center" }}>
              <MessageSquare size={18} color={gold} strokeWidth={1.75} />
            </div>
            <div style={{ flex:1 }}>
              <div style={{ display:"flex", alignItems:"center", gap:8, marginBottom:3 }}>
                <p style={{ fontFamily:"Inter", fontSize:14, color:textPrimary, fontWeight:700 }}>Open M-Pesa Messages</p>
                <span style={{ fontFamily:"Inter", fontSize:9, fontWeight:700, color:"#0A0A0A", background:gold, borderRadius:4, padding:"2px 6px", letterSpacing:0.5 }}>EASIEST</span>
              </div>
              <p style={{ fontFamily:"Inter", fontSize:11, color:textMuted, lineHeight:1.5 }}>Opens your MPESA thread. Copy the SMS, come back and paste.</p>
            </div>
            <ArrowRight size={16} color={gold} />
          </button>

          <button onClick={handleClipboardPaste} disabled={clipboardLoading} className="ms-option" style={optionStyle()}>
            <div style={{ width:40, height:40, borderRadius:"50%", flexShrink:0, background:iconCircleBg, display:"flex", alignItems:"center", justifyContent:"center" }}>
              <ClipboardPaste size={18} color={gold} strokeWidth={1.75} />
            </div>
            <div style={{ flex:1 }}>
              <p style={{ fontFamily:"Inter", fontSize:14, color:textPrimary, fontWeight:700, marginBottom:3 }}>{clipboardLoading ? "Reading clipboard…" : "Paste from Clipboard"}</p>
              <p style={{ fontFamily:"Inter", fontSize:11, color:textMuted, lineHeight:1.5 }}>Already copied an M-Pesa SMS? Tap to auto-import instantly.</p>
            </div>
            <ArrowRight size={16} color={gold} />
          </button>

          <button onClick={() => setStep("paste")} className="ms-option" style={optionStyle()}>
            <div style={{ width:40, height:40, borderRadius:"50%", flexShrink:0, background: isDay ? "rgba(0,0,0,0.06)" : "rgba(255,255,255,0.04)", display:"flex", alignItems:"center", justifyContent:"center" }}>
              <Edit2 size={18} color={textMuted} strokeWidth={1.75} />
            </div>
            <div>
              <p style={{ fontFamily:"Inter", fontSize:14, color:textPrimary, fontWeight:700, marginBottom:3 }}>Type / Paste Manually</p>
              <p style={{ fontFamily:"Inter", fontSize:11, color:textMuted, lineHeight:1.5 }}>Paste one or more M-Pesa SMS messages directly.</p>
            </div>
          </button>

          <div style={{ height:1, background: isDay ? "rgba(168,134,12,0.15)" : "rgba(212,175,55,0.10)", margin:"20px 0" }} />
          <div style={{ display:"flex", flexDirection:"column", gap:8 }}>
            {["Auto-categorizes by merchant name","Detects income and expenses","Supports bulk import"].map(f => (
              <div key={f} style={{ display:"flex", alignItems:"center", gap:10 }}>
                <CheckCircle size={14} color={gold} />
                <span style={{ fontFamily:"Inter", fontSize:12, color:textMuted }}>{f}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ══ STEP 2 — Guide ══ */}
      {step === "guide" && (
        <div className="ms-step" style={{ paddingBottom:32 }}>
          <div style={{ display:"flex", justifyContent:"center", marginBottom:16 }}>
            <div className="ms-icon-pop" style={{ width:56, height:56, borderRadius:"50%", background:iconCircleBg, border:`1.5px solid ${isDay ? "rgba(168,134,12,0.3)" : "rgba(212,175,55,0.3)"}`, display:"flex", alignItems:"center", justifyContent:"center" }}>
              <MessageSquare size={26} color={gold} strokeWidth={1.5} />
            </div>
          </div>
          <h3 style={{ fontFamily:"Inter", fontSize:16, color:textPrimary, fontWeight:700, textAlign:"center", marginBottom:6 }}>Copy Your M-Pesa SMS</h3>
          <p style={{ fontFamily:"Inter", fontSize:12, color:textMuted, textAlign:"center", lineHeight:1.6, marginBottom:20 }}>Follow these steps to copy your M-Pesa message:</p>

          {[
            { num:"1", title:"Open your Messages app", body:'Search for "MPESA" in your SMS inbox.', color:gold },
            { num:"2", title:"Find the transaction SMS", body:"Long-press any M-Pesa confirmation message to import.", color:"#22C55E" },
            { num:"3", title:"Copy the message", body:'Tap "Copy" in the menu. You can select multiple messages.', color:"#3B82F6" },
            { num:"4", title:"Come back and paste", body:'Return to MILIKI and tap "Paste from Clipboard".', color:"#A884FF" },
          ].map((s, i) => (
            <div key={s.num} style={{ display:"flex", gap:14, marginBottom:16, alignItems:"flex-start", animation:`ms-fade-up 0.3s ease both`, animationDelay:`${i*0.08}s` }}>
              <div style={{ width:32, height:32, borderRadius:"50%", background:`${s.color}18`, border:`1.5px solid ${s.color}40`, display:"flex", alignItems:"center", justifyContent:"center", flexShrink:0, marginTop:2 }}>
                <span style={{ fontFamily:"Inter", fontSize:12, fontWeight:800, color:s.color }}>{s.num}</span>
              </div>
              <div>
                <p style={{ fontFamily:"Inter", fontSize:13, color:textPrimary, fontWeight:600, marginBottom:2 }}>{s.title}</p>
                <p style={{ fontFamily:"Inter", fontSize:11, color:textMuted, lineHeight:1.5 }}>{s.body}</p>
              </div>
            </div>
          ))}

          <div style={{ display:"flex", gap:10, marginTop:8 }}>
            <button onClick={() => setStep("choose")} style={{ flex:1, height:46, borderRadius:12, background: isDay ? "#EDE5CF" : "#1A1A1A", border:`1px solid ${surfaceBorder}`, color:textMuted, fontFamily:"Inter", fontWeight:600, fontSize:13, cursor:"pointer", display:"flex", alignItems:"center", justifyContent:"center", gap:6 }}>
              <ChevronLeft size={14}/> Back
            </button>
            <button onClick={() => setStep("paste")} style={{ flex:2, height:46, borderRadius:12, background:`linear-gradient(135deg,${gold},#A8860C)`, border:"none", color:"#0A0A0A", fontFamily:"Inter", fontWeight:700, fontSize:13, cursor:"pointer", display:"flex", alignItems:"center", justifyContent:"center", gap:6, boxShadow:`0 4px 16px ${gold}40` }}>
              Paste SMS <ArrowRight size={14}/>
            </button>
          </div>
        </div>
      )}

      {/* ══ STEP 3 — Paste ══ */}
      {step === "paste" && (
        <div className="ms-step" style={{ paddingBottom:32 }}>
          <p style={{ fontFamily:"Inter", fontSize:12, color:textMuted, lineHeight:1.6, marginBottom:14 }}>
            Paste your M-Pesa SMS message(s) below. Multiple messages are fine — separate them with a blank line.
          </p>
          <textarea value={smsText} onChange={e => setSmsText(e.target.value)} placeholder={"Paste M-Pesa SMS here…\n\nExample:\nFB2K3L9Q Confirmed.\nKsh260.00 paid to JAVA HOUSE…"}
            style={{ width:"100%", boxSizing:"border-box", height:180, background:inputBg, border:`1px solid ${inputBorder}`, borderRadius:12, padding:14, fontFamily:"Inter", fontSize:12, color:textPrimary, resize:"none", outline:"none", lineHeight:1.6 }} />

          <div style={{ display:"flex", gap:10, marginTop:14 }}>
            <button onClick={() => setStep("choose")} style={{ flex:1, height:46, borderRadius:12, background: isDay ? "#EDE5CF" : "#1A1A1A", border:`1px solid ${surfaceBorder}`, color:textMuted, fontFamily:"Inter", fontWeight:600, fontSize:13, cursor:"pointer", display:"flex", alignItems:"center", justifyContent:"center", gap:6 }}>
              <ChevronLeft size={14}/> Back
            </button>
            <button onClick={handleParse} disabled={!smsText.trim()} style={{ flex:2, height:46, borderRadius:12, background:smsText.trim() ? `linear-gradient(135deg,${gold},#A8860C)` : (isDay ? "#D5CCB8" : "#2A2A2A"), border:"none", color: smsText.trim() ? "#0A0A0A" : textMuted, fontFamily:"Inter", fontWeight:700, fontSize:13, cursor: smsText.trim() ? "pointer" : "not-allowed", display:"flex", alignItems:"center", justifyContent:"center", gap:6, boxShadow: smsText.trim() ? `0 4px 16px ${gold}40` : "none" }}>
              Parse Transactions <ArrowRight size={14}/>
            </button>
          </div>
        </div>
      )}

      {/* ══ STEP 4 — Review ══ */}
      {step === "review" && (
        <div className="ms-step" style={{ paddingBottom:32 }}>
          <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:14 }}>
            <p style={{ fontFamily:"Inter", fontSize:13, color:textMuted }}><span style={{ color:gold, fontWeight:700 }}>{parsed.length}</span> transaction{parsed.length!==1?"s":""} detected</p>
            <button onClick={() => setStep("paste")} style={{ display:"flex", alignItems:"center", gap:4, background:"none", border:"none", color:textMuted, fontFamily:"Inter", fontSize:12, cursor:"pointer" }}>
              <ChevronLeft size={12}/> Edit
            </button>
          </div>

          <div style={{ display:"flex", flexDirection:"column", gap:10, maxHeight:320, overflowY:"auto", paddingRight:2 }}>
            {parsed.map((tx, i) => (
              <div key={tx.id} style={{ background:surfaceBg, border:`1px solid ${surfaceBorder}`, borderRadius:14, padding:"12px 14px", animation:`ms-fade-up 0.28s ease both`, animationDelay:`${i*0.06}s` }}>
                <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:8 }}>
                  <span style={{ fontFamily:"Inter", fontSize:11, fontWeight:700, color: tx.type==="income" ? "#22C55E" : "#EF4444", textTransform:"uppercase", letterSpacing:0.8 }}>{tx.type}</span>
                  <div style={{ display:"flex", alignItems:"center", gap:8 }}>
                    <span style={{ fontFamily:"Inter", fontSize:14, fontWeight:800, color: tx.type==="income" ? "#22C55E" : "#EF4444" }}>KES {tx.amount.toLocaleString()}</span>
                    <button onClick={() => removeTx(tx.id)} style={{ width:24, height:24, borderRadius:"50%", background:"rgba(239,68,68,0.12)", border:"none", cursor:"pointer", display:"flex", alignItems:"center", justifyContent:"center" }}>
                      <Trash2 size={12} color="#EF4444" />
                    </button>
                  </div>
                </div>
                <div style={{ display:"flex", gap:8 }}>
                  <input value={tx.category} onChange={e => updateTx(tx.id,"category",e.target.value)}
                    style={{ flex:1, background: isDay ? "#FBF6EC" : "#111", border:`1px solid ${inputBorder}`, borderRadius:8, padding:"6px 10px", fontFamily:"Inter", fontSize:11, color:textPrimary, outline:"none" }} />
                  <input value={tx.date} onChange={e => updateTx(tx.id,"date",e.target.value)} type="date"
                    style={{ flex:1, background: isDay ? "#FBF6EC" : "#111", border:`1px solid ${inputBorder}`, borderRadius:8, padding:"6px 10px", fontFamily:"Inter", fontSize:11, color:textPrimary, outline:"none" }} />
                </div>
              </div>
            ))}
          </div>

          <button onClick={handleSaveAll} disabled={saving || parsed.length===0} style={{ width:"100%", height:52, borderRadius:14, border:"none", cursor: saving ? "not-allowed" : "pointer", marginTop:16, background: saving ? (isDay ? "#D5CCB8" : "#2A2A2A") : `linear-gradient(135deg,${gold},#A8860C)`, color: saving ? textMuted : "#0A0A0A", fontFamily:"Inter", fontWeight:700, fontSize:15, display:"flex", alignItems:"center", justifyContent:"center", gap:8, boxShadow: saving ? "none" : `0 4px 20px ${gold}40`, transition:"all 0.2s ease" }}>
            {saving ? "Saving…" : (<><Check size={16}/> Save {parsed.length} Transaction{parsed.length!==1?"s":""}</>)}
          </button>
        </div>
      )}
    </BottomSheet>
  );
}
