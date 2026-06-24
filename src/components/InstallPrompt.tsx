import { useEffect, useState } from "react";
import { X, Download, Share } from "lucide-react";

const DISMISS_KEY = "miliki_install_dismissed";

function isIos() {
  return /iphone|ipad|ipod/i.test(window.navigator.userAgent);
}

function isStandalone() {
  return (
    window.matchMedia("(display-mode: standalone)").matches ||
    (window.navigator as any).standalone === true
  );
}

export function InstallPrompt() {
  const [deferredEvent, setDeferredEvent] = useState<any>(null);
  const [visible, setVisible] = useState(false);
  const [showIosHelp, setShowIosHelp] = useState(false);

  useEffect(() => {
    if (isStandalone()) return;
    if (localStorage.getItem(DISMISS_KEY) === "true") return;

    if (isIos()) {
      setShowIosHelp(true);
      setVisible(true);
      return;
    }

    const handler = (e: Event) => {
      e.preventDefault();
      setDeferredEvent(e);
      setVisible(true);
    };

    window.addEventListener("beforeinstallprompt", handler);
    return () => window.removeEventListener("beforeinstallprompt", handler);
  }, []);

  const dismiss = () => {
    setVisible(false);
    localStorage.setItem(DISMISS_KEY, "true");
  };

  const install = async () => {
    if (!deferredEvent) return;
    deferredEvent.prompt();
    const { outcome } = await deferredEvent.userChoice;
    if (outcome === "accepted" || outcome === "dismissed") {
      setVisible(false);
      localStorage.setItem(DISMISS_KEY, "true");
    }
  };

  if (!visible) return null;

  return (
    <div
      style={{
        position: "fixed",
        bottom: 84,
        left: 16,
        right: 16,
        zIndex: 100,
        background: "linear-gradient(135deg, #1A1A1A, #0F0F0F)",
        border: "1px solid rgba(212,175,55,0.3)",
        borderRadius: 16,
        padding: "14px 14px 14px 16px",
        boxShadow: "0 8px 30px rgba(0,0,0,0.5)",
        display: "flex",
        alignItems: "center",
        gap: 12,
      }}
    >
      <div
        style={{
          width: 38,
          height: 38,
          borderRadius: 10,
          background: "linear-gradient(135deg, #D4AF37, #A8860C)",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          flexShrink: 0,
          fontFamily: "Inter",
          fontWeight: 700,
          fontSize: 15,
          color: "#0A0A0A",
        }}
      >
        M
      </div>

      <div style={{ flex: 1, minWidth: 0 }}>
        <p style={{ fontFamily: "Inter", fontSize: 13, fontWeight: 700, color: "#FFFFFF" }}>
          Install MILIKI
        </p>
        <p style={{ fontFamily: "Inter", fontSize: 11, color: "#A0A0A0", marginTop: 2, lineHeight: 1.4 }}>
          {showIosHelp
            ? "Tap Share, then \"Add to Home Screen\""
            : "Add to your home screen for the full app experience"}
        </p>
      </div>

      {showIosHelp ? (
        <div
          style={{
            width: 34,
            height: 34,
            borderRadius: "50%",
            background: "rgba(212,175,55,0.15)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            flexShrink: 0,
          }}
        >
          <Share size={16} color="#D4AF37" />
        </div>
      ) : (
        <button
          onClick={install}
          style={{
            background: "linear-gradient(135deg, #D4AF37, #A8860C)",
            border: "none",
            borderRadius: 10,
            padding: "8px 14px",
            display: "flex",
            alignItems: "center",
            gap: 6,
            cursor: "pointer",
            flexShrink: 0,
          }}
        >
          <Download size={14} color="#0A0A0A" />
          <span style={{ fontFamily: "Inter", fontSize: 12, fontWeight: 700, color: "#0A0A0A" }}>
            Install
          </span>
        </button>
      )}

      <button
        onClick={dismiss}
        aria-label="Dismiss"
        style={{
          background: "none",
          border: "none",
          cursor: "pointer",
          padding: 4,
          flexShrink: 0,
          display: "flex",
        }}
      >
        <X size={16} color="#6B6B6B" />
      </button>
    </div>
  );
}