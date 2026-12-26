// One bubble layer for every black hero card, so size and motion match everywhere.
// Sits behind the card's content: the card needs position:relative, overflow:hidden, isolation:isolate.
const TONES = { gold: "212,175,55", emerald: "46,204,143", plum: "169,139,240", sapphire: "91,164,230", cream: "251,240,201" };

// [left %, size px, tone, seconds, delay seconds]; only three sizes: 8, 12, 18
const BUBBLES: [number, number, keyof typeof TONES, number, number][] = [
  [6, 12, "gold", 11, 0], [18, 8, "sapphire", 9, 3], [31, 18, "plum", 14, 6],
  [45, 8, "cream", 10, 1], [57, 12, "emerald", 12, 7], [68, 8, "gold", 9, 5],
  [78, 18, "sapphire", 15, 2], [90, 12, "cream", 11, 8],
];

export function HeroBubbles() {
  return (
    <div aria-hidden="true" style={{ position: "absolute", inset: 0, zIndex: -1, pointerEvents: "none", overflow: "hidden" }}>
      <style>{`
        @keyframes hb-rise { 0% { transform: translate(0, 102%); opacity: 0; } 12% { opacity: 1; } 50% { transform: translate(7px, 46%); } 85% { opacity: 1; } 100% { transform: translate(-4px, -8%); opacity: 0; } }
        .hb { position: absolute; top: 0; height: 100%; opacity: 0; animation: hb-rise linear infinite; }
        @media (prefers-reduced-motion: reduce) { .hb { animation: none; opacity: .7; transform: translateY(78%); } }
      `}</style>
      {BUBBLES.map(([left, size, tone, secs, delay], i) => (
        <span key={i} className="hb" style={{ left: `${left}%`, width: size, animationDuration: `${secs}s`, animationDelay: `-${delay}s` }}>
          <span style={{
            display: "block", width: size, height: size, borderRadius: "50%",
            background: `radial-gradient(circle at 32% 28%, rgba(255,255,255,.55), rgba(${TONES[tone]},.32) 38%, rgba(${TONES[tone]},.08) 100%)`,
            border: `1px solid rgba(${TONES[tone]},.45)`, boxShadow: `0 0 10px rgba(${TONES[tone]},.25)`,
          }} />
        </span>
      ))}
    </div>
  );
}
