import { Fragment, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import {
  Camera, Shield, BarChart2, TrendingUp, TrendingDown, Target, PiggyBank,
  Bell, Lock, Smartphone, BookOpen, HelpCircle, Info, ChevronRight, LogOut, Crown,
  Sun, Moon, Palette,
} from "lucide-react";
import { BottomNav } from "./BottomNav";
import { supabase } from "@/integrations/supabase/client";
import { useProfile, useGoals, useTransactions } from "@/hooks/useMilikiData";
import { useRequireAuth } from "@/hooks/useRequireAuth";
import { notify } from "@/lib/notify";
import { EditProfileModal } from "./modals/EditProfileModal";
import {
  NotificationsModal, SecurityModal, ConnectedAccountsModal,
  EducationModal, HelpModal, AboutModal,
} from "./modals/SettingsModals";
import { BiometricEnroll } from "./auth/BiometricEnroll";
import { useThemeControl } from "@/hooks/ThemeContext";

const RANKS = [
  { name: "Starter" },
  { name: "Wealth Builder" },
  { name: "Investor" },
  { name: "Financial Free" },
];

type SettingKey = "notifications" | "security" | "connected" | "education" | "help" | "about";
type SettingItem = { icon: typeof Bell; label: string; badge?: string; to?: string; modal?: SettingKey };

const SETTINGS: SettingItem[] = [
  { icon: Crown,      label: "Subscription & Billing", to: "/subscription" },
  { icon: Bell,       label: "Notifications",          modal: "notifications" },
  { icon: Lock,       label: "Security & Privacy",     modal: "security" },
  { icon: Smartphone, label: "Connected Accounts",     modal: "connected" },
  { icon: BookOpen,   label: "Financial Education",    badge: "IMA", modal: "education" },
  { icon: HelpCircle, label: "Help & Support",         modal: "help" },
  { icon: Info,       label: "About MILIKI",           modal: "about" },
];

const fmt = (n: number) => "KES " + Math.round(n).toLocaleString("en-US");

function formatJoinDate(dateStr: string | null | undefined): string {
  if (!dateStr) return "2025";
  try {
    return new Date(dateStr).toLocaleString("en-US", { month: "long", year: "numeric" });
  } catch { return "2025"; }
}

// ── Theme toggle pill ─────────────────────────────────────────
function ThemeToggleRow() {
  const { override, setOverride, theme } = useThemeControl();
  const isDay   = override === "day"   || (override === "auto" && theme.mode === "day");
  const isNight = override === "night" || (override === "auto" && theme.mode === "night");
  const isAuto  = override === "auto";

  const options: { key: "day" | "night" | "auto"; Icon: typeof Sun; label: string }[] = [
    { key: "day",   Icon: Sun,     label: "Light" },
    { key: "auto",  Icon: Palette, label: "Auto"  },
    { key: "night", Icon: Moon,    label: "Dark"  },
  ];

  return (
    <div style={{
      padding: "14px 20px",
      borderBottom: "1px solid #1A1A1A",
    }}>
      {/* Row header */}
      <div className="flex items-center justify-between" style={{ marginBottom: 12 }}>
        <div className="flex items-center" style={{ gap: 12 }}>
          {theme.mode === "day"
            ? <Sun  size={16} color="#D4AF37" />
            : <Moon size={16} color="#D4AF37" />}
          <span style={{ fontFamily: "Inter", fontSize: 14, color: "#FFFFFF" }}>
            App Theme
          </span>
        </div>
        <span style={{
          fontFamily: "Inter", fontSize: 10, fontWeight: 700,
          color: "#D4AF37", background: "rgba(212,175,55,0.1)",
          border: "1px solid rgba(212,175,55,0.2)",
          borderRadius: 999, padding: "2px 8px", letterSpacing: 1,
        }}>
          {override === "auto" ? "AUTO" : override === "day" ? "LIGHT" : "DARK"}
        </span>
      </div>

      {/* 3-way segmented control */}
      <div style={{
        display: "flex", background: "#1A1A1A",
        border: "1px solid #2A2A2A", borderRadius: 12, padding: 3, gap: 3,
      }}>
        {options.map(({ key, Icon, label }) => {
          const active = override === key;
          return (
            <button
              key={key}
              onClick={() => setOverride(key)}
              style={{
                flex: 1, height: 36, borderRadius: 9,
                background: active
                  ? "linear-gradient(135deg, #D4AF37, #A8860C)"
                  : "transparent",
                border: "none",
                color: active ? "#0A0A0A" : "#666666",
                fontFamily: "Inter", fontSize: 12,
                fontWeight: active ? 700 : 500,
                cursor: "pointer",
                display: "flex", alignItems: "center",
                justifyContent: "center", gap: 5,
                transition: "background 0.2s ease, color 0.2s ease",
              }}
            >
              <Icon size={13} strokeWidth={active ? 2.5 : 1.75} />
              {label}
            </button>
          );
        })}
      </div>

      <p style={{
        fontFamily: "Inter", fontSize: 10, color: "#555",
        marginTop: 8, lineHeight: 1.5,
      }}>
        {override === "auto"
          ? "Switches automatically — Light 6 AM–6 PM, Dark overnight."
          : override === "day"
          ? "Light theme active across all screens."
          : "Dark theme active across all screens."}
      </p>
    </div>
  );
}

export function ProfileScreen() {
  useRequireAuth();
  const navigate = useNavigate();
  const { data: profile } = useProfile();
  const { data: goals = [] } = useGoals();
  const { data: txns = [] } = useTransactions();
  const [editOpen, setEditOpen] = useState(false);
  const [openModal, setOpenModal] = useState<SettingKey | null>(null);

  const fullName    = profile?.full_name || "Friend";
  const initial     = fullName[0]?.toUpperCase() ?? "M";
  const plan        = profile?.plan ?? "starter";
  const rank        = profile?.rank ?? "Starter";
  const streak      = profile?.streak ?? 0;
  const joinDate    = formatJoinDate(profile?.created_at);
  const activeGoals = goals.filter((g) => g.status === "active").length;
  const totalSaved  = goals.reduce((s, g) => s + Number(g.saved_amount), 0);
  const income      = txns.filter((t) => t.type === "income").reduce((s, t) => s + Number(t.amount), 0);
  const expense     = txns.filter((t) => t.type === "expense").reduce((s, t) => s + Number(t.amount), 0);

  const handleSignOut = async () => {
    await supabase.auth.signOut();
    notify.info("Signed out successfully");
    navigate({ to: "/auth" });
  };

  return (
    <div
      className="flex flex-col h-[100dvh] overflow-y-auto bg-background pb-20 animate-fade-in"
      style={{ paddingTop: 20 }}
    >
      <div className="px-5 pt-2">
        <p style={{ fontFamily: "Inter", fontSize: 10, color: "#A0A0A0", letterSpacing: 3 }}>
          YOUR ACCOUNT
        </p>
        <h1 className="font-display text-white" style={{ fontSize: 26, fontWeight: 700, marginTop: 2 }}>
          Profile
        </h1>
      </div>

      {/* ── Profile card ──────────────────────────────────── */}
      <div className="px-5" style={{ marginTop: 16 }}>
        <div
          className="flex flex-col items-center text-center"
          style={{
            background: "linear-gradient(135deg, #1A1A0A, #0A0A0A)",
            border: "1px solid rgba(212,175,55,0.3)",
            borderRadius: 20, padding: 24,
          }}
        >
          <div style={{ position: "relative", width: 72, height: 72 }}>
            <div
              className="flex items-center justify-center font-display text-white"
              style={{
                width: 72, height: 72, borderRadius: "50%",
                background: profile?.avatar_url
                  ? `url(${profile.avatar_url}) center/cover`
                  : "linear-gradient(135deg, #D4AF37, #A8860C)",
                fontSize: 28, fontWeight: 700,
              }}
            >
              {!profile?.avatar_url && initial}
            </div>
            <div
              className="flex items-center justify-center"
              style={{
                position: "absolute", bottom: 0, right: 0,
                width: 20, height: 20, borderRadius: "50%",
                background: "#D4AF37", border: "2px solid #0A0A0A",
              }}
            >
              <Camera size={10} color="#000000" />
            </div>
          </div>

          <h2 className="font-display text-white" style={{ fontSize: 20, fontWeight: 700, marginTop: 12 }}>
            {fullName}
          </h2>

          <span style={{
            display: "inline-block",
            background: "rgba(212,175,55,0.1)",
            border: "1px solid rgba(212,175,55,0.3)",
            borderRadius: 999, padding: "3px 12px",
            fontFamily: "Inter", fontSize: 10,
            color: "#D4AF37", letterSpacing: 1, marginTop: 6,
          }}>
            ✦ {plan.toUpperCase()} PLAN
          </span>

          <p style={{ fontFamily: "Inter", fontSize: 12, color: "#A0A0A0", marginTop: 4 }}>
            {rank} · Member since {joinDate}
          </p>

          <div className="flex items-center justify-between" style={{ width: "100%", marginTop: 20, gap: 8 }}>
            {[
              { label: "GOALS",  value: String(activeGoals) },
              { label: "STREAK", value: `${streak} days` },
              { label: "RANK",   value: rank },
            ].map((p, i, arr) => (
              <Fragment key={p.label}>
                <div style={{ flex: 1 }}>
                  <p style={{ fontFamily: "Inter", fontSize: 9, color: "#A0A0A0", letterSpacing: 2 }}>{p.label}</p>
                  <p style={{ fontFamily: "Inter", fontSize: 14, fontWeight: 700, color: "#FFFFFF", marginTop: 4 }}>{p.value}</p>
                </div>
                {i < arr.length - 1 && (
                  <div style={{ width: 1, height: 32, background: "rgba(212,175,55,0.25)" }} />
                )}
              </Fragment>
            ))}
          </div>

          <button
            onClick={() => setEditOpen(true)}
            style={{
              marginTop: 20,
              border: "1px solid #D4AF37", color: "#D4AF37",
              fontFamily: "Inter", fontSize: 12, fontWeight: 700,
              borderRadius: 8, padding: "8px 24px",
              background: "transparent", cursor: "pointer",
            }}
          >
            Edit Profile
          </button>
        </div>
      </div>

      {/* ── Rank card ─────────────────────────────────────── */}
      <div className="px-5" style={{ marginTop: 16 }}>
        <div style={{ background: "#111111", border: "1px solid rgba(212,175,55,0.2)", borderRadius: 16, padding: 20 }}>
          <div className="flex items-center" style={{ gap: 8 }}>
            <Shield size={18} color="#D4AF37" />
            <span style={{ fontFamily: "Inter", fontSize: 10, color: "#A0A0A0", letterSpacing: 2 }}>YOUR MILIKI RANK</span>
          </div>
          <p className="font-display" style={{ fontSize: 24, fontWeight: 700, color: "#D4AF37", marginTop: 12 }}>{rank}</p>
          <p style={{ fontFamily: "Inter", fontSize: 12, color: "#A0A0A0", lineHeight: 1.5, marginTop: 4 }}>
            Begin your wealth journey. Add your first goal to level up.
          </p>
          <div className="flex items-center justify-between" style={{ marginTop: 16 }}>
            <span style={{ fontFamily: "Inter", fontSize: 11, color: "#A0A0A0" }}>Progress to Wealth Builder</span>
            <span style={{ fontFamily: "Inter", fontSize: 11, color: "#A0A0A0" }}>{activeGoals} / 1 goals</span>
          </div>
          <div style={{ height: 6, background: "#2A2A2A", borderRadius: 999, marginTop: 8, overflow: "hidden" }}>
            <div style={{ width: `${Math.min(100, activeGoals * 100)}%`, height: "100%", background: "#D4AF37" }} />
          </div>
          <div className="flex flex-col" style={{ gap: 10, marginTop: 16 }}>
            {RANKS.map((r) => {
              const current = r.name === rank;
              return (
                <div key={r.name} className="flex items-center" style={{ gap: 10 }}>
                  <span style={{ width: 8, height: 8, borderRadius: "50%", background: current ? "#D4AF37" : "transparent", border: current ? "none" : "1px solid #333333" }} />
                  <span style={{ fontFamily: "Inter", fontSize: 12, color: current ? "#D4AF37" : "#555555", fontWeight: current ? 600 : 400 }}>{r.name}</span>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* ── Financial snapshot ────────────────────────────── */}
      <div className="px-5" style={{ marginTop: 16 }}>
        <div style={{ background: "#111111", border: "1px solid rgba(212,175,55,0.15)", borderRadius: 16, padding: 20 }}>
          <div className="flex items-center" style={{ gap: 8 }}>
            <BarChart2 size={16} color="#D4AF37" />
            <span style={{ fontFamily: "Inter", fontSize: 10, color: "#A0A0A0", letterSpacing: 2 }}>FINANCIAL SNAPSHOT</span>
          </div>
          {[
            { Icon: TrendingUp,   color: "#22C55E", label: "Total Income Logged",    value: fmt(income) },
            { Icon: TrendingDown, color: "#EF4444", label: "Total Expenses Logged",  value: fmt(expense) },
            { Icon: Target,       color: "#D4AF37", label: "Active Goals",           value: String(activeGoals) },
            { Icon: PiggyBank,    color: "#D4AF37", label: "Total Saved",            value: fmt(totalSaved) },
          ].map((r, i, arr) => (
            <div key={r.label} className="flex items-center justify-between" style={{ padding: "12px 0", borderBottom: i < arr.length - 1 ? "1px solid #1A1A1A" : "none" }}>
              <div className="flex items-center" style={{ gap: 10 }}>
                <r.Icon size={16} color={r.color} />
                <span style={{ fontFamily: "Inter", fontSize: 13, color: "#FFFFFF" }}>{r.label}</span>
              </div>
              <span style={{ fontFamily: "Inter", fontSize: 13, fontWeight: 700, color: "#FFFFFF" }}>{r.value}</span>
            </div>
          ))}
        </div>
      </div>

      {/* ── Biometric ──────────────────────────────────────── */}
      <div className="px-5" style={{ marginTop: 16 }}>
        <BiometricEnroll />
      </div>

      {/* ── Settings ───────────────────────────────────────── */}
      <div className="px-5" style={{ marginTop: 24 }}>
        <p style={{ fontFamily: "Inter", fontSize: 10, color: "#A0A0A0", letterSpacing: 3, marginBottom: 8 }}>
          SETTINGS
        </p>
        <div style={{ background: "#111111", borderRadius: 16, overflow: "hidden" }}>

          {/* ── Theme toggle — sits at the top of Settings ── */}
          <ThemeToggleRow />

          {/* ── Rest of settings items ── */}
          {SETTINGS.map((item, i) => (
            <button
              key={item.label}
              onClick={() =>
                item.to
                  ? navigate({ to: item.to })
                  : item.modal
                  ? setOpenModal(item.modal)
                  : null
              }
              className="flex items-center justify-between w-full"
              style={{
                padding: "16px 20px",
                borderBottom: i < SETTINGS.length - 1 ? "1px solid #1A1A1A" : "none",
                background: "transparent", cursor: "pointer",
              }}
            >
              <div className="flex items-center" style={{ gap: 12 }}>
                <item.icon size={16} color="#D4AF37" />
                <span style={{ fontFamily: "Inter", fontSize: 14, color: "#FFFFFF" }}>{item.label}</span>
              </div>
              {item.badge ? (
                <span style={{ background: "rgba(212,175,55,0.15)", color: "#D4AF37", fontFamily: "Inter", fontSize: 10, fontWeight: 700, borderRadius: 999, padding: "3px 8px", letterSpacing: 1 }}>
                  {item.badge}
                </span>
              ) : (
                <ChevronRight size={14} color="#555555" />
              )}
            </button>
          ))}
        </div>
      </div>

      {/* ── Sign out ───────────────────────────────────────── */}
      <div className="px-5" style={{ marginTop: 24 }}>
        <p style={{ fontFamily: "Inter", fontSize: 10, color: "#EF4444", letterSpacing: 3, marginBottom: 8 }}>ACCOUNT</p>
        <div style={{ background: "#111111", borderRadius: 16, overflow: "hidden" }}>
          <button
            onClick={handleSignOut}
            className="flex items-center w-full"
            style={{ padding: "16px 20px", gap: 12, background: "transparent", cursor: "pointer" }}
          >
            <LogOut size={16} color="#EF4444" />
            <span style={{ fontFamily: "Inter", fontSize: 14, color: "#EF4444" }}>Sign Out</span>
          </button>
        </div>
      </div>

      {/* ── Footer ─────────────────────────────────────────── */}
      <div className="flex flex-col items-center text-center" style={{ marginTop: 24, paddingBottom: 4 }}>
        <div className="flex items-center justify-center" style={{ gap: 14 }}>
          <div style={{ width: 40, height: 40, borderRadius: "50%", overflow: "hidden", flexShrink: 0, border: "1px solid rgba(212,175,55,0.3)" }}>
            <img src="/miliki-icon-512.png" alt="MILIKI" style={{ width: "100%", height: "100%", objectFit: "cover" }} />
          </div>
          <div style={{ width: 1, height: 28, background: "rgba(212,175,55,0.25)" }} />
          <div style={{ width: 40, height: 40, borderRadius: "50%", overflow: "hidden", flexShrink: 0, border: "1px solid rgba(212,175,55,0.3)" }}>
            <img src="/vtec-icon-512.png" alt="VTEC Business Group" style={{ width: "100%", height: "100%", objectFit: "cover" }} />
          </div>
        </div>
        <p style={{ fontFamily: "Inter", fontSize: 11, color: "#555555", marginTop: 10 }}>MILIKI by VTEC Business Group</p>
        <p style={{ fontFamily: "Inter", fontSize: 10, color: "#333333", marginTop: 2 }}>Version 1.0.0 · vtecgroup.co.ke</p>
      </div>

      <EditProfileModal open={editOpen} onClose={() => setEditOpen(false)} />
      <NotificationsModal open={openModal === "notifications"} onClose={() => setOpenModal(null)} />
      <SecurityModal open={openModal === "security"} onClose={() => setOpenModal(null)} />
      <ConnectedAccountsModal open={openModal === "connected"} onClose={() => setOpenModal(null)} />
      <EducationModal open={openModal === "education"} onClose={() => setOpenModal(null)} />
      <HelpModal open={openModal === "help"} onClose={() => setOpenModal(null)} />
      <AboutModal open={openModal === "about"} onClose={() => setOpenModal(null)} />

      <BottomNav />
    </div>
  );
}
