/**
 * VTECCommunityModal.tsx  — v2
 * Full-screen VTEC Community page.
 *
 * Design language  : VTEC Business Group dark-navy brand palette
 * Layout           : position:fixed inset:0 z-index:99999  (covers everything)
 * Support button   : hidden via VTECCommunityContext while page is open
 * Supabase         : reads/writes community_members for member counts + joins
 */

import { useState, useEffect } from "react";
import {
  Globe, GraduationCap, Crown, Rocket, Briefcase,
  Users, CheckCircle, ArrowLeft, ExternalLink,
  TrendingUp, Lightbulb, Sparkles,
} from "lucide-react";
import { supabase }          from "@/integrations/supabase/client";
import { useProfile }        from "@/hooks/useMilikiData";
import { notify }            from "@/lib/notify";
import { useVTECCommunity }  from "@/lib/vtecCommunityState";

// ─── VTEC Brand Palette ──────────────────────────────────────────────────────
const BG          = "#050D1A";
const NAVY        = "#0D1B3D";
const BLUE        = "#1E40AF";
const GREEN       = "#16A34A";
const GOLD        = "#D4AF37";
const TEXT        = "#F8FAFC";
const MUTED       = "#94A3B8";
const CARD_BORDER = "rgba(30,64,175,0.22)";

// ─── Community definitions ───────────────────────────────────────────────────
interface Community {
  slug:       string;
  name:       string;
  tagline:    string;
  tags:       string[];
  desc:       string;
  mission:    string;
  whatsapp:   string;
  accent:     string;
  accentText: string;
  Icon:       React.ComponentType<{ size?: number; color?: string }>;
  logoPath:   string;
}

const COMMUNITIES: Community[] = [
  {
    slug:       "hub",
    name:       "VTEC Community Hub",
    tagline:    "Where Visionaries Connect.",
    tags:       ["Networking", "Collaboration", "Ideas"],
    desc:       "The connective layer of the entire VTEC ecosystem. The Hub is a shared space where builders, entrepreneurs, investors, students and innovators interact across disciplines — a place where conversations move freely, relationships form organically and ideas begin to take shape before finding their home across VTEC's five specialized communities.",
    mission:    "CONNECT → LEARN → BUILD → DISCOVER → GROW",
    whatsapp:   "https://chat.whatsapp.com/GGgxZQpPZ7CJHrLda2RUxq",
    accent:     BLUE,
    accentText: "#FFFFFF",
    Icon:       Globe,
    logoPath:   "/community/vtec-community-hub.png",
  },
  {
    slug:       "investormind-academy",
    name:       "InvestorMind Academy",
    tagline:    "Learn · Invest · Grow · Together",
    tags:       ["Financial Intelligence", "Investing", "Education"],
    desc:       "Financial intelligence for modern Africa. IMA goes beyond surface-level money conversation — developing the analytical frameworks, investment reasoning and financial discipline required for long-term wealth creation. Members build a deeper understanding of money, markets and the decisions that shape financial futures across the continent.",
    mission:    "Develop the mind. Build the wealth.",
    whatsapp:   "https://chat.whatsapp.com/EYgwWE9iEKN0O5buMTuMS2",
    accent:     GREEN,
    accentText: "#FFFFFF",
    Icon:       GraduationCap,
    logoPath:   "/community/investormind-academy.png",
  },
  {
    slug:       "miliki-money-club",
    name:       "MILIKI Money Club",
    tagline:    "Budget Better · Invest Together · Build Wealth",
    tags:       ["Budgeting", "Savings", "Wealth Habits"],
    desc:       "Where knowledge becomes sustainable habit. The Money Club is built on a fundamental truth: wealth is not only created through major financial decisions — it is also shaped by small habits repeated consistently over time. Members develop practical personal finance skills, strengthen their relationship with money and build the financial discipline that compounds into real, lasting wealth.",
    mission:    "Small habits. Bigger wealth. Together.",
    whatsapp:   "https://chat.whatsapp.com/KhXdVV8BRpCCfc9wKKc6mr",
    accent:     GOLD,
    accentText: "#0A0A0A",
    Icon:       Crown,
    logoPath:   "/community/miliki-money-club.png",
  },
  {
    slug:       "founders-circle",
    name:       "VTEC Founders Circle",
    tagline:    "Build · Lead · Innovate · Impact",
    tags:       ["Entrepreneurship", "Innovation", "Leadership"],
    desc:       "Africa's next generation of builders. The Founders Circle brings together entrepreneurs, innovators and ambitious builders developing ideas, companies and leadership capacity across the continent. The emphasis extends well beyond starting businesses — it is about developing the thinking, networks and capabilities required to build organizations that create lasting economic and social value.",
    mission:    "Build the companies Africa needs.",
    whatsapp:   "https://chat.whatsapp.com/BmO8BZjHgE3CqHHlLoyquZ",
    accent:     "#10B981",
    accentText: "#FFFFFF",
    Icon:       Rocket,
    logoPath:   "/community/vtec-founders-circle.png",
  },
  {
    slug:       "opportunities",
    name:       "VTEC Opportunities",
    tagline:    "Opportunities Don't Happen. Prepared People Do.",
    tags:       ["Jobs", "Scholarships", "Grants", "Partnerships"],
    desc:       "Where opportunity meets preparation. VTEC Opportunities is the ecosystem's discovery layer — connecting members with careers, partnerships, scholarships, grants, competitions and investment opportunities aligned to their ambitions. The underlying conviction is simple: opportunity only becomes valuable when people are prepared enough to recognize and act on it.",
    mission:    "Where preparation meets its reward.",
    whatsapp:   "https://chat.whatsapp.com/LZIFu8gVal5Bs6XBqY98IT",
    accent:     "#F59E0B",
    accentText: "#0A0A0A",
    Icon:       Briefcase,
    logoPath:   "/community/vtec-opportunities.png",
  },
];

