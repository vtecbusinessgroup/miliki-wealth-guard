import { useState, useEffect } from "react";
import { Download, ArrowUpCircle } from "lucide-react";
import { APP_VERSION } from "@/lib/version";
import { Capacitor } from "@capacitor/core";

export function UpdatePromptModal() {
  const [updateAvailable, setUpdateAvailable] = useState(false);
  const [latestVersion, setLatestVersion] = useState("");
  const [isDownloading, setIsDownloading] = useState(false);

  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return;

    async function checkForUpdate() {
      try {
        const res = await fetch(`https://app.vtecgroup.co.ke/version.json?t=${Date.now()}`);
        if (!res.ok) return;

        const data = await res.json();
        const remoteVersion = data.version;

        if (remoteVersion && remoteVersion !== APP_VERSION) {
          setLatestVersion(remoteVersion);
          setUpdateAvailable(true);
        }
      } catch (err) {
        console.warn("Could not check for app updates:", err);
      }
    }

    checkForUpdate();
  }, []);

  if (!updateAvailable) return null;

  const downloadUrl = "https://release-assets.githubusercontent.com/github-production-release-asset/1264472098/a1f435c4-2314-41b5-9a0f-3f9df12238d0?sp=r&sv=2018-11-09&sr=b&spr=https&se=2026-08-22T07%3A27%3A57Z&rscd=attachment%3B+filename%3Dmiliki.apk&rsct=application%2Fvnd.android.package-archive&skoid=96c2d410-5711-43a1-aedd-ab1947aa7ab0&sktid=398a6654-997b-47e9-b12b-9515b896b4de&skt=2026-08-22T06%3A27%3A34Z&ske=2026-08-22T07%3A27%3A57Z&sks=b&skv=2018-11-09&sig=FTMxh%2FGtLU90dBlfNxkDJtcFFbrjF3AQi9Gh8CgVdaw%3D&jwt=eyJ0eXAiOiJKV1QiLCJhbGciOiJIUzI1NiJ9.eyJpc3MiOiJnaXRodWIuY29tIiwiYXVkIjoicmVsZWFzZS1hc3NldHMuZ2l0aHVidXNlcmNvbnRlbnQuY29tIiwia2V5Ijoia2V5MSIsImV4cCI6MTc4NzM4MTg1NCwibmJmIjoxNzg3MzgwMDU0LCJwYXRoIjoicmVsZWFzZWFzc2V0cHJvZHVjdGlvbi5ibG9iLmNvcmUud2luZG93cy5uZXQifQ.gQa02nrEePeWpMM7Z9vnEupGLb0EtxilI-4z5sDIY5c";

  const handleUpdate = (e: React.MouseEvent) => {
    e.preventDefault();
    if (isDownloading) return;
    
    setIsDownloading(true);
    
    // Background XHR download to prevent breaking out of the native app context
    const xhr = new XMLHttpRequest();
    xhr.open('GET', downloadUrl, true);
    xhr.responseType = 'blob';

    xhr.onload = () => {
      if (xhr.status === 200) {
        const blobUrl = window.URL.createObjectURL(xhr.response);
        const a = document.createElement('a');
        a.style.display = 'none';
        a.href = blobUrl;
        a.download = 'miliki.apk';
        document.body.appendChild(a);
        a.click();
        window.URL.revokeObjectURL(blobUrl);
        document.body.removeChild(a);
      } else {
        window.location.assign(downloadUrl);
      }
      setTimeout(() => setIsDownloading(false), 1500);
    };

    xhr.onerror = () => {
      window.location.assign(downloadUrl);
      setIsDownloading(false);
    };

    xhr.send();
  };

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        backgroundColor: "rgba(0,0,0,0.8)",
        backdropFilter: "blur(6px)",
        zIndex: 9999,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: 20,
      }}
    >
      <div
        style={{
          background: "linear-gradient(160deg, #1C1900 0%, #111108 45%, #0A0A0A 100%)",
          border: "1px solid rgba(212,175,55,0.4)",
          borderRadius: 22,
          padding: 24,
          maxWidth: 360,
          width: "100%",
          textAlign: "center",
          boxShadow: "0 10px 40px rgba(0,0,0,0.8)",
        }}
      >
        <div
          style={{
            width: 52,
            height: 52,
            borderRadius: "50%",
            background: "rgba(212,175,55,0.15)",
            border: "1px solid rgba(212,175,55,0.4)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            margin: "0 auto 16px",
          }}
        >
          <ArrowUpCircle size={28} color="#D4AF37" />
        </div>

        <h3 style={{ fontFamily: "Inter", fontSize: 18, fontWeight: 700, color: "#FFFFFF", marginBottom: 6 }}>
          New Update Available
        </h3>

        <p style={{ fontFamily: "Inter", fontSize: 12, color: "#A0A0A0", lineHeight: 1.6, marginBottom: 18 }}>
          Version <span style={{ color: "#D4AF37", fontWeight: 600 }}>{latestVersion || "new"}</span> of MILIKI is ready. Download the update to get the latest features and security improvements.
        </p>

        <button
          onClick={handleUpdate}
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            gap: 8,
            width: "100%",
            height: 46,
            borderRadius: 12,
            background: "linear-gradient(135deg, #D4AF37, #A8860C)",
            color: "#0A0A0A",
            fontFamily: "Inter",
            fontSize: 13,
            fontWeight: 700,
            border: "none",
            boxShadow: "0 4px 18px rgba(212,175,55,0.3)",
            cursor: isDownloading ? "default" : "pointer"
          }}
        >
          <style>{`@keyframes miliki-spin { 100% { transform: rotate(360deg); } }`}</style>
          {isDownloading ? (
            <>
              <div style={{ width: 16, height: 16, border: '2px solid #0A0A0A', borderTopColor: 'transparent', borderRadius: '50%', animation: 'miliki-spin 1s linear infinite' }} />
              <span style={{ color: "#0A0A0A" }}>Downloading...</span>
            </>
          ) : (
            <>
              <Download size={16} color="#0A0A0A" />
              <span style={{ color: "#0A0A0A" }}>Update MILIKI Now</span>
            </>
          )}
        </button>

        <button
          onClick={() => setUpdateAvailable(false)}
          style={{
            marginTop: 12,
            background: "transparent",
            border: "none",
            color: "#666666",
            fontFamily: "Inter",
            fontSize: 12,
            cursor: "pointer",
          }}
        >
          Continue with current version
        </button>
      </div>
    </div>
  );
}