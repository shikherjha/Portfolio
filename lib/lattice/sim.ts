/**
 * The hero lattice — a tiny reconciliation loop you can play with.
 *
 *   desired state  = every node sits on its home position
 *   observed state = where the node actually is
 *   controller     = a playhead that visits the lattice in discrete steps; on each
 *                    step it finds drifted nodes in its band and snaps them home
 *
 * Pure simulation: no DOM, no audio. The host feeds it time and pointer input and
 * receives `HealEvent`s, which the audio engine turns into notes.
 */

export type HealNote = {
  /** 0..1 left → right */
  col: number;
  /** 0..1 top → bottom */
  row: number;
  /** 0..1 how far the node had drifted */
  mag: number;
};

export type HealEvent = {
  step: number;
  notes: HealNote[];
  /** total nodes healed on this step */
  count: number;
};

export const STEPS_PER_CYCLE = 16;
const DAMPING = 4; // 1/s — drifted nodes glide to a stop and stay there
const SNAP_K = 190;
const SNAP_C = 2 * Math.sqrt(SNAP_K) * 0.96;
const DRIFT_THRESHOLD = 0.12; // in spacings
const MAX_DISPLACEMENT = 1.5; // in spacings
const MAX_NOTES_PER_STEP = 2;

export type Ring = { x: number; y: number; age: number };

export class Lattice {
  cols = 0;
  rows = 0;
  n = 0;
  width = 0;
  height = 0;
  spacing = 40;

  hx = new Float32Array(0);
  hy = new Float32Array(0);
  x = new Float32Array(0);
  y = new Float32Array(0);
  vx = new Float32Array(0);
  vy = new Float32Array(0);
  /** 0 = free (drifting), 1 = snapping home */
  snap = new Uint8Array(0);
  /** green flash 1 → 0 after a heal */
  flash = new Float32Array(0);
  rings: Ring[] = [];

  /** current step index (monotonic) and fractional progress 0..1 within the cycle */
  step = -1;
  cycleProgress = 0;

  entropy = true;

  private t0: number;
  private stepMs: number;
  private entropyTimer = 0;
  private pointerX = -9999;
  private pointerY = -9999;
  private pointerSpeed = 0; // px/s, smoothed
  private rng: () => number;
  private event: HealEvent = { step: 0, notes: [], count: 0 };

  constructor(opts: { t0: number; stepMs: number; rng?: () => number }) {
    this.t0 = opts.t0;
    this.stepMs = opts.stepMs;
    this.rng = opts.rng ?? Math.random;
  }

  resize(width: number, height: number) {
    this.width = width;
    this.height = height;
    // always ≥ STEPS_PER_CYCLE columns so every step owns at least one column
    const target = width < 640 ? 26 : 44;
    this.cols = Math.max(STEPS_PER_CYCLE, Math.round(width / target));
    this.spacing = width / this.cols;
    this.rows = Math.max(4, Math.round(height / this.spacing));
    const offY = (height - (this.rows - 1) * this.spacing) / 2;
    const offX = this.spacing / 2;
    // centre the grid; columns span the width
    this.n = this.cols * this.rows;
    this.hx = new Float32Array(this.n);
    this.hy = new Float32Array(this.n);
    this.x = new Float32Array(this.n);
    this.y = new Float32Array(this.n);
    this.vx = new Float32Array(this.n);
    this.vy = new Float32Array(this.n);
    this.snap = new Uint8Array(this.n);
    this.flash = new Float32Array(this.n);
    this.rings.length = 0;
    for (let r = 0; r < this.rows; r++) {
      for (let c = 0; c < this.cols; c++) {
        const i = r * this.cols + c;
        this.hx[i] = this.x[i] = offX + c * this.spacing - this.spacing / 2 + this.spacing / 2;
        this.hy[i] = this.y[i] = offY + r * this.spacing;
      }
    }
  }

  /** Scatter a handful of drifted nodes without animating — used for reduced-motion. */
  seedStatic(count: number) {
    for (let k = 0; k < count; k++) {
      const i = Math.floor(this.rng() * this.n);
      const a = this.rng() * Math.PI * 2;
      const d = this.spacing * (0.4 + this.rng() * 0.9);
      this.x[i] = this.hx[i] + Math.cos(a) * d;
      this.y[i] = this.hy[i] + Math.sin(a) * d;
    }
  }

