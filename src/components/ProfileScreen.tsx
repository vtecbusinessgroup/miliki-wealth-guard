import { Fragment } from "react";
import { useNavigate } from "@tanstack/react-router";
import { toast } from "sonner";
import {
  Camera,
  Shield,
  BarChart2,
  TrendingUp,
  TrendingDown,
  Target,
  PiggyBank,
  Bell,
  Lock,
  Smartphone,
  BookOpen,
  HelpCircle,
  Info,
  ChevronRight,
  LogOut,
  Crown,
} from "lucide-react";
import { BottomNav } from "./BottomNav";

const RANKS = [
  { name: "Starter", current: true },
  { name: "Wealth Builder", current: false },
  { name: "Investor", current: false },
  { name: "Financial Free", current: false },
];

type SettingItem = {
  icon: typeof Bell;
  label: string;
  badge?: string;
  to?: string;
};

const SETTINGS: SettingItem[] = [
  { icon: Crown, label: "Subscription & Billing", to: "/subscription" },
  { icon: Bell, label: "Notifications" },
  { icon: Lock, label: "Security & Privacy" },
  { icon: Smartphone, label: "Connected Accounts" },
  { icon: BookOpen, label: "Financial Education", badge: "IMA" },
  { icon: HelpCircle, label: "Help & Support" },
  { icon: Info, label: "About MILIKI" },
];

function Header() {
  return (
    <div className="px-5 pt-2">
      <p style={{ fontFamily: "Inter", fontSize: 10, color: "#A0A0A0", letterSpacing: 3 }}>
        YOUR ACCOUNT
      </p>
      <h1 className="font-display text-white" style={{ fontSize: 26, fontWeight: 700, marginTop: 2 }}>
        Profile
      </h1>
    </div>
  );
}

function HeroCard() {
  return (
    <div className="px-5" style={{ marginTop: 16 }}>
      <div
        className="flex flex-col items-center text-center"
        style={{
          background: "linear-gradient(135deg, #1A1A0A, #0A0A0A)",
          border: "1px solid rgba(212,175,55,0.3)",
          borderRadius: 20,
          padding: 24,
        }}
      >
        <div style={{ position: "relative", width: 72, height: 72 }}>
          <div
            className="flex items-center justify-center font-display text-white"
            style={{
              width: 72,
              height: 72,
              borderRadius: "50%",
              background: "linear-gradient(135deg, #D4AF37, #A8860C)",
              fontSize: 28,
              fontWeight: 700,
            }}
          >
            K
          </div>
          <div
            className="flex items-center justify-center"
            style={{
              position: "absolute",
              bottom: 0,
              right: 0,
              width: 20,
              height: 20,
              borderRadius: "50%",
              background: "#D4AF37",
              border: "2px solid #0A0A0A",
            }}
          >
            <Camera size={10} color="#000000" />
          </div>
        </div>

        <h2
          className="font-display text-white"
          style={{ fontSize: 20, fontWeight: 700, marginTop: 12 }}
        >
          Kevin Inyangala
        </h2>
        <span
          style={{
            display: "inline-block",
            background: "rgba(212,175,55,0.1)",
            border: "1px solid rgba(212,175,55,0.3)",
            borderRadius: 999,
            padding: "3px 12px",
            fontFamily: "Inter",
            fontSize: 10,
            color: "#D4AF37",
            letterSpacing: 1,
            marginTop: 6,
          }}
        >
          ✦ BETA TESTER
        </span>
        <p style={{ fontFamily: "Inter", fontSize: 12, color: "#A0A0A0", marginTop: 4 }}>
          Wealth Builder · Since 2025
        </p>

        <div
          className="flex items-center justify-between"
          style={{ width: "100%", marginTop: 20, gap: 8 }}
        >
          {[
            { label: "GOALS", value: "0" },
            { label: "STREAK", value: "0 days" },
            { label: "RANK", value: "Starter" },
          ].map((p, i, arr) => (
            <Fragment key={p.label}>
              <div style={{ flex: 1 }}>
                <p style={{ fontFamily: "Inter", fontSize: 9, color: "#A0A0A0", letterSpacing: 2 }}>
                  {p.label}
                </p>
                <p style={{ fontFamily: "Inter", fontSize: 14, fontWeight: 700, color: "#FFFFFF", marginTop: 4 }}>
                  {p.value}
                </p>
              </div>
              {i < arr.length - 1 && (
                <div style={{ width: 1, height: 32, background: "rgba(212,175,55,0.25)" }} />
              )}
            </Fragment>
          ))}
        </div>

        <button
          onClick={() => toast("✦ Profile Editing — Coming in Version 2")}
          style={{
            marginTop: 20,
            border: "1px solid #D4AF37",
            color: "#D4AF37",
            fontFamily: "Inter",
            fontSize: 12,
            fontWeight: 700,
            borderRadius: 8,
            padding: "8px 24px",
            background: "transparent",
          }}
        >
          Edit Profile
        </button>
      </div>
    </div>
  );
}

