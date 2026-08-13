import { useTheme } from "@/hooks/useTheme";

export function BrandedBackground() {
  const theme = useTheme();
  const isDay = theme.mode === "day";

  return (
    <div style={{ position: "fixed", inset: 0, zIndex: -1, overflow: "hidden" }}>
      <img
        key={isDay ? "day" : "night"}
        src={isDay ? "/miliki-day-bg.jpg" : "/miliki-night-bg.jpg"}
        alt=""
        style={{
          position: "absolute",
          inset: 0,
          width: "100%",
          height: "100%",
          objectFit: "cover",
          /* Smooth fade-in as the image loads */
          animation: "branded-bg-fade 0.6s ease-out both",
        }}
      />
      {/* Readability overlay */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          background: isDay ? "rgba(237,224,196,0.45)" : "rgba(0,0,0,0.65)",
          transition: "background 0.4s ease",
        }}
      />
      <style>{`
        @keyframes branded-bg-fade {
          from { opacity: 0; }
          to   { opacity: 1; }
        }
      `}</style>
    </div>
  );
}