  pointerMove(px: number, py: number, dtMs: number) {
    if (this.pointerX > -9000 && dtMs > 0) {
      const dx = px - this.pointerX;
      const dy = py - this.pointerY;
      const speed = (Math.hypot(dx, dy) / dtMs) * 1000;
      this.pointerSpeed = this.pointerSpeed * 0.6 + Math.min(speed, 2400) * 0.4;
    }
    this.pointerX = px;
    this.pointerY = py;
  }

  pointerLeave() {
    this.pointerX = this.pointerY = -9999;
    this.pointerSpeed = 0;
  }

  /** Radial shock — used for taps on touch screens. */
  shock(px: number, py: number) {
    const R = this.spacing * 4.2;
    for (let i = 0; i < this.n; i++) {
      const dx = this.hx[i] - px;
      const dy = this.hy[i] - py;
      const d = Math.hypot(dx, dy);
      if (d > R || d < 0.001) continue;
      const f = 1 - d / R;
      const v = f * f * this.spacing * 1.4 * DAMPING;
      this.vx[i] += (dx / d) * v;
      this.vy[i] += (dy / d) * v;
      this.snap[i] = 0;
    }
  }

  /**
   * Advance the world. Returns a HealEvent when the controller acted on this
   * frame (at most one per call), otherwise null. The returned object is reused.
   */
  update(now: number, dtMs: number): HealEvent | null {
    const dt = Math.min(dtMs, 48) / 1000;
    if (this.n === 0) return null;

    // 1 — entropy: the world slowly drifts out of spec
    if (this.entropy) {
      this.entropyTimer -= dtMs;
      if (this.entropyTimer <= 0) {
        this.entropyTimer = 170 + this.rng() * 260;
        const i = Math.floor(this.rng() * this.n);
        if (!this.snap[i]) {
          const a = this.rng() * Math.PI * 2;
          const travel = this.spacing * (0.35 + this.rng() * 0.75);
          this.vx[i] += Math.cos(a) * travel * DAMPING;
          this.vy[i] += Math.sin(a) * travel * DAMPING;
        }
      }
    }

    // 2 — pointer wake
    if (this.pointerX > -9000 && this.pointerSpeed > 12) {
      const R = this.spacing * 3.4;
      const gain = Math.min(this.pointerSpeed / 700, 1.6);
      const x0 = this.pointerX - R;
      const x1 = this.pointerX + R;
      const c0 = Math.max(0, Math.floor((x0 - this.hx[0]) / this.spacing));
      const c1 = Math.min(this.cols - 1, Math.ceil((x1 - this.hx[0]) / this.spacing));
      for (let r = 0; r < this.rows; r++) {
        const rowY = this.hy[r * this.cols];
        if (Math.abs(rowY - this.pointerY) > R + this.spacing * MAX_DISPLACEMENT) continue;
        for (let c = c0; c <= c1; c++) {
          const i = r * this.cols + c;
          const dx = this.x[i] - this.pointerX;
          const dy = this.y[i] - this.pointerY;
          const d = Math.hypot(dx, dy);
          if (d > R || d < 0.001) continue;
          const f = 1 - d / R;
          const push = f * f * gain * this.spacing * 7 * dt * DAMPING;
          this.vx[i] += (dx / d) * push;
          this.vy[i] += (dy / d) * push;
          this.snap[i] = 0;
        }
      }
    }
    this.pointerSpeed *= Math.exp(-dt * 6);

    // 3 — integrate
    const decay = Math.exp(-DAMPING * dt);
    const maxD = this.spacing * MAX_DISPLACEMENT;
    for (let i = 0; i < this.n; i++) {
      if (this.snap[i]) {
        const ax = -SNAP_K * (this.x[i] - this.hx[i]) - SNAP_C * this.vx[i];
        const ay = -SNAP_K * (this.y[i] - this.hy[i]) - SNAP_C * this.vy[i];
        this.vx[i] += ax * dt;
        this.vy[i] += ay * dt;
        this.x[i] += this.vx[i] * dt;
        this.y[i] += this.vy[i] * dt;
        if (
          Math.abs(this.x[i] - this.hx[i]) < 0.15 &&
          Math.abs(this.y[i] - this.hy[i]) < 0.15 &&
          Math.abs(this.vx[i]) + Math.abs(this.vy[i]) < 2
        ) {
          this.x[i] = this.hx[i];
          this.y[i] = this.hy[i];
          this.vx[i] = this.vy[i] = 0;
          this.snap[i] = 0;
        }
      } else if (this.vx[i] !== 0 || this.vy[i] !== 0) {
        this.vx[i] *= decay;
        this.vy[i] *= decay;
        this.x[i] += this.vx[i] * dt;
        this.y[i] += this.vy[i] * dt;
        const ox = this.x[i] - this.hx[i];
        const oy = this.y[i] - this.hy[i];
        const od = Math.hypot(ox, oy);
        if (od > maxD) {
          this.x[i] = this.hx[i] + (ox / od) * maxD;
          this.y[i] = this.hy[i] + (oy / od) * maxD;
        }
        if (Math.abs(this.vx[i]) + Math.abs(this.vy[i]) < 0.05) this.vx[i] = this.vy[i] = 0;
      }
      if (this.flash[i] > 0) this.flash[i] = Math.max(0, this.flash[i] - dt * 1.5);
    }

    for (let k = this.rings.length - 1; k >= 0; k--) {
      this.rings[k].age += dt;
      if (this.rings[k].age > 0.9) this.rings.splice(k, 1);
    }

    // 4 — the controller: one discrete step per stepMs, shared clock with the audio
    const elapsed = now - this.t0;
    const stepIndex = Math.floor(elapsed / this.stepMs);
    this.cycleProgress = (((elapsed / this.stepMs) % STEPS_PER_CYCLE) + STEPS_PER_CYCLE) % STEPS_PER_CYCLE / STEPS_PER_CYCLE;
    if (stepIndex !== this.step) {
      const prev = this.step;
      this.step = stepIndex;
      if (prev === -1 || stepIndex - prev > 3) return null; // first frame or tab was asleep
      return this.reconcile(stepIndex);
    }
    return null;
  }