function RankCard() {
  return (
    <div className="px-5" style={{ marginTop: 16 }}>
      <div
        style={{
          background: "#111111",
          border: "1px solid rgba(212,175,55,0.2)",
          borderRadius: 16,
          padding: 20,
        }}
      >
        <div className="flex items-center" style={{ gap: 8 }}>
          <Shield size={18} color="#D4AF37" />
          <span style={{ fontFamily: "Inter", fontSize: 10, color: "#A0A0A0", letterSpacing: 2 }}>
            YOUR MILIKI RANK
          </span>
        </div>
        <p className="font-display" style={{ fontSize: 24, fontWeight: 700, color: "#D4AF37", marginTop: 12 }}>
          Starter
        </p>
        <p style={{ fontFamily: "Inter", fontSize: 12, color: "#A0A0A0", lineHeight: 1.5, marginTop: 4 }}>
          Begin your wealth journey. Add your first goal to level up.
        </p>

        <div className="flex items-center justify-between" style={{ marginTop: 16 }}>
          <span style={{ fontFamily: "Inter", fontSize: 11, color: "#A0A0A0" }}>
            Progress to Wealth Builder
          </span>
          <span style={{ fontFamily: "Inter", fontSize: 11, color: "#A0A0A0" }}>0 / 1 goals</span>
        </div>
        <div style={{ height: 6, background: "#2A2A2A", borderRadius: 999, marginTop: 8, overflow: "hidden" }}>
          <div style={{ width: "0%", height: "100%", background: "#D4AF37" }} />
        </div>

        <div className="flex flex-col" style={{ gap: 10, marginTop: 16 }}>
          {RANKS.map((r) => (
            <div key={r.name} className="flex items-center" style={{ gap: 10 }}>
              <span
                style={{
                  width: 8,
                  height: 8,
                  borderRadius: "50%",
                  background: r.current ? "#D4AF37" : "transparent",
                  border: r.current ? "none" : "1px solid #333333",
                  display: "inline-block",
                }}
              />
              <span
                style={{
                  fontFamily: "Inter",
                  fontSize: 12,
                  color: r.current ? "#D4AF37" : "#555555",
                  fontWeight: r.current ? 600 : 400,
                }}
              >
                {r.name}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function SnapshotCard() {
  const rows = [
    { Icon: TrendingUp, color: "#22C55E", label: "Total Income Logged", value: "KES 0" },
    { Icon: TrendingDown, color: "#EF4444", label: "Total Expenses Logged", value: "KES 0" },
    { Icon: Target, color: "#D4AF37", label: "Active Goals", value: "0" },
    { Icon: PiggyBank, color: "#D4AF37", label: "Total Saved", value: "KES 0" },
  ];
  return (
    <div className="px-5" style={{ marginTop: 16 }}>
      <div
        style={{
          background: "#111111",
          border: "1px solid rgba(212,175,55,0.15)",
          borderRadius: 16,
          padding: 20,
        }}
      >
        <div className="flex items-center" style={{ gap: 8 }}>
          <BarChart2 size={16} color="#D4AF37" />
          <span style={{ fontFamily: "Inter", fontSize: 10, color: "#A0A0A0", letterSpacing: 2 }}>
            FINANCIAL SNAPSHOT
          </span>
        </div>
        <div style={{ marginTop: 4 }}>
          {rows.map((r, i) => (
            <div
              key={r.label}
              className="flex items-center justify-between"
              style={{
                padding: "12px 0",
                borderBottom: i < rows.length - 1 ? "1px solid #1A1A1A" : "none",
              }}
            >
              <div className="flex items-center" style={{ gap: 10 }}>
                <r.Icon size={16} color={r.color} />
                <span style={{ fontFamily: "Inter", fontSize: 13, color: "#FFFFFF" }}>
                  {r.label}
                </span>
              </div>
              <span style={{ fontFamily: "Inter", fontSize: 13, fontWeight: 700, color: "#FFFFFF" }}>
                {r.value}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function SettingsMenu() {
  const navigate = useNavigate();
  return (
    <div className="px-5" style={{ marginTop: 24 }}>
      <p
        style={{
          fontFamily: "Inter",
          fontSize: 10,
          color: "#A0A0A0",
          letterSpacing: 3,
          marginBottom: 8,
        }}
      >
        SETTINGS
      </p>
      <div style={{ background: "#111111", borderRadius: 16, overflow: "hidden" }}>
        {SETTINGS.map((item, i) => (
          <button
            key={item.label}
            onClick={() => (item.to ? navigate({ to: item.to }) : toast("✦ Feature — Coming in Version 2"))}
            className="flex items-center justify-between w-full"
            style={{
              padding: "16px 20px",
              borderBottom: i < SETTINGS.length - 1 ? "1px solid #1A1A1A" : "none",
              background: "transparent",
            }}
          >
            <div className="flex items-center" style={{ gap: 12 }}>
              <item.icon size={16} color="#D4AF37" />
              <span style={{ fontFamily: "Inter", fontSize: 14, color: "#FFFFFF" }}>
                {item.label}
              </span>
            </div>
            {item.badge ? (
              <span
                style={{
                  background: "rgba(212,175,55,0.15)",
                  color: "#D4AF37",
                  fontFamily: "Inter",
                  fontSize: 10,
                  fontWeight: 700,
                  borderRadius: 999,
                  padding: "3px 8px",
                  letterSpacing: 1,
                }}
              >
                {item.badge}
              </span>
            ) : (
              <ChevronRight size={14} color="#555555" />
            )}
          </button>
        ))}
      </div>
    </div>
  );
}

function DangerZone() {
  return (
    <div className="px-5" style={{ marginTop: 24 }}>
      <p
        style={{
          fontFamily: "Inter",
          fontSize: 10,
          color: "#EF4444",
          letterSpacing: 3,
          marginBottom: 8,
        }}
      >
        ACCOUNT
      </p>
      <div style={{ background: "#111111", borderRadius: 16, overflow: "hidden" }}>
        <button
          onClick={() => toast("✦ Sign Out — Coming in Version 2")}
          className="flex items-center w-full"
          style={{ padding: "16px 20px", gap: 12, background: "transparent" }}
        >
          <LogOut size={16} color="#EF4444" />
          <span style={{ fontFamily: "Inter", fontSize: 14, color: "#EF4444" }}>
            Sign Out
          </span>
        </button>
      </div>
    </div>
  );
}

function Footer() {
  return (
    <div className="flex flex-col items-center text-center" style={{ marginTop: 24 }}>
      <Crown size={16} color="#D4AF37" style={{ opacity: 0.5 }} />
      <p style={{ fontFamily: "Inter", fontSize: 11, color: "#555555", marginTop: 4 }}>
        MILIKI by VTEC Business Group
      </p>
      <p style={{ fontFamily: "Inter", fontSize: 10, color: "#333333", marginTop: 2 }}>
        Version 1.0.0 · vtecgroup.co.ke
      </p>
    </div>
  );
}

export function ProfileScreen() {
  return (
    <div
      className="flex flex-col h-[100dvh] overflow-y-auto bg-background pb-20 animate-fade-in"
      style={{ paddingTop: 20 }}
    >
      <Header />
      <HeroCard />
      <RankCard />
      <SnapshotCard />
      <SettingsMenu />
      <DangerZone />
      <Footer />
      <BottomNav />
    </div>
  );
}
