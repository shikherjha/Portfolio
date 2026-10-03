import type { Lattice } from "./sim";

export type Palette = {
  dot: string; // idle node
  drift: string; // drifted node
  ok: string; // reconciled flash
  rule: string; // faint structure
};

const TAU = Math.PI * 2;

/** Read palette from CSS custom properties so the canvas always follows the theme. */
export function readPalette(el: Element): Palette {
  const cs = getComputedStyle(el);
  const get = (name: string, fallback: string) => cs.getPropertyValue(name).trim() || fallback;
  return {
    dot: get("--lattice-dot", "rgba(233,230,220,0.24)"),
    drift: get("--drift", "#ff8a3d"),
    ok: get("--ok", "#5ee0a0"),
    rule: get("--lattice-rule", "rgba(233,230,220,0.08)"),
  };
}

export function draw(ctx: CanvasRenderingContext2D, L: Lattice, dpr: number, pal: Palette, playhead: boolean) {
  const w = L.width * dpr;
  const h = L.height * dpr;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, w, h);
  ctx.scale(dpr, dpr);

  const r = Math.max(1.2, L.spacing * 0.04);
  const thr = L.driftThreshold;

  // controller band — the column group the loop is about to reconcile
  if (playhead) {
    const stepW = L.width / 16;
    const x = L.cycleProgress * L.width;
    const g = ctx.createLinearGradient(x - stepW * 2.2, 0, x, 0);
    g.addColorStop(0, "rgba(0,0,0,0)");
    g.addColorStop(1, pal.ok);
    ctx.globalAlpha = 0.06;
    ctx.fillStyle = g;
    ctx.fillRect(x - stepW * 2.2, 0, stepW * 2.2, L.height);
    ctx.globalAlpha = 0.5;
    ctx.fillStyle = pal.ok;
    ctx.fillRect(x - 0.5, 0, 1, L.height);
    ctx.globalAlpha = 1;
  }

  // 1 — idle nodes, one batched path
  ctx.fillStyle = pal.dot;
  ctx.beginPath();
  for (let i = 0; i < L.n; i++) {
    if (L.flash[i] > 0 || L.driftOf(i) >= thr) continue;
    const x = L.x[i];
    const y = L.y[i];
    ctx.moveTo(x + r, y);
    ctx.arc(x, y, r, 0, TAU);
  }
  ctx.fill();

  // 2 — drifted nodes: desired position (hollow), tether, observed position (solid)
  ctx.lineWidth = 1;
  for (let i = 0; i < L.n; i++) {
    const m = L.driftOf(i);
    if (m < thr) continue;
    const k = Math.min(1, m / 0.9);
    const x = L.x[i];
    const y = L.y[i];
    ctx.globalAlpha = 0.18 + 0.4 * k;
    ctx.strokeStyle = pal.drift;
    ctx.beginPath();
    ctx.moveTo(L.hx[i], L.hy[i]);
    ctx.lineTo(x, y);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(L.hx[i], L.hy[i], r * 1.5, 0, TAU);
    ctx.stroke();
    ctx.globalAlpha = 0.65 + 0.35 * k;
    ctx.fillStyle = pal.drift;
    ctx.beginPath();
    ctx.arc(x, y, r * (1.25 + 0.5 * k), 0, TAU);
    ctx.fill();
  }

  // 3 — freshly reconciled nodes glow green and settle
  ctx.fillStyle = pal.ok;
  for (let i = 0; i < L.n; i++) {
    const f = L.flash[i];
    if (f <= 0) continue;
    ctx.globalAlpha = 0.25 + 0.75 * f;
    ctx.beginPath();
    ctx.arc(L.x[i], L.y[i], r * (1 + f * 0.9), 0, TAU);
    ctx.fill();
  }

  // 4 — rings
  ctx.strokeStyle = pal.ok;
  for (const ring of L.rings) {
    const t = ring.age / 0.9;
    ctx.globalAlpha = (1 - t) * 0.5;
    ctx.beginPath();
    ctx.arc(ring.x, ring.y, L.spacing * 0.16 + t * L.spacing * 0.85, 0, TAU);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
}
