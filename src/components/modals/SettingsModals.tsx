import { useState, useEffect, type ReactNode } from "react";
import {
  Bell, TrendingUp, Activity, Star, Landmark,
  ShieldCheck, Lock, Eye, Trash2,
  Smartphone, Building2, BarChart2,
  BookOpen, Users, GraduationCap,
  MessageCircle, Mail,
} from "lucide-react";
import { BottomSheet, inputStyle, labelStyle, goldButton } from "./BottomSheet";
import { useProfile, useUpdateProfile, type NotificationPrefs } from "@/hooks/useMilikiData";
import { supabase } from "@/integrations/supabase/client";
import { notify } from "@/lib/notify";

/* ============== NOTIFICATIONS ============== */

const NOTIF_OPTIONS: { key: keyof NotificationPrefs; Icon: any; label: string; sub: string }[] = [
  { key: "goal_reminders", Icon: Bell, label: "Goal Reminders", sub: "Get reminded about your savings goals weekly" },
  { key: "wealth_tips", Icon: TrendingUp, label: "Wealth Tips", sub: "Daily financial wisdom to keep you motivated" },
  { key: "transaction_alerts", Icon: Activity, label: "Transaction Alerts", sub: "Notifications when income or expenses are logged" },
  { key: "miliki_updates", Icon: Star, label: "MILIKI Updates", sub: "New features and product announcements" },
  { key: "investment_alerts", Icon: Landmark, label: "Investment Alerts", sub: "When new investment partners go live on MILIKI" },
];

function Toggle({ on, onClick }: { on: boolean; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      style={{
        width: 42, height: 24, borderRadius: 999,
        background: on ? "linear-gradient(135deg, #D4AF37, #A8860C)" : "#333333",
        border: "none", position: "relative", cursor: "pointer", flexShrink: 0,
      }}
    >
      <span style={{
        position: "absolute", top: 2, left: on ? 20 : 2,
        width: 20, height: 20, borderRadius: "50%", background: "#FFFFFF",
        transition: "left 0.2s",
      }} />
    </button>
  );
}

export function NotificationsModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { data: profile } = useProfile();
  const update = useUpdateProfile();
  const [prefs, setPrefs] = useState<NotificationPrefs>({
    goal_reminders: true, wealth_tips: true, transaction_alerts: true,
    miliki_updates: true, investment_alerts: true,
  });

  useEffect(() => {
    if (profile?.notification_preferences && open) setPrefs(profile.notification_preferences);
  }, [profile, open]);

  const save = async () => {
    try {
      await update.mutateAsync({ notification_preferences: prefs } as any);
      notify.success("Notification preferences saved");
      onClose();
    } catch (e: any) {
      notify.warning(e.message ?? "Could not save preferences");
    }
  };

  return (
    <BottomSheet open={open} onClose={onClose} title="Notifications">
      <div style={{ paddingBottom: 40 }}>
        {NOTIF_OPTIONS.map((o, i) => (
          <div
            key={o.key}
            className="flex items-center justify-between"
            style={{ padding: "14px 0", borderBottom: i < NOTIF_OPTIONS.length - 1 ? "1px solid #1A1A1A" : "none", gap: 12 }}
          >
            <div className="flex items-start" style={{ gap: 12, flex: 1 }}>
              <o.Icon size={18} color="#D4AF37" style={{ marginTop: 2 }} />
              <div>
                <p style={{ fontFamily: "Inter", fontSize: 14, color: "#FFFFFF" }}>{o.label}</p>
                <p style={{ fontFamily: "Inter", fontSize: 11, color: "#555555", marginTop: 2 }}>{o.sub}</p>
              </div>
            </div>
            <Toggle on={prefs[o.key]} onClick={() => setPrefs((p) => ({ ...p, [o.key]: !p[o.key] }))} />
          </div>
        ))}
        <button onClick={save} disabled={update.isPending} style={{ ...goldButton, height: 48, marginTop: 20 }}>
          {update.isPending ? "Saving..." : "Save Preferences"}
        </button>
      </div>
    </BottomSheet>
  );
}

