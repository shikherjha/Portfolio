import { HARMONY, midiToHz, type Harmony } from "./harmony";
import { STEP_MS, STEP_S, transportOrigin } from "@/lib/transport";
import type { HealEvent } from "@/lib/lattice/sim";

/**
 * Vanilla Web Audio. No Tone.js, no React, nothing on the render path.
 *
 * Everything audible is a node graph the browser runs on its own audio thread, so
 * a busy main thread (scroll, layout, canvas) can't make the sound stutter. Notes
 * are created on demand and disposed when they end — no pooled state to leak.
 *
 *   plucks ─┬─ dry ───────────────┐
 *           ├─ reverb send ─ IR ──┤
 *           └─ delay send ─ fb ───┤
 *   drone ──────────────────────  ├─ saturate ─ tone ─ limiter ─ out
 *   heartbeat ──────────────────  ┤
 *   crackle ────────────────────  ┘
 */

const MAX_VOICES = 10;
const LOOKAHEAD_S = 0.16;
const TICK_MS = 25;

export class AudioEngine {
  private ctx: AudioContext | null = null;
  private master!: GainNode;
  private bus!: GainNode;
  private reverbSend!: GainNode;
  private delaySend!: GainNode;
  private drone: { osc: OscillatorNode; ratio: number; gain: GainNode }[] = [];
  private harmony: Harmony = HARMONY.top;
  private voices = 0;
  private timer: number | null = null;
  private nextStep = 0;
  private lastTick = 0;
  private running = false;
  private onVisibility = () => this.handleVisibility();

  async start() {
    if (this.running) return;
    if (!this.ctx) this.build();
    const ctx = this.ctx!;
    if (ctx.state !== "running") await ctx.resume();
    this.running = true;

    const now = ctx.currentTime;
    this.master.gain.cancelScheduledValues(now);
    this.master.gain.setValueAtTime(this.master.gain.value, now);
    this.master.gain.linearRampToValueAtTime(0.9, now + 1.6);

    // align the scheduler with the shared step grid
    const perfNow = performance.now();
    const origin = transportOrigin();
    this.nextStep = Math.ceil((perfNow - origin) / STEP_MS);
    this.timer = window.setInterval(() => this.schedule(), TICK_MS);
    document.addEventListener("visibilitychange", this.onVisibility);
  }

  stop() {
    if (!this.ctx || !this.running) return;
    this.running = false;
    if (this.timer !== null) window.clearInterval(this.timer);
    this.timer = null;
    document.removeEventListener("visibilitychange", this.onVisibility);
    const ctx = this.ctx;
    const now = ctx.currentTime;
    this.master.gain.cancelScheduledValues(now);
    this.master.gain.setValueAtTime(this.master.gain.value, now);
    this.master.gain.linearRampToValueAtTime(0, now + 0.5);
    window.setTimeout(() => {
      if (!this.running) void ctx.suspend();
    }, 650);
  }

  setSection(id: string) {
    const h = HARMONY[id];
    if (!h || !this.ctx) return;
    this.harmony = h;
    this.tuneDrone(2.4);
  }

  /** Turn a reconcile step into notes. Called by the lattice on the frame it snaps nodes home. */
  heal(ev: HealEvent) {
    if (!this.running || !this.ctx) return;
    const ctx = this.ctx;
    const t = ctx.currentTime + 0.01;
    const { scale, root } = this.harmony;
    ev.notes.forEach((n, k) => {
      const idx = Math.min(9, Math.floor(n.col * 10));
      const octave = idx >= 5 ? 1 : 0;
      const midi = root + 12 + scale[idx % 5] + 12 * octave;
      const vel = 0.35 + n.mag * 0.65;
      this.pluck(t + k * 0.09, midi, vel * (k === 0 ? 1 : 0.55), (n.col - 0.5) * 1.3);
    });
  }