const PILLARS = [
  { label: "GROW",     color: "#4ADE80", bg: "rgba(22,163,74,0.15)",  border: "rgba(22,163,74,0.4)",  Icon: TrendingUp },
  { label: "CONNECT",  color: "#60A5FA", bg: "rgba(30,64,175,0.15)",  border: "rgba(30,64,175,0.4)",  Icon: Globe      },
  { label: "EMPOWER",  color: GOLD,      bg: "rgba(212,175,55,0.12)", border: "rgba(212,175,55,0.4)", Icon: Lightbulb  },
  { label: "INNOVATE", color: "#A78BFA", bg: "rgba(139,92,246,0.15)", border: "rgba(139,92,246,0.4)", Icon: Sparkles   },
];

// ─── Component ───────────────────────────────────────────────────────────────
export function VTECCommunityModal({
  open,
  onClose,
}: {
  open:    boolean;
  onClose: () => void;
}) {
  const { data: profile }               = useProfile();
  const { setIsOpen }                   = useVTECCommunity();
  const [joinedSlugs,  setJoinedSlugs]  = useState<Set<string>>(new Set());
  const [memberCounts, setMemberCounts] = useState<Record<string, number>>({});
  const [loadingSlug,  setLoadingSlug]  = useState<string | null>(null);
  const [fetching,     setFetching]     = useState(false);

  // Tell root shell to unmount <SupportChatButton>
  useEffect(() => {
    setIsOpen(open);
    return () => setIsOpen(false);
  }, [open, setIsOpen]);

  // Prevent body scroll + kick off data fetch
  useEffect(() => {
    if (!open) { document.body.style.overflow = ""; return; }
    document.body.style.overflow = "hidden";
    void fetchData();
    return () => { document.body.style.overflow = ""; };
  }, [open]);

  async function fetchData() {
    setFetching(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      const { data: rows }     = await supabase
        .from("community_members")
        .select("community_slug, miliki_id");

      if (rows) {
        const counts: Record<string, number> = {};
        rows.forEach((r) => { counts[r.community_slug] = (counts[r.community_slug] ?? 0) + 1; });
        setMemberCounts(counts);
        if (user) {
          setJoinedSlugs(new Set(
            rows.filter((r) => r.miliki_id === user.id).map((r) => r.community_slug),
          ));
        }
      }
    } catch (e) {
      console.error("[VTEC Community] fetchData:", e);
    } finally {
      setFetching(false);
    }
  }

  async function handleJoin(c: Community) {
    setLoadingSlug(c.slug);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) { notify.warning("Sign in to join the community."); return; }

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
      setMemberCounts((prev) => ({ ...prev, [c.slug]: (prev[c.slug] ?? 0) + 1 }));
      notify.success(`Welcome to ${c.name}!`);
      setTimeout(() => window.open(c.whatsapp, "_blank"), 400);
    } catch (e: any) {
      notify.warning(e?.message ?? "Could not join. Please try again.");
    } finally {
      setLoadingSlug(null);
    }
  }

  if (!open) return null;

  return (
    <>
      <style>{`
        @keyframes vtec-in {
          from { opacity: 0; transform: translateY(16px); }
          to   { opacity: 1; transform: translateY(0);    }
        }
      `}</style>

      <div style={{
        position:  "fixed",
        inset:     0,
        zIndex:    99999,
        background: BG,
        overflowY: "auto",
        overflowX: "hidden",
        WebkitOverflowScrolling: "touch" as any,
        animation: "vtec-in 0.28s cubic-bezier(0.22,1,0.36,1) both",
      }}>

        {/* Sticky header */}
        <div style={{
          position:   "sticky",
          top:        0,
          zIndex:     10,
          background: `linear-gradient(180deg,${BG} 80%,transparent)`,
          padding:    "52px 20px 14px",
        }}>
          <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
            <button
              onClick={onClose}
              style={{
                width: 40, height: 40, borderRadius: "50%", flexShrink: 0,
                background: "rgba(30,64,175,0.15)", border: `1px solid ${CARD_BORDER}`,
                display: "flex", alignItems: "center", justifyContent: "center",
                cursor: "pointer",
              }}
            >
              <ArrowLeft size={18} color={TEXT} />
            </button>
            <div>
              <p style={{ fontFamily: "Inter,sans-serif", fontSize: 18, fontWeight: 800, color: TEXT, lineHeight: 1.1 }}>
                VTEC <span style={{ color: GREEN }}>Community</span>
              </p>
              <p style={{ fontFamily: "Inter,sans-serif", fontSize: 9, color: GOLD, letterSpacing: 2.5, marginTop: 2 }}>
                BUILDING AFRICA'S DIGITAL ECONOMY
              </p>
            </div>
          </div>
        </div>

        {/* Body */}
        <div style={{ padding: "8px 20px 72px" }}>

          {/* Hero */}
          <div style={{
            background:   "linear-gradient(145deg,#0D1B3D,#0A1628)",
            border:       "1px solid rgba(22,163,74,0.28)",
            borderRadius: 20,
            padding:      20,
            marginBottom: 28,
            position:     "relative",
            overflow:     "hidden",
          }}>
            <div style={{
              position: "absolute", top: 0, left: 0, right: 0, height: 3,
              background: `linear-gradient(90deg,${BLUE} 0%,${GREEN} 40%,${GOLD} 70%,#A78BFA 100%)`,
            }} />

            <div style={{ display: "flex", alignItems: "center", gap: 14, marginBottom: 14, marginTop: 6 }}>
              <div style={{
                width: 58, height: 58, borderRadius: 16, flexShrink: 0,
                background: "rgba(30,64,175,0.12)", border: "1.5px solid rgba(22,163,74,0.35)",
                display: "flex", alignItems: "center", justifyContent: "center", overflow: "hidden",
              }}>
                <img
                  src="/community/vtec-community-hub.png"
                  alt="VTEC Community"
                  style={{ width: "100%", height: "100%", objectFit: "cover" }}
                  onError={(e) => {
                    const img = e.target as HTMLImageElement;
                    img.style.display = "none";
                    const fb = img.nextElementSibling as HTMLElement | null;
                    if (fb) fb.style.display = "flex";
                  }}
                />
                <div style={{ display: "none", alignItems: "center", justifyContent: "center", width: "100%", height: "100%" }}>
                  <Globe size={28} color={GREEN} />
                </div>
              </div>
              <div>
                <p style={{ fontFamily: "Inter,sans-serif", fontSize: 22, fontWeight: 900, color: TEXT, lineHeight: 1.1 }}>
                  VTEC <span style={{ color: GREEN }}>Community</span>
                </p>
                <p style={{ fontFamily: "Inter,sans-serif", fontSize: 9, color: GOLD, letterSpacing: 2.5, marginTop: 5 }}>
                  BUILDING AFRICA'S DIGITAL ECONOMY
                </p>
              </div>
            </div>

            <p style={{ fontFamily: "Inter,sans-serif", fontSize: 13, color: MUTED, lineHeight: 1.75, marginBottom: 18 }}>
              A connected ecosystem for builders, entrepreneurs, investors, students and innovators across Africa.
              One network. Five specialized communities. A shared ambition to grow, connect, empower and innovate together.
            </p>

            <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
              {PILLARS.map((p) => (
                <span key={p.label} style={{
                  fontFamily: "Inter,sans-serif", fontSize: 9, fontWeight: 700,
                  color: p.color, background: p.bg, border: `1px solid ${p.border}`,
                  borderRadius: 99, padding: "5px 12px", letterSpacing: 1,
                }}>
                  ● {p.label}
                </span>
              ))}
            </div>
          </div>

          {/* Section header */}
          <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 18 }}>
            <p style={{ fontFamily: "Inter,sans-serif", fontSize: 9, color: GOLD, letterSpacing: 3, fontWeight: 700, whiteSpace: "nowrap" }}>
              OUR ECOSYSTEM
            </p>
            <div style={{ flex: 1, height: 1, background: "rgba(212,175,55,0.2)" }} />
            <p style={{ fontFamily: "Inter,sans-serif", fontSize: 9, color: MUTED, whiteSpace: "nowrap" }}>
              5 communities
            </p>
          </div>

          {/* Cards */}
          {COMMUNITIES.map((c) => {
            const isJoined      = joinedSlugs.has(c.slug);
            const count         = memberCounts[c.slug] ?? 0;
            const isJoiningThis = loadingSlug === c.slug;

            return (
              <div key={c.slug} style={{
                background:   `linear-gradient(145deg,${NAVY},#0A1628)`,
                borderRadius: 18,
                overflow:     "hidden",
                border:       `1px solid ${CARD_BORDER}`,
                marginBottom: 16,
              }}>
                <div style={{ height: 3, background: `linear-gradient(90deg,${c.accent},${c.accent}77)` }} />

                <div style={{ padding: "16px 18px" }}>
                  <div style={{ display: "flex", alignItems: "flex-start", gap: 14, marginBottom: 12 }}>
                    <div style={{
                      width: 56, height: 56, borderRadius: 14, flexShrink: 0,
                      background: `${c.accent}14`, border: `1.5px solid ${c.accent}44`,
                      display: "flex", alignItems: "center", justifyContent: "center", overflow: "hidden",
                    }}>
                      <img
                        src={c.logoPath} alt={c.name}
                        style={{ width: "100%", height: "100%", objectFit: "cover" }}
                        onError={(e) => {
                          const img = e.target as HTMLImageElement;
                          img.style.display = "none";
                          const fb = img.nextElementSibling as HTMLElement | null;
                          if (fb) fb.style.display = "flex";
                        }}
                      />
                      <div style={{ display: "none", alignItems: "center", justifyContent: "center", width: "100%", height: "100%" }}>
                        <c.Icon size={24} color={c.accent} />
                      </div>
                    </div>

                    <div style={{ flex: 1, minWidth: 0 }}>
                      <p style={{ fontFamily: "Inter,sans-serif", fontSize: 14, fontWeight: 800, color: TEXT, marginBottom: 3, lineHeight: 1.2 }}>
                        {c.name}
                      </p>
                      <p style={{ fontFamily: "Inter,sans-serif", fontSize: 10, color: c.accent, fontWeight: 600, marginBottom: 8 }}>
                        {c.tagline}
                      </p>
                      <div style={{ display: "flex", gap: 4, flexWrap: "wrap" }}>
                        {c.tags.map((t) => (
                          <span key={t} style={{
                            fontFamily: "Inter,sans-serif", fontSize: 9, fontWeight: 600,
                            color: c.accent, background: `${c.accent}14`,
                            border: `1px solid ${c.accent}33`,
                            borderRadius: 99, padding: "3px 8px",
                          }}>
                            {t}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>

                  <p style={{ fontFamily: "Inter,sans-serif", fontSize: 12.5, color: MUTED, lineHeight: 1.75, marginBottom: 12 }}>
                    {c.desc}
                  </p>

                  <div style={{
                    background: `${c.accent}08`, border: `1px solid ${c.accent}22`,
                    borderLeft: `3px solid ${c.accent}`, borderRadius: 10,
                    padding: "9px 13px", marginBottom: 14,
                  }}>
                    <p style={{ fontFamily: "Inter,sans-serif", fontSize: 10, color: c.accent, fontWeight: 700, letterSpacing: 0.5 }}>
                      {c.mission}
                    </p>
                  </div>

                  <div style={{ height: 1, background: CARD_BORDER, marginBottom: 14 }} />

                  <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                      <Users size={13} color={MUTED} />
                      <span style={{ fontFamily: "Inter,sans-serif", fontSize: 11, color: MUTED }}>
                        {fetching ? "—" : `${count.toLocaleString()} member${count !== 1 ? "s" : ""}`}
                      </span>
                    </div>

                    {isJoined ? (
                      <div style={{
                        display: "flex", alignItems: "center", gap: 6,
                        fontFamily: "Inter,sans-serif", fontSize: 11, fontWeight: 700,
                        color: GREEN, background: "rgba(22,163,74,0.12)",
                        border: "1px solid rgba(22,163,74,0.3)",
                        borderRadius: 9, padding: "8px 14px",
                      }}>
                        <CheckCircle size={13} color={GREEN} />
                        Joined
                      </div>
                    ) : (
                      <button
                        onClick={() => handleJoin(c)}
                        disabled={isJoiningThis}
                        style={{
                          display: "flex", alignItems: "center", gap: 7,
                          fontFamily: "Inter,sans-serif", fontSize: 11, fontWeight: 700,
                          color: c.accentText, background: c.accent,
                          border: "none", borderRadius: 9, padding: "8px 16px",
                          cursor: isJoiningThis ? "wait" : "pointer",
                          opacity: isJoiningThis ? 0.7 : 1,
                          transition: "opacity 0.15s",
                        }}
                      >
                        <ExternalLink size={12} color={c.accentText} />
                        {isJoiningThis ? "Joining…" : "Join on WhatsApp"}
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}

          {/* Footer */}
          <div style={{
            background: "rgba(30,64,175,0.07)", border: `1px solid ${CARD_BORDER}`,
            borderRadius: 16, padding: "18px 20px", marginTop: 4,
            display: "flex", gap: 14, alignItems: "flex-start",
          }}>
            <div style={{
              width: 36, height: 36, borderRadius: 10, flexShrink: 0,
              background: "rgba(30,64,175,0.15)", border: `1px solid ${CARD_BORDER}`,
              display: "flex", alignItems: "center", justifyContent: "center",
            }}>
              <Globe size={17} color={GREEN} />
            </div>
            <div>
              <p style={{ fontFamily: "Inter,sans-serif", fontSize: 12, color: TEXT, fontWeight: 700, marginBottom: 5 }}>
                Building Africa's Digital Economy Together
              </p>
              <p style={{ fontFamily: "Inter,sans-serif", fontSize: 11, color: MUTED, lineHeight: 1.65 }}>
                VTEC Community is an initiative of VTEC Business Group — a connected ecosystem supporting the builders,
                entrepreneurs, investors and innovators shaping Africa's next chapter.
              </p>
              <p style={{ fontFamily: "Inter,sans-serif", fontSize: 10, color: GOLD, marginTop: 10, fontWeight: 600 }}>
                vtecgroup.co.ke
              </p>
            </div>
          </div>

        </div>
      </div>
    </>
  );
}
