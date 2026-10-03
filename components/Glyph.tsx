/**
 * A tiny deterministic lattice — every project gets its own "fingerprint" built from the
 * same motif as the hero: a grid in spec with a few nodes out of place. Server-rendered SVG.
 */
function hash(s: string) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}
function mulberry(a: number) {
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export default function Glyph({ seed, cols = 9, rows = 5, size = 14 }: { seed: string; cols?: number; rows?: number; size?: number }) {
  const rnd = mulberry(hash(seed));
  const w = (cols - 1) * size + size;
  const h = (rows - 1) * size + size;
  const nodes: React.ReactNode[] = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const hx = size / 2 + c * size;
      const hy = size / 2 + r * size;
      const drifted = rnd() < 0.2;
      if (drifted) {
        const a = rnd() * Math.PI * 2;
        const d = size * (0.35 + rnd() * 0.5);
        const x = hx + Math.cos(a) * d;
        const y = hy + Math.sin(a) * d;
        nodes.push(
          <g key={`${r}-${c}`}>
            <line x1={hx} y1={hy} x2={x} y2={y} stroke="var(--drift)" strokeOpacity="0.45" />
            <circle cx={hx} cy={hy} r="2.4" fill="none" stroke="var(--drift)" strokeOpacity="0.5" />
            <circle cx={x} cy={y} r="1.9" fill="var(--drift)" />
          </g>,
        );
      } else {
        const healed = rnd() < 0.08;
        nodes.push(<circle key={`${r}-${c}`} cx={hx} cy={hy} r={healed ? 2.1 : 1.3} fill={healed ? "var(--ok)" : "var(--ink-3)"} />);
      }
    }
  }
  return (
    <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} aria-hidden="true" className="block">
      {nodes}
    </svg>
  );
}
