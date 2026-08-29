/**
 * VTECCommunityModal.tsx
 * ──────────────────────────────────────────────────────────────
 * VTEC Community screen for the MILIKI app.
 * Shows 5 community arms, live member counts from Supabase,
 * and lets users join (saves record + opens WhatsApp group).
 *
 * HOW TO ADD TO YOUR PROJECT
 * 1. Paste this entire block at the bottom of SettingsModals.tsx
 *    (after the last existing export).
 * 2. Follow the ProfileScreen.tsx diff in the integration guide.
 *
 * PUBLIC FOLDER — save each logo PNG here:
 *   /public/community/vtec-community-hub.png
 *   /public/community/investormind-academy.png
 *   /public/community/miliki-money-club.png
 *   /public/community/vtec-founders-circle.png
 *   /public/community/vtec-opportunities.png
 */

import { useState, useEffect } from "react";
import {
  Globe, GraduationCap, Crown, Rocket, Briefcase,
  Users, CheckCircle, ExternalLink,
} from "lucide-react";
import { BottomSheet } from "./BottomSheet";
import { supabase } from "@/integrations/supabase/client";
import { useProfile } from "@/hooks/useMilikiData";
import { notify } from "@/lib/notify";
import { useTheme } from "@/hooks/useTheme";

// ── Brand tokens ───────────────────────────────────────────────
const BRAND_GOLD  = "#D4AF37";
const BRAND_GREEN = "#16A34A";

// ── Community definitions ──────────────────────────────────────
interface CommunityDef {
  slug:        string;
  name:        string;
  tagline:     string;
  tags:        string[];
  desc:        string;
  whatsapp:    string;
  accent:      string;   // button / top-bar color
  accentText:  string;   // text on accent fill
  Icon:        React.ComponentType<{ size?: number; color?: string }>;
  logoPath:    string;   // path under /public
}

const COMMUNITIES: CommunityDef[] = [
  {
    slug:       "hub",
    name:       "VTEC Community Hub",
    tagline:    "Where visionaries connect.",
    tags:       ["Networking", "Collaboration", "Ideas"],
    desc:       "The central network connecting members across the VTEC ecosystem — the gateway to every community initiative.",
    whatsapp:   "https://chat.whatsapp.com/GGgxZQpPZ7CJHrLda2RUxq",
    accent:     "#1E40AF",
    accentText: "#FFFFFF",
    Icon:       Globe,
    logoPath:   "/community/vtec-community-hub.png",
  },
  {
    slug:       "investormind-academy",
    name:       "InvestorMind Academy",
    tagline:    "Learn · Invest · Grow · Together",
    tags:       ["Financial Intelligence", "Investing", "Education"],
    desc:       "Develop the knowledge and thinking needed to make better investment decisions in modern Africa.",
    whatsapp:   "https://chat.whatsapp.com/EYgwWE9iEKN0O5buMTuMS2",
    accent:     BRAND_GREEN,
    accentText: "#FFFFFF",
    Icon:       GraduationCap,
    logoPath:   "/community/investormind-academy.png",
  },
  {
    slug:       "miliki-money-club",
    name:       "MILIKI Money Club",
    tagline:    "Budget Better · Invest Together · Build Wealth",
    tags:       ["Budgeting", "Savings", "Wealth Habits"],
    desc:       "Small habits, bigger wealth. Build sustainable financial habits and grow your money together with the community.",
    whatsapp:   "https://chat.whatsapp.com/KhXdVV8BRpCCfc9wKKc6mr",
    accent:     BRAND_GOLD,
    accentText: "#0A0A0A",
    Icon:       Crown,
    logoPath:   "/community/miliki-money-club.png",
  },
  {
    slug:       "founders-circle",
    name:       "VTEC Founders Circle",
    tagline:    "Build · Lead · Innovate · Impact",
    tags:       ["Entrepreneurship", "Innovation", "Leadership"],
    desc:       "Africa's next generation of builders. Develop ideas, businesses, and leadership that creates lasting value.",
    whatsapp:   "https://chat.whatsapp.com/BmO8BZjHgE3CqHHlLoyquZ",
    accent:     "#10B981",
    accentText: "#FFFFFF",
    Icon:       Rocket,
    logoPath:   "/community/vtec-founders-circle.png",
  },
  {
    slug:       "opportunities",
    name:       "VTEC Opportunities",
    tagline:    "Opportunities don't happen. Prepared people do.",
    tags:       ["Jobs", "Scholarships", "Grants", "Partnerships"],
    desc:       "Where opportunity meets preparation. Discover jobs, scholarships, grants, partnerships and competitions.",
    whatsapp:   "https://chat.whatsapp.com/LZIFu8gVal5Bs6XBqY98IT",
    accent:     "#F59E0B",
    accentText: "#0A0A0A",
    Icon:       Briefcase,
    logoPath:   "/community/vtec-opportunities.png",
  },
];