/* ============== SECURITY ============== */

export function SecurityModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [cur, setCur] = useState("");
  const [next, setNext] = useState("");
  const [confirm, setConfirm] = useState("");
  const [saving, setSaving] = useState(false);
  const [showDelete, setShowDelete] = useState(false);

  const updatePassword = async () => {
    if (next.length < 8) return notify.warning("New password must be at least 8 characters");
    if (next !== confirm) return notify.warning("Passwords do not match");
    setSaving(true);
    try {
      const { error } = await supabase.auth.updateUser({ password: next });
      if (error) throw error;
      notify.success("Password updated successfully");
      setCur(""); setNext(""); setConfirm("");
    } catch (e: any) {
      notify.warning(e.message ?? "Could not update password");
    } finally {
      setSaving(false);
    }
  };

  return (
    <BottomSheet open={open} onClose={onClose} title="Security & Privacy">
      <div style={{ paddingBottom: 40 }}>
        <p style={{ fontFamily: "Inter", fontSize: 10, color: "#A0A0A0", letterSpacing: 2, marginBottom: 12 }}>CHANGE PASSWORD</p>
        <div className="flex flex-col" style={{ gap: 12 }}>
          <div>
            <label style={labelStyle}>Current Password</label>
            <input style={inputStyle} type="password" value={cur} onChange={(e) => setCur(e.target.value)} />
          </div>
          <div>
            <label style={labelStyle}>New Password</label>
            <input style={inputStyle} type="password" value={next} onChange={(e) => setNext(e.target.value)} />
          </div>
          <div>
            <label style={labelStyle}>Confirm New Password</label>
            <input style={inputStyle} type="password" value={confirm} onChange={(e) => setConfirm(e.target.value)} />
          </div>
          <button onClick={updatePassword} disabled={saving} style={{ ...goldButton, height: 48 }}>
            {saving ? "Updating..." : "Update Password"}
          </button>
        </div>

        <div style={{ height: 1, background: "rgba(212,175,55,0.2)", margin: "24px 0" }} />

        <p style={{ fontFamily: "Inter", fontSize: 10, color: "#A0A0A0", letterSpacing: 2, marginBottom: 12 }}>DATA & PRIVACY</p>
        {[
          { Icon: ShieldCheck, text: "Your data is encrypted and stored securely" },
          { Icon: Lock, text: "MILIKI never sells your personal data" },
          { Icon: Eye, text: "You control what you share" },
        ].map((r) => (
          <div key={r.text} className="flex items-center" style={{ gap: 12, padding: "10px 0" }}>
            <r.Icon size={16} color="#D4AF37" />
            <span style={{ fontFamily: "Inter", fontSize: 13, color: "#FFFFFF" }}>{r.text}</span>
          </div>
        ))}

        <button
          onClick={() => setShowDelete(true)}
          className="flex items-center w-full"
          style={{ gap: 12, padding: "14px 0", marginTop: 8, background: "transparent", border: "none", borderTop: "1px solid #1A1A1A" }}
        >
          <Trash2 size={16} color="#EF4444" />
          <span style={{ fontFamily: "Inter", fontSize: 14, color: "#EF4444" }}>Delete My Account</span>
        </button>

        {showDelete && (
          <div onClick={() => setShowDelete(false)} style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.7)", zIndex: 200, display: "flex", alignItems: "center", justifyContent: "center", padding: 20 }}>
            <div onClick={(e) => e.stopPropagation()} style={{ background: "#111111", borderRadius: 16, padding: 24, maxWidth: 360, width: "100%", border: "1px solid rgba(239,68,68,0.3)" }}>
              <h3 className="font-display" style={{ fontSize: 18, color: "#FFFFFF", fontWeight: 700, marginBottom: 8 }}>Delete account?</h3>
              <p style={{ fontFamily: "Inter", fontSize: 13, color: "#A0A0A0", lineHeight: 1.5 }}>
                Are you sure? This will permanently delete all your data and cannot be undone.
              </p>
              <div className="flex" style={{ gap: 10, marginTop: 20 }}>
                <button onClick={() => setShowDelete(false)} style={{ flex: 1, height: 44, background: "transparent", border: "1px solid #D4AF37", color: "#D4AF37", fontFamily: "Inter", fontWeight: 700, fontSize: 13, borderRadius: 10 }}>
                  Cancel
                </button>
                <button
                  onClick={() => { notify.info("Contact support@vtecgroup.co.ke to delete your account"); setShowDelete(false); }}
                  style={{ flex: 1, height: 44, background: "#EF4444", border: "none", color: "#FFFFFF", fontFamily: "Inter", fontWeight: 700, fontSize: 13, borderRadius: 10 }}
                >
                  Delete Account
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </BottomSheet>
  );
}

