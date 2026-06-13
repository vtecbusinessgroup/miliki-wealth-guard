import { useState } from "react";
import { BottomSheet, inputStyle, labelStyle, goldButton, PillRow } from "./BottomSheet";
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
          <label style={labelStyle}>Asset Name</label>
          <input
            type="text"
            placeholder="e.g. KCB Savings Account"
            value={name}
            onChange={(e) => setName(e.target.value)}
            style={inputStyle}
          />
        </div>
        <div>
          <label style={labelStyle}>Asset Type</label>
          <PillRow options={TYPES} value={assetType} onChange={setAssetType} />
        </div>
        <div>
          <label style={labelStyle}>Current Value (KES)</label>
          <input
            type="number"
            placeholder="0.00"
            value={current}
            onChange={(e) => setCurrent(e.target.value)}
            style={inputStyle}
          />
        </div>
        <div>
          <label style={labelStyle}>Purchase Value (KES, optional)</label>
          <input
            type="number"
            placeholder="0.00"
            value={purchase}
            onChange={(e) => setPurchase(e.target.value)}
            style={inputStyle}
          />
        </div>
        <div>
          <label style={labelStyle}>Notes (optional)</label>
          <input
            type="text"
            placeholder="e.g. Joint account"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            style={inputStyle}
          />
        </div>
        <button onClick={submit} disabled={add.isPending} style={goldButton}>
          {add.isPending ? "Saving..." : "Add to Portfolio"}
        </button>
      </div>
    </BottomSheet>
  );
}
