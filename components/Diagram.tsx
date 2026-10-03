/**
 * Boxes-and-arrows as data → SVG, rendered on the server. Edges are clipped to node
 * borders along the line between centres. No client JS, themes through CSS variables.
 */
export type DNode = { id: string; x: number; y: number; w?: number; h?: number; label: string; sub?: string; tone?: "ok" | "drift" | "plain"; dashed?: boolean };
export type DEdge = { from: string; to: string; label?: string; both?: boolean; dashed?: boolean; tone?: "ok" | "drift" };
export type DiagramSpec = { w?: number; h?: number; nodes: DNode[]; edges: DEdge[] };

const NW = 156;
const NH = 62;

function clip(n: DNode, tx: number, ty: number) {
  const w = (n.w ?? NW) / 2;
  const h = (n.h ?? NH) / 2;
  const dx = tx - n.x;
  const dy = ty - n.y;
  if (dx === 0 && dy === 0) return { x: n.x, y: n.y };
  const s = Math.min(dx !== 0 ? w / Math.abs(dx) : Infinity, dy !== 0 ? h / Math.abs(dy) : Infinity);
  return { x: n.x + dx * s, y: n.y + dy * s };
}

export default function Diagram({ spec, id, label }: { spec: DiagramSpec; id: string; label: string }) {
  const W = spec.w ?? 1000;
  const H = spec.h ?? 420;
  const byId = new Map(spec.nodes.map((n) => [n.id, n]));
  const color = (t?: string) => (t === "ok" ? "var(--ok)" : t === "drift" ? "var(--drift)" : "var(--ink-3)");

  return (
    <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={label} className="block h-auto w-full">
      <defs>
        {(["plain", "ok", "drift"] as const).map((t) => (
          <marker key={t} id={`${id}-a-${t}`} viewBox="0 0 10 10" refX="8.5" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
            <path d="M1 1.5 L8.5 5 L1 8.5" fill="none" stroke={color(t)} strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
          </marker>
        ))}
      </defs>

      {spec.edges.map((e, i) => {
        const a = byId.get(e.from)!;
        const b = byId.get(e.to)!;
        const p1 = clip(a, b.x, b.y);
        const p2 = clip(b, a.x, a.y);
        const tone = e.tone ?? "plain";
        const mx = (p1.x + p2.x) / 2;
        const my = (p1.y + p2.y) / 2;
        return (
          <g key={i}>
            <line
              x1={p1.x}
              y1={p1.y}
              x2={p2.x}
              y2={p2.y}
              stroke={color(tone)}
              strokeOpacity={tone === "plain" ? 0.7 : 1}
              strokeWidth="1.3"
              strokeDasharray={e.dashed ? "4 5" : undefined}
              markerEnd={`url(#${id}-a-${tone})`}
              markerStart={e.both ? `url(#${id}-a-${tone})` : undefined}
            />
            {e.label ? (
              <g>
                <rect x={mx - e.label.length * 3.7 - 6} y={my - 9} width={e.label.length * 7.4 + 12} height="18" fill="var(--bg)" />
                <text x={mx} y={my + 4} textAnchor="middle" fontSize="11.5" fill="var(--ink-2)" fontFamily="var(--font-mono)">
                  {e.label}
                </text>
              </g>
            ) : null}
          </g>
        );
      })}

      {spec.nodes.map((n) => {
        const w = n.w ?? NW;
        const h = n.h ?? NH;
        const stroke = n.tone === "ok" ? "var(--ok)" : n.tone === "drift" ? "var(--drift)" : "var(--rule-2)";
        return (
          <g key={n.id}>
            <rect
              x={n.x - w / 2}
              y={n.y - h / 2}
              width={w}
              height={h}
              rx="6"
              fill="var(--bg-2)"
              stroke={stroke}
              strokeWidth={n.tone && n.tone !== "plain" ? 1.4 : 1}
              strokeDasharray={n.dashed ? "5 5" : undefined}
            />
            <text x={n.x} y={n.sub ? n.y - 4 : n.y + 5} textAnchor="middle" fontSize="15.5" fill="var(--ink)" fontFamily="var(--font-body)" fontWeight="500">
              {n.label}
            </text>
            {n.sub ? (
              <text x={n.x} y={n.y + 16} textAnchor="middle" fontSize="10.5" fill="var(--ink-3)" fontFamily="var(--font-mono)" letterSpacing="0.1">
                {n.sub}
              </text>
            ) : null}
          </g>
        );
      })}
    </svg>
  );
}