/* ============== CONNECTED ACCOUNTS ============== */

const ACCOUNTS = [
  { Icon: Smartphone, color: "#22C55E", label: "M-Pesa", sub: "Auto-sync transactions" },
  { Icon: Building2, color: "#3B82F6", label: "Bank Account", sub: "Link your KCB, Equity, or Co-op" },
  { Icon: BarChart2, color: "#A884FF", label: "NSE Portfolio", sub: "Sync your stock holdings" },
];

export function ConnectedAccountsModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  return (
    <BottomSheet open={open} onClose={onClose} title="Connected Accounts">
      <div style={{ paddingBottom: 40 }}>
        <p style={{ fontFamily: "Inter", fontSize: 13, color: "#A0A0A0", marginBottom: 20, lineHeight: 1.5 }}>
          Link your financial accounts to automatically sync your data with MILIKI.
        </p>
        {ACCOUNTS.map((a) => (
          <div key={a.label} className="flex items-center justify-between" style={{ padding: "14px 0", borderBottom: "1px solid #1A1A1A" }}>
            <div className="flex items-start" style={{ gap: 12 }}>
              <a.Icon size={18} color={a.color} style={{ marginTop: 2 }} />
              <div>
                <p style={{ fontFamily: "Inter", fontSize: 14, color: "#FFFFFF", fontWeight: 700 }}>{a.label}</p>
                <p style={{ fontFamily: "Inter", fontSize: 11, color: "#555555", marginTop: 2 }}>{a.sub}</p>
              </div>
            </div>
            <span style={{ background: "rgba(212,175,55,0.1)", border: "1px solid rgba(212,175,55,0.3)", color: "#D4AF37", fontFamily: "Inter", fontSize: 9, fontWeight: 700, letterSpacing: 1, borderRadius: 999, padding: "3px 10px" }}>
              COMING SOON
            </span>
          </div>
        ))}
        <div className="flex items-center" style={{ gap: 8, marginTop: 20 }}>
          <ShieldCheck size={14} color="#555555" />
          <span style={{ fontFamily: "Inter", fontSize: 11, color: "#555555" }}>
            Bank-level encryption protects all connected account data.
          </span>
        </div>
      </div>
    </BottomSheet>
  );
}

/* ============== FINANCIAL EDUCATION ============== */

