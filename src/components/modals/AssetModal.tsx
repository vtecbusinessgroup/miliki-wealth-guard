import { useState } from "react";
import { BottomSheet, inputStyle, labelStyle, goldButton } from "./BottomSheet";
import { useTheme } from "@/hooks/useTheme";
import { useAddAsset } from "@/hooks/useMilikiData";
import { notify } from "@/lib/notify";

const TYPES = ["Savings", "Stocks", "Sacco", "T-Bills", "Other"];

export function AssetModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [name, setName] = useState("");
  const [assetType, setAssetType] = useState(TYPES[0]);
  const [current, setCurrent] = useState("");
  const [purchase, setPurchase] = useState("");
  const [notes, setNotes] = useState("");
  const add = useAddAsset();
  const theme = useTheme();
  const isDay = theme.mode === "day";
  const label = { ...labelStyle, color: theme.textPrimary, fontWeight: 700 };
  const field = { ...inputStyle, background: isDay ? "#FBF6E9" : "#1A1A1A", color: theme.textPrimary, border: `1px solid ${isDay ? "rgba(168,134,12,0.35)" : "#2A2A2A"}` };

  const submit = async () => {
    if (!name.trim()) return notify.warning("Enter an asset name");
    const cv = Number(current);
    if (!cv || cv <= 0) return notify.warning("Enter a valid current value");
    try {
      await add.mutateAsync({
        name: name.trim(),
        asset_type: assetType,
        current_value: cv,
        purchase_value: purchase ? Number(purchase) : null,
        notes: notes.trim() || null,
      });
      onClose();
      setName("");
      setCurrent("");
      setPurchase("");
      setNotes("");
      notify.success("Asset added to portfolio");
    } catch (e: any) {
      notify.warning(e.message ?? "Could not save");
    }
  };

  return (
    <BottomSheet open={open} onClose={onClose} title="Add Asset">
      <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
        <div>
          <label style={label}>Asset Name</label>
          <input
            type="text"
            placeholder="e.g. KCB Savings Account"
            value={name}
            onChange={(e) => setName(e.target.value)}
            style={field}
          />
        </div>
        <div>
          <label style={label}>Asset Type</label>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
            {TYPES.map((t) => (
              <button key={t} type="button" onClick={() => setAssetType(t)} style={{ borderRadius: 999, padding: "8px 16px", fontFamily: "Inter", fontSize: 12, fontWeight: 700, cursor: "pointer", border: "1px solid rgba(168,134,12,0.35)", background: assetType === t ? "linear-gradient(135deg, #D4AF37, #A8860C)" : "transparent", color: assetType === t ? "#0A0A0A" : theme.textMuted }}>
                {t}
              </button>
            ))}
          </div>
        </div>
        <div>
          <label style={label}>Current Value (KES)</label>
          <input
            type="number"
            placeholder="0.00"
            value={current}
            onChange={(e) => setCurrent(e.target.value)}
            style={field}
          />
        </div>
        <div>
          <label style={label}>Purchase Value (KES, optional)</label>
          <input
            type="number"
            placeholder="0.00"
            value={purchase}
            onChange={(e) => setPurchase(e.target.value)}
            style={field}
          />
        </div>
        <div>
          <label style={label}>Notes (optional)</label>
          <input
            type="text"
            placeholder="e.g. Joint account"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            style={field}
          />
        </div>
        <button onClick={submit} disabled={add.isPending} style={goldButton}>
          {add.isPending ? "Saving..." : "Add to Portfolio"}
        </button>
      </div>
    </BottomSheet>
  );
}
