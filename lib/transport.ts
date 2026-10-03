/**
 * One clock for everything rhythmic. The lattice controller, the heartbeat and the
 * harmony changes all derive from this grid, so what you see and what you hear
 * stay locked without the two ever talking to each other.
 */
export const BPM = 72;
/** one step = an eighth note */
export const STEP_MS = 60000 / BPM / 2;
export const STEP_S = STEP_MS / 1000;

let t0 = 0;

/** wall-clock (performance.now) origin of the grid. Lazily fixed on first use. */
export function transportOrigin(): number {
  if (t0 === 0) t0 = performance.now();
  return t0;
}