  /** a very small hover tick — only audible next to a quiet bed */
  tick() {
    if (!this.running || !this.ctx) return;
    const ctx = this.ctx;
    const nowMs = performance.now();
    if (nowMs - this.lastTick < 90) return;
    this.lastTick = nowMs;
    const { root, scale } = this.harmony;
    const midi = root + 36 + scale[Math.floor(Math.random() * 5)];
    const t = ctx.currentTime + 0.005;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = "sine";
    osc.frequency.value = midiToHz(midi);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.03, t + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.14);
    osc.connect(g).connect(this.bus);
    g.connect(this.reverbSend);
    osc.start(t);
    osc.stop(t + 0.16);
    osc.onended = () => {
      osc.disconnect();
      g.disconnect();
    };
  }

  // ── graph ────────────────────────────────────────────────────────────────

  private build() {
    const Ctor: typeof AudioContext = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new Ctor({ latencyHint: "interactive" });
    this.ctx = ctx;

    this.master = ctx.createGain();
    this.master.gain.value = 0;

    const limiter = ctx.createDynamicsCompressor();
    limiter.threshold.value = -16;
    limiter.knee.value = 20;
    limiter.ratio.value = 4;
    limiter.attack.value = 0.004;
    limiter.release.value = 0.25;

    const tone = ctx.createBiquadFilter();
    tone.type = "lowpass";
    tone.frequency.value = 7200;
    tone.Q.value = 0.4;

    const sat = ctx.createWaveShaper();
    sat.curve = saturationCurve(1.5);

    this.bus = ctx.createGain();
    this.bus.connect(sat);

    // reverb
    const convolver = ctx.createConvolver();
    convolver.buffer = makeImpulse(ctx, 2.8);
    this.reverbSend = ctx.createGain();
    this.reverbSend.gain.value = 1;
    const reverbOut = ctx.createGain();
    reverbOut.gain.value = 0.55;
    this.reverbSend.connect(convolver).connect(reverbOut).connect(sat);

    // dotted-eighth lo-fi echo
    const delay = ctx.createDelay(2);
    delay.delayTime.value = STEP_S * 1.5;
    const fb = ctx.createGain();
    fb.gain.value = 0.36;
    const fbTone = ctx.createBiquadFilter();
    fbTone.type = "lowpass";
    fbTone.frequency.value = 1800;
    const delayOut = ctx.createGain();
    delayOut.gain.value = 0.42;
    this.delaySend = ctx.createGain();
    this.delaySend.gain.value = 1;
    this.delaySend.connect(delay);
    delay.connect(fbTone).connect(fb).connect(delay);
    delay.connect(delayOut).connect(sat);
    delayOut.connect(convolver);

    sat.connect(tone).connect(limiter).connect(this.master).connect(ctx.destination);

    this.buildDrone(ctx);
    this.buildCrackle(ctx);
  }

  private buildDrone(ctx: AudioContext) {
    const out = ctx.createGain();
    out.gain.value = 0.055;
    const lp = ctx.createBiquadFilter();
    lp.type = "lowpass";
    lp.frequency.value = 520;
    lp.Q.value = 0.3;
    // slow breathing on the filter
    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    lfo.frequency.value = 0.07;
    lfoGain.gain.value = 180;
    lfo.connect(lfoGain).connect(lp.frequency);
    lfo.start();

    // root, fifth, octave, third-up — detuned pairs for width
    const spec: { ratio: number; type: OscillatorType; level: number; detune: number }[] = [
      { ratio: 1, type: "sine", level: 0.9, detune: -4 },
      { ratio: 1, type: "triangle", level: 0.35, detune: 5 },
      { ratio: 1.4983, type: "sine", level: 0.45, detune: 3 },
      { ratio: 2, type: "sine", level: 0.3, detune: -6 },
    ];
    for (const s of spec) {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = s.type;
      osc.detune.value = s.detune;
      osc.frequency.value = midiToHz(this.harmony.root) * s.ratio;
      g.gain.value = s.level;
      osc.connect(g).connect(lp);
      osc.start();
      this.drone.push({ osc, ratio: s.ratio, gain: g });
    }
    lp.connect(out).connect(this.bus);
    out.connect(this.reverbSend);
  }

  private tuneDrone(timeConstant: number) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const root = midiToHz(this.harmony.root);
    for (const d of this.drone) d.osc.frequency.setTargetAtTime(root * d.ratio, t, timeConstant / 3);
  }

  private buildCrackle(ctx: AudioContext) {
    const len = ctx.sampleRate * 6;
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * 0.0035; // hiss
    for (let i = 0; i < len - 16; i++) {
      if (Math.random() < 0.00018) {
        const a = (Math.random() * 0.5 + 0.2) * (Math.random() < 0.12 ? 1 : 0.4) * (Math.random() < 0.5 ? -1 : 1);
        for (let k = 0; k < 14; k++) d[i + k] += a * Math.exp(-k / 3.2) * (k % 2 ? -0.7 : 1);
      }
    }
    const src = ctx.createBufferSource();
    src.buffer = buf;
    src.loop = true;
    const hp = ctx.createBiquadFilter();
    hp.type = "highpass";
    hp.frequency.value = 1100;
    const g = ctx.createGain();
    g.gain.value = 0.28;
    src.connect(hp).connect(g).connect(this.bus);
    src.start();
  }

  // ── voices ───────────────────────────────────────────────────────────────

  private pluck(t: number, midi: number, vel: number, pan: number) {
    const ctx = this.ctx!;
    if (this.voices >= MAX_VOICES) return;
    this.voices++;
    const f = midiToHz(midi);

    const o1 = ctx.createOscillator();
    o1.type = "triangle";
    o1.frequency.value = f;
    o1.detune.value = (Math.random() - 0.5) * 10;
    const o2 = ctx.createOscillator();
    o2.type = "sine";
    o2.frequency.value = f * 2;
    const o2g = ctx.createGain();
    o2g.gain.value = 0.22;

    const lp = ctx.createBiquadFilter();
    lp.type = "lowpass";
    lp.Q.value = 0.8;
    lp.frequency.setValueAtTime(Math.min(f * 7, 9000), t);
    lp.frequency.exponentialRampToValueAtTime(Math.max(f * 1.5, 320), t + 0.38);

    const env = ctx.createGain();
    const peak = 0.17 * vel;
    env.gain.setValueAtTime(0.0001, t);
    env.gain.exponentialRampToValueAtTime(peak, t + 0.005);
    env.gain.exponentialRampToValueAtTime(0.0001, t + 1.6);

    const p = ctx.createStereoPanner();
    p.pan.value = Math.max(-0.8, Math.min(0.8, pan));

    o1.connect(lp);
    o2.connect(o2g).connect(lp);
    lp.connect(env).connect(p);
    p.connect(this.bus);
    const rev = ctx.createGain();
    rev.gain.value = 0.55;
    const dly = ctx.createGain();
    dly.gain.value = 0.34;
    p.connect(rev).connect(this.reverbSend);
    p.connect(dly).connect(this.delaySend);

    o1.start(t);
    o2.start(t);
    const end = t + 1.7;
    o1.stop(end);
    o2.stop(end);
    o1.onended = () => {
      this.voices--;
      [o1, o2, o2g, lp, env, p, rev, dly].forEach((n) => n.disconnect());
    };
  }

  /** the heartbeat — a soft thump on every beat, a touch more on the bar */
  private thump(t: number, accent: boolean) {
    const ctx = this.ctx!;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(118, t);
    osc.frequency.exponentialRampToValueAtTime(50, t + 0.09);
    const peak = accent ? 0.2 : 0.11;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(peak, t + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.42);
    osc.connect(g).connect(this.bus);
    osc.start(t);
    osc.stop(t + 0.45);
    osc.onended = () => {
      osc.disconnect();
      g.disconnect();
    };
  }

  private schedule() {
    const ctx = this.ctx;
    if (!ctx || !this.running) return;
    const origin = transportOrigin();
    const perfNow = performance.now();
    const ctxNow = ctx.currentTime;
    const horizon = ctxNow + LOOKAHEAD_S;
    // convert the next grid line from wall-clock to audio-clock
    for (let guard = 0; guard < 8; guard++) {
      const stepPerf = origin + this.nextStep * STEP_MS;
      const stepCtx = ctxNow + (stepPerf - perfNow) / 1000;
      if (stepCtx > horizon) break;
      if (stepCtx >= ctxNow - 0.02 && this.nextStep % 2 === 0) {
        this.thump(Math.max(stepCtx, ctxNow), this.nextStep % 8 === 0);
      }
      this.nextStep++;
    }
  }

  private handleVisibility() {
    const ctx = this.ctx;
    if (!ctx || !this.running) return;
    if (document.hidden) void ctx.suspend();
    else {
      void ctx.resume().then(() => {
        this.nextStep = Math.ceil((performance.now() - transportOrigin()) / STEP_MS);
      });
    }
  }
}

// ── helpers ──────────────────────────────────────────────────────────────────

function saturationCurve(drive: number) {
  const n = 1024;
  const curve = new Float32Array(n);
  const norm = Math.tanh(drive);
  for (let i = 0; i < n; i++) {
    const x = (i / (n - 1)) * 2 - 1;
    curve[i] = Math.tanh(drive * x) / norm;
  }
  return curve;
}

/** Synthesised room: decaying noise that darkens as it fades. */
function makeImpulse(ctx: AudioContext, seconds: number) {
  const rate = ctx.sampleRate;
  const len = Math.floor(rate * seconds);
  const buf = ctx.createBuffer(2, len, rate);
  for (let ch = 0; ch < 2; ch++) {
    const d = buf.getChannelData(ch);
    let y = 0;
    for (let i = 0; i < len; i++) {
      const t = i / len;
      const env = Math.pow(1 - t, 3.4);
      const a = 0.62 - 0.54 * t; // low-pass coefficient tightens over time
      y += a * ((Math.random() * 2 - 1) - y);
      d[i] = y * env * 1.8;
    }
  }
  return buf;
}