export function EducationModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  return (
    <BottomSheet open={open} onClose={onClose} title="Financial Education">
      <div style={{ paddingBottom: 40 }}>
        <div style={{ background: "linear-gradient(135deg, #1A1A0A, #0A0A0A)", border: "1px solid rgba(212,175,55,0.3)", borderRadius: 16, padding: 24, marginBottom: 20 }}>
          <span style={{ background: "rgba(212,175,55,0.15)", color: "#D4AF37", fontFamily: "Inter", fontSize: 10, fontWeight: 700, borderRadius: 999, padding: "3px 8px", letterSpacing: 1 }}>
            IMA
          </span>
          <h3 className="font-display" style={{ fontSize: 22, color: "#FFFFFF", fontWeight: 700, marginTop: 8 }}>InvestorMind Academy</h3>
          <p style={{ fontFamily: "Inter", fontSize: 13, color: "#A0A0A0", lineHeight: 1.6, marginTop: 8 }}>
            Kenya's premier financial literacy platform — built by VTEC Business Group to educate and empower the next generation of wealth builders.
          </p>
          <div className="flex flex-col" style={{ gap: 10, marginTop: 16 }}>
            {[
              { Icon: BookOpen, text: "Financial literacy courses for all levels" },
              { Icon: TrendingUp, text: "Investment strategies for the Kenyan market" },
              { Icon: Users, text: "Community of wealth builders across Kenya" },
            ].map((r) => (
              <div key={r.text} className="flex items-center" style={{ gap: 10 }}>
                <r.Icon size={16} color="#D4AF37" />
                <span style={{ fontFamily: "Inter", fontSize: 13, color: "#FFFFFF" }}>{r.text}</span>
              </div>
            ))}
          </div>
          <button
            onClick={() => window.open("https://vtecgroup.co.ke", "_blank")}
            style={{ ...goldButton, height: 48, marginTop: 16 }}
          >
            Visit InvestorMind Academy
          </button>
        </div>

        <div style={{ height: 1, background: "rgba(212,175,55,0.2)", margin: "20px 0" }} />

        <p style={{ fontFamily: "Inter", fontSize: 10, color: "#A0A0A0", letterSpacing: 2, marginBottom: 12 }}>COMING IN MILIKI PRO</p>
        {[
          { Icon: GraduationCap, text: "Free IMA course every quarter with Pro subscription" },
          { Icon: Star, text: "Exclusive wealth-building content for MILIKI members" },
        ].map((r) => (
          <div key={r.text} className="flex items-start" style={{ gap: 10, padding: "8px 0" }}>
            <r.Icon size={16} color="#D4AF37" style={{ marginTop: 2 }} />
            <span style={{ fontFamily: "Inter", fontSize: 13, color: "#FFFFFF", lineHeight: 1.5 }}>{r.text}</span>
          </div>
        ))}
      </div>
    </BottomSheet>
  );
}

/* ============== HELP & SUPPORT ============== */

function SocialCard({
  onClick, bg, border, circleBg, circleBorder, letter, label, handle, handleColor,
}: {
  onClick: () => void; bg: string; border: string; circleBg: string; circleBorder?: string;
  letter: string; label: string; handle: string; handleColor: string;
}) {
  return (
    <button
      onClick={onClick}
      className="flex flex-col items-center"
      style={{ background: bg, border, borderRadius: 12, padding: 14, cursor: "pointer", width: "100%" }}
    >
      <div className="flex items-center justify-center" style={{ width: 36, height: 36, borderRadius: "50%", background: circleBg, border: circleBorder, color: "#FFFFFF", fontFamily: "Inter", fontWeight: 700, fontSize: 14 }}>
        {letter}
      </div>
      <p style={{ fontFamily: "Inter", fontSize: 12, color: "#FFFFFF", fontWeight: 700, marginTop: 8 }}>{label}</p>
      <p style={{ fontFamily: "Inter", fontSize: 10, color: handleColor, marginTop: 2 }}>{handle}</p>
    </button>
  );
}