const PILLARS = [
  { label: "GROW",     color: "#4ADE80", bg: "rgba(22,163,74,0.15)",  border: "rgba(22,163,74,0.4)"  },
  { label: "CONNECT",  color: "#60A5FA", bg: "rgba(30,64,175,0.15)",  border: "rgba(30,64,175,0.4)"  },
  { label: "EMPOWER",  color: BRAND_GOLD, bg: "rgba(212,175,55,0.12)", border: "rgba(212,175,55,0.4)" },
  { label: "INNOVATE", color: "#A78BFA", bg: "rgba(139,92,246,0.15)", border: "rgba(139,92,246,0.4)" },
];

// ── Component ──────────────────────────────────────────────────
export function VTECCommunityModal({
  open,
  onClose,
}: {
  open:    boolean;
  onClose: () => void;
}) {
  const { data: profile } = useProfile();
  const th    = useTheme();
  const isDay = th.mode === "day";

  const [joinedSlugs,  setJoinedSlugs]  = useState<Set<string>>(new Set());
  const [memberCounts, setMemberCounts] = useState<Record<string, number>>({});
  const [loadingSlug,  setLoadingSlug]  = useState<string | null>(null);
  const [fetching,     setFetching]     = useState(false);

  // Fetch joined state + member counts when modal opens
  useEffect(() => {
    if (!open) return;
    void fetchData();
  }, [open]);

  async function fetchData() {
    setFetching(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();

      const { data: rows } = await supabase
        .from("community_members")
        .select("community_slug, miliki_id");

      if (rows) {
        // Aggregate member counts
        const counts: Record<string, number> = {};
        rows.forEach((r) => {
          counts[r.community_slug] = (counts[r.community_slug] ?? 0) + 1;
        });
        setMemberCounts(counts);

        // User's own joins
        if (user) {
          const mine = new Set(
            rows
              .filter((r) => r.miliki_id === user.id)
              .map((r) => r.community_slug),
          );
          setJoinedSlugs(mine);
        }
      }
    } catch (e) {
      console.error("[VTEC Community] fetchData error:", e);
    } finally {
      setFetching(false);
    }
  }

  async function handleJoin(c: CommunityDef) {
    setLoadingSlug(c.slug);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        notify.warning("Sign in to join the community.");
        return;
      }

      await supabase.from("community_members").upsert(
        {
          miliki_id:      user.id,
          user_name:      profile?.full_name ?? "",
          email:          profile?.email ?? user.email ?? "",
          community_slug: c.slug,
        },
        { onConflict: "miliki_id,community_slug" },
      );

      setJoinedSlugs((prev) => new Set([...prev, c.slug]));
      setMemberCounts((prev) => ({
        ...prev,
        [c.slug]: (prev[c.slug] ?? 0) + 1,
      }));

      notify.success(`You've joined ${c.name}! Opening WhatsApp…`);
      window.open(c.whatsapp, "_blank");
    } catch (e: any) {
      notify.warning(e?.message ?? "Could not join community.");
    } finally {
      setLoadingSlug(null);
    }
  }

  // ── Theme-adaptive tokens ────────────────────────────────────
  const cardBg      = isDay ? "#FFFFFF" : "#111111";
  const heroBg      = isDay ? "#EFF6FF" : "#060E22";
  const divider     = isDay ? "rgba(139,105,20,0.14)" : "#1A1A1A";
  const descColor   = isDay ? "#5C4A1E" : "rgba(255,255,255,0.42)";
  const countColor  = isDay ? "#7A6030" : "#A0A0A0";
  const sectionLbl  = isDay ? "#8B7355" : "#A0A0A0";
  const textPrimary = th.textPrimary;

  // ── Render ───────────────────────────────────────────────────
  return (
    <BottomSheet open={open} onClose={onClose} title="VTEC Community">
      <div style={{ paddingBottom: 40 }}>

        {/* ── Hero card ──────────────────────────────────── */}
        <div style={{
          background: heroBg,
          border: `1px solid rgba(22,163,74,0.25)`,
          borderRadius: 16, padding: 16, marginBottom: 20,
        }}>
          <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 12 }}>
            <div style={{
              width: 52, height: 52, borderRadius: 14, flexShrink: 0,
              background: isDay ? "#DBEAFE" : "#0D1B3D",
              border: `1px solid rgba(22,163,74,0.4)`,
              display: "flex", alignItems: "center", justifyContent: "center",
            }}>
              <Globe size={24} color={BRAND_GREEN} />
            </div>
            <div>
              <p style={{ fontFamily: "Inter", fontSize: 16, fontWeight: 700, color: textPrimary, lineHeight: 1.2 }}>
                VTEC <span style={{ color: BRAND_GREEN }}>Community</span>
              </p>
              <p style={{ fontFamily: "Inter", fontSize: 9, color: BRAND_GOLD, letterSpacing: 1.5, marginTop: 2 }}>
                BUILDING AFRICA'S DIGITAL ECONOMY
              </p>
            </div>
          </div>

          <p style={{ fontFamily: "Inter", fontSize: 12, color: descColor, lineHeight: 1.65, marginBottom: 14 }}>
            An ecosystem for builders, entrepreneurs, investors, students and innovators.
            Connect, learn, build and grow together across Africa.
          </p>

          {/* Pillars */}
          <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
            {PILLARS.map((p) => (
              <span key={p.label} style={{
                fontFamily: "Inter", fontSize: 9, fontWeight: 700,
                color: p.color, background: p.bg, border: `1px solid ${p.border}`,
                borderRadius: 99, padding: "4px 10px", letterSpacing: 0.8,
              }}>
                ● {p.label}
              </span>
            ))}
          </div>
        </div>

        {/* ── Section header ─────────────────────────────── */}
        <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 12 }}>
          <p style={{ fontFamily: "Inter", fontSize: 9, color: sectionLbl, letterSpacing: 2.5, fontWeight: 700, whiteSpace: "nowrap" }}>
            OUR ECOSYSTEM
          </p>
          <div style={{ flex: 1, height: 1, background: divider }} />
          <p style={{ fontFamily: "Inter", fontSize: 9, color: "#555", whiteSpace: "nowrap" }}>
            5 communities
          </p>
        </div>

        {/* ── Community cards ────────────────────────────── */}
        {COMMUNITIES.map((c) => {
          const isJoined      = joinedSlugs.has(c.slug);
          const count         = memberCounts[c.slug] ?? 0;
          const isJoiningThis = loadingSlug === c.slug;

          return (
            <div key={c.slug} style={{
              background: cardBg,
              borderRadius: 16, overflow: "hidden",
              border: `1px solid ${divider}`,
              marginBottom: 12,
            }}>
              {/* Accent top stripe */}
              <div style={{ height: 3, background: c.accent }} />

              <div style={{ padding: "14px 16px" }}>
                {/* Logo + info row */}
                <div style={{ display: "flex", alignItems: "flex-start", gap: 12, marginBottom: 10 }}>
                  {/* Logo — tries image, falls back to lucide icon */}
                  <div style={{
                    width: 50, height: 50, borderRadius: 13, flexShrink: 0,
                    background: isDay ? `${c.accent}18` : "#1A1A1A",
                    border: `1px solid ${c.accent}44`,
                    display: "flex", alignItems: "center", justifyContent: "center",
                    overflow: "hidden",
                  }}>
                    <img
                      src={c.logoPath}
                      alt={c.name}
                      style={{ width: "100%", height: "100%", objectFit: "cover" }}
                      onError={(e) => {
                        const img = e.target as HTMLImageElement;
                        img.style.display = "none";
                        const fallback = img.nextElementSibling as HTMLElement | null;
                        if (fallback) fallback.style.display = "flex";
                      }}
                    />
                    {/* Icon fallback (hidden until image fails) */}
                    <div style={{ display: "none", alignItems: "center", justifyContent: "center", width: "100%", height: "100%" }}>
                      <c.Icon size={22} color={c.accent} />
                    </div>
                  </div>

                  <div style={{ flex: 1, minWidth: 0 }}>
                    <p style={{ fontFamily: "Inter", fontSize: 13, fontWeight: 700, color: textPrimary, marginBottom: 2, lineHeight: 1.3 }}>
                      {c.name}
                    </p>
                    <p style={{ fontFamily: "Inter", fontSize: 10.5, color: countColor, marginBottom: 7, lineHeight: 1.4 }}>
                      {c.tagline}
                    </p>
                    {/* Tags */}
                    <div style={{ display: "flex", gap: 4, flexWrap: "wrap" }}>
                      {c.tags.map((t) => (
                        <span key={t} style={{
                          fontFamily: "Inter", fontSize: 9, fontWeight: 600,
                          color: c.accent, background: `${c.accent}18`,
                          borderRadius: 99, padding: "2px 7px",
                        }}>
                          {t}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Description */}
                <p style={{ fontFamily: "Inter", fontSize: 11, color: descColor, lineHeight: 1.65, marginBottom: 12 }}>
                  {c.desc}
                </p>

                {/* Divider */}
                <div style={{ height: 1, background: divider, marginBottom: 12 }} />

                {/* Footer: member count + join button */}
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                    <Users size={14} color={countColor} />
                    <span style={{ fontFamily: "Inter", fontSize: 11, color: countColor }}>
                      {fetching ? "—" : `${count.toLocaleString()} member${count !== 1 ? "s" : ""}`}
                    </span>
                  </div>

                  {isJoined ? (
                    <div style={{
                      display: "flex", alignItems: "center", gap: 5,
                      fontFamily: "Inter", fontSize: 11, fontWeight: 700, color: BRAND_GREEN,
                      background: "rgba(22,163,74,0.12)", border: "1px solid rgba(22,163,74,0.35)",
                      borderRadius: 9, padding: "7px 12px",
                    }}>
                      <CheckCircle size={13} color={BRAND_GREEN} />
                      Joined
                    </div>
                  ) : (
                    <button
                      onClick={() => handleJoin(c)}
                      disabled={isJoiningThis}
                      style={{
                        display: "flex", alignItems: "center", gap: 6,
                        fontFamily: "Inter", fontSize: 11, fontWeight: 700,
                        color: c.accentText, background: c.accent,
                        border: "none", borderRadius: 9, padding: "7px 14px",
                        cursor: isJoiningThis ? "wait" : "pointer",
                        opacity: isJoiningThis ? 0.7 : 1,
                        transition: "opacity 0.15s",
                      }}
                    >
                      <ExternalLink size={12} color={c.accentText} />
                      {isJoiningThis ? "Joining…" : "Join"}
                    </button>
                  )}
                </div>
              </div>
            </div>
          );
        })}

        {/* ── Footer note ────────────────────────────────── */}
        <div style={{
          background: "rgba(212,175,55,0.06)",
          border: "1px solid rgba(212,175,55,0.15)",
          borderRadius: 12, padding: "12px 14px",
          display: "flex", gap: 8, marginTop: 4,
        }}>
          <Globe size={13} color={BRAND_GOLD} style={{ marginTop: 1, flexShrink: 0 }} />
          <p style={{ fontFamily: "Inter", fontSize: 11, color: countColor, lineHeight: 1.55 }}>
            VTEC Community is an initiative of VTEC Business Group.
            Join our WhatsApp groups to connect with builders across Africa.
          </p>
        </div>

      </div>
    </BottomSheet>
  );
}