  private reconcile(stepIndex: number): HealEvent | null {
    const s = ((stepIndex % STEPS_PER_CYCLE) + STEPS_PER_CYCLE) % STEPS_PER_CYCLE;
    const c0 = Math.ceil((s * this.cols) / STEPS_PER_CYCLE);
    const c1 = Math.ceil(((s + 1) * this.cols) / STEPS_PER_CYCLE);
    let count = 0;
    const found: { c: number; r: number; m: number }[] = [];
    for (let c = c0; c < c1; c++) {
      for (let r = 0; r < this.rows; r++) {
        const i = r * this.cols + c;
        if (this.snap[i]) continue;
        const m = Math.hypot(this.x[i] - this.hx[i], this.y[i] - this.hy[i]) / this.spacing;
        if (m < DRIFT_THRESHOLD) continue;
        this.snap[i] = 1;
        this.flash[i] = 1;
        this.vx[i] *= 0.2;
        this.vy[i] *= 0.2;
        if (this.rings.length < 40) this.rings.push({ x: this.hx[i], y: this.hy[i], age: 0 });
        found.push({ c, r, m });
        count++;
      }
    }
    if (count === 0) return null;
    found.sort((a, b) => b.m - a.m);
    const ev = this.event;
    ev.step = stepIndex;
    ev.count = count;
    ev.notes.length = 0;
    // sparse by default: a second voice only joins when several nodes healed at once
    const voices = count >= 3 ? MAX_NOTES_PER_STEP : 1;
    for (let k = 0; k < Math.min(voices, found.length); k++) {
      const f = found[k];
      ev.notes.push({
        col: (f.c + 0.5) / this.cols,
        row: (f.r + 0.5) / this.rows,
        mag: Math.min(1, f.m / MAX_DISPLACEMENT),
      });
    }
    return ev;
  }

  /** drift of node i in spacings */
  driftOf(i: number) {
    return Math.hypot(this.x[i] - this.hx[i], this.y[i] - this.hy[i]) / this.spacing;
  }

  get driftThreshold() {
    return DRIFT_THRESHOLD;
  }
}