export function HelpModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  return (
    <BottomSheet open={open} onClose={onClose} title="Help & Support">
      <div style={{ paddingBottom: 80 }}>
        <p style={{ fontFamily: "Inter", fontSize: 13, color: "#A0A0A0", marginBottom: 20, lineHeight: 1.5 }}>
          We are here to help. Reach us through any of the channels below.
        </p>

        <button
          onClick={() => window.open("https://wa.me/254116644204", "_blank")}
          className="flex items-center w-full"
          style={{ gap: 14, background: "#1A2A1A", border: "1px solid rgba(37,211,102,0.3)", borderRadius: 14, padding: "16px 20px", marginBottom: 12, cursor: "pointer", textAlign: "left" }}
        >
          <div className="flex items-center justify-center" style={{ width: 40, height: 40, borderRadius: "50%", background: "#25D366", flexShrink: 0 }}>
            <MessageCircle size={20} color="#FFFFFF" />
          </div>
          <div>
            <p style={{ fontFamily: "Inter", fontSize: 14, color: "#FFFFFF", fontWeight: 700 }}>WhatsApp Support</p>
            <p style={{ fontFamily: "Inter", fontSize: 12, color: "#25D366", marginTop: 2 }}>+254 116 644 204</p>
            <p style={{ fontFamily: "Inter", fontSize: 11, color: "#555555", marginTop: 2 }}>Typically replies within 1 hour</p>
          </div>
        </button>

        <button
          onClick={() => window.open("mailto:support@vtecgroup.co.ke")}
          className="flex items-center w-full"
          style={{ gap: 14, background: "#1A1A2A", border: "1px solid rgba(66,133,244,0.3)", borderRadius: 14, padding: "16px 20px", marginBottom: 20, cursor: "pointer", textAlign: "left" }}
        >
          <div className="flex items-center justify-center" style={{ width: 40, height: 40, borderRadius: "50%", background: "#4285F4", flexShrink: 0 }}>
            <Mail size={20} color="#FFFFFF" />
          </div>
          <div>
            <p style={{ fontFamily: "Inter", fontSize: 14, color: "#FFFFFF", fontWeight: 700 }}>Email Support</p>
            <p style={{ fontFamily: "Inter", fontSize: 12, color: "#4285F4", marginTop: 2 }}>support@vtecgroup.co.ke</p>
            <p style={{ fontFamily: "Inter", fontSize: 11, color: "#555555", marginTop: 2 }}>Response within 24 hours</p>
          </div>
        </button>

        <p style={{ fontFamily: "Inter", fontSize: 10, color: "#A0A0A0", letterSpacing: 2, marginBottom: 16 }}>FOLLOW US</p>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
          <SocialCard
            onClick={() => window.open("https://facebook.com/VTECBusinessGroup", "_blank")}
            bg="#1A1F2E" border="1px solid rgba(24,119,242,0.3)"
            circleBg="#1877F2" letter="f" label="Facebook" handle="@VTECBusinessGroup" handleColor="#1877F2"
          />
          <SocialCard
            onClick={() => window.open("https://tiktok.com/@VTECBusinessGroup", "_blank")}
            bg="#1A1A1A" border="1px solid rgba(255,255,255,0.15)"
            circleBg="#000000" circleBorder="1px solid #FFFFFF" letter="Tt" label="TikTok" handle="@VTECBusinessGroup" handleColor="#A0A0A0"
          />
          <SocialCard
            onClick={() => window.open("https://instagram.com/VTECBusinessGroup", "_blank")}
            bg="#1A0F1A" border="1px solid rgba(225,48,108,0.3)"
            circleBg="linear-gradient(45deg, #f09433, #e6683c, #dc2743, #cc2366, #bc1888)"
            letter="In" label="Instagram" handle="@VTECBusinessGroup" handleColor="#E1306C"
          />
          <SocialCard
            onClick={() => window.open("https://linkedin.com/company/VTECBusinessGroup", "_blank")}
            bg="#0A1520" border="1px solid rgba(10,102,194,0.3)"
            circleBg="#0A66C2" letter="in" label="LinkedIn" handle="@VTECBusinessGroup" handleColor="#0A66C2"
          />
        </div>
      </div>
    </BottomSheet>
  );
}

/* ============== ABOUT ============== */

export function AboutModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  return (
    <BottomSheet open={open} onClose={onClose} title="About MILIKI">
      <div style={{ paddingBottom: 40 }}>
        <p style={{ fontFamily: "Inter", fontSize: 13, color: "#A0A0A0", lineHeight: 1.6 }}>
          MILIKI is a personal wealth tracking app built in Kenya by VTEC Business Group. We help you log, organize, and grow your money — with regulated investment partners coming soon.
        </p>
        <p style={{ fontFamily: "Inter", fontSize: 12, color: "#555555", marginTop: 16 }}>Version 1.0.0 · vtecgroup.co.ke</p>
      </div>
    </BottomSheet>
  );
}
