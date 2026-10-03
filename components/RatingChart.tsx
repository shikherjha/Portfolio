/**
 * A rating-history chart drawn as plain SVG on the server. No chart library, no
 * client JS, no layout shift — the geometry is computed once at render time.
 */
export default function RatingChart({ history, handle }: { history: { t: number; r: number }[]; handle: string }) {
  if (history.length < 2) return null;
  const W = 760;
  const H = 220;
  const pad = { l: 44, r: 16, t: 16, b: 28 };
  const t0 = history[0].t;
  const t1 = history[history.length - 1].t;
  const rs = history.map((p) => p.r);
  const lo = Math.floor((Math.min(...rs) - 60) / 200) * 200;
  const hi = Math.ceil((Math.max(...rs) + 60) / 200) * 200;
  const x = (t: number) => pad.l + ((t - t0) / (t1 - t0 || 1)) * (W - pad.l - pad.r);
  const y = (r: number) => pad.t + (1 - (r - lo) / (hi - lo || 1)) * (H - pad.t - pad.b);

  const pts = history.map((p) => [x(p.t), y(p.r)] as const);
  const line = pts.map(([px, py], i) => `${i ? "L" : "M"}${px.toFixed(1)} ${py.toFixed(1)}`).join(" ");
  const area = `${line} L${pts[pts.length - 1][0].toFixed(1)} ${H - pad.b} L${pts[0][0].toFixed(1)} ${H - pad.b} Z`;
  const peak = history.reduce((a, b) => (b.r > a.r ? b : a));
  const last = history[history.length - 1];
  const ticks: number[] = [];
  for (let v = lo; v <= hi; v += 200) ticks.push(v);
  const fmt = (t: number) => new Date(t).toLocaleDateString("en", { month: "short", year: "numeric" });

  return (
    <figure className="m-0">
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Codeforces rating history for ${handle}: ${history.length} contests, from ${rs[0]} to ${last.r}, peak ${peak.r}.`} className="block h-auto w-full">
        <defs>
          <linearGradient id="cf-fill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="var(--ok)" stopOpacity="0.22" />
            <stop offset="1" stopColor="var(--ok)" stopOpacity="0" />
          </linearGradient>
        </defs>
        {ticks.map((v) => (
          <g key={v}>
            <line x1={pad.l} x2={W - pad.r} y1={y(v)} y2={y(v)} stroke="var(--rule)" strokeWidth="1" />
            <text x={pad.l - 8} y={y(v) + 4} textAnchor="end" fontSize="10" fill="var(--ink-3)" fontFamily="var(--font-mono)">
              {v}
            </text>
          </g>
        ))}
        <path d={area} fill="url(#cf-fill)" />
        <path d={line} fill="none" stroke="var(--ok)" strokeWidth="1.8" strokeLinejoin="round" strokeLinecap="round" />
        {pts.map(([px, py], i) => (
          <circle key={i} cx={px} cy={py} r="2.2" fill="var(--bg)" stroke="var(--ok)" strokeWidth="1.2" />
        ))}
        <g>
          <circle cx={x(peak.t)} cy={y(peak.r)} r="4.5" fill="var(--ok)" />
          <text x={x(peak.t)} y={y(peak.r) - 11} textAnchor="middle" fontSize="11" fill="var(--ink)" fontFamily="var(--font-mono)">
            peak {peak.r}
          </text>
        </g>
        <text x={pad.l} y={H - 8} fontSize="10" fill="var(--ink-3)" fontFamily="var(--font-mono)">
          {fmt(t0)}
        </text>
        <text x={W - pad.r} y={H - 8} textAnchor="end" fontSize="10" fill="var(--ink-3)" fontFamily="var(--font-mono)">
          {fmt(t1)}
        </text>
      </svg>
    </figure>
  );
}
