// Sound for the Roofs. The guitar is three loops I had written and rendered for this site (audio/guitar.py), one per place;
// the rest is made here with Web Audio. Nothing to license.
// Each place has its own bed (roof: wind and far-off traffic, a horn now and then; room: the ceiling fan;
// metro: the coach rumbling over the joints). Touches have small sounds. A call ducks everything.
// Browsers only allow sound after a click, so it starts with the visitor's first click and the
// speaker button turns it off and on (remembered for the visit).

import {asset} from './assets.js';

let audio,
  master,
  beds = {},
  cur = null,
  on = false,
  ducked = false,
  started = false,
  loopTimes = null;
const LEVEL = 0.5,
  DUCK = 0.12;

function noise(seconds = 4, brown = false) {
  const b = audio.createBuffer(1, audio.sampleRate * seconds, audio.sampleRate),
    d = b.getChannelData(0);
  let last = 0;
  for (let i = 0; i < d.length; i++) {
    const w = Math.random() * 2 - 1;
    if (brown) {
      last = (last + 0.02 * w) / 1.02;
      d[i] = last * 3.5;
    } else d[i] = w;
  }
  const s = audio.createBufferSource();
  s.buffer = b;
  s.loop = true;
  return s;
}
const filter = (type, f, q = 0.7) => {
  const n = audio.createBiquadFilter();
  n.type = type;
  n.frequency.value = f;
  n.Q.value = q;
  return n;
};
const gain = v => {
  const g = audio.createGain();
  g.gain.value = v;
  return g;
};
const chain = (...n) => {
  for (let i = 0; i < n.length - 1; i++) n[i].connect(n[i + 1]);
  return n[n.length - 1];
};
const lfo = (rate, depth, target) => {
  const o = audio.createOscillator(),
    g = gain(depth);
  o.frequency.value = rate;
  chain(o, g, target);
  o.start();
  return o;
};

function roofBed() {
  const out = gain(0);
  const wind = noise(6),
    wf = filter('bandpass', 420, 0.5),
    wg = gain(0.05);
  chain(wind, wf, wg, out);
  lfo(0.07, 180, wf.frequency);
  lfo(0.11, 0.03, wg.gain);
  wind.start();
  const road = noise(6, true),
    rf = filter('lowpass', 160),
    rg = gain(0.22);
  chain(road, rf, rg, out);
  road.start();
  // a far horn now and then: two detuned squares, filtered, short
  const horn = () => {
    if (!on || cur !== 'roofs') return schedule();
    const t = audio.currentTime,
      g = gain(0),
      f = filter('lowpass', 900);
    for (const hz of [392, 415]) {
      const o = audio.createOscillator();
      o.type = 'square';
      o.frequency.value = hz * (0.9 + Math.random() * 0.2);
      chain(o, f);
      o.start(t);
      o.stop(t + 0.9);
    }
    chain(f, g, out);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(0.012, t + 0.04);
    g.gain.setValueAtTime(0.012, t + (Math.random() < 0.5 ? 0.25 : 0.6));
    g.gain.linearRampToValueAtTime(0, t + 0.8);
    schedule();
  };
  const schedule = () => setTimeout(horn, 7000 + Math.random() * 14000);
  schedule();
  return out;
}
function roomBed() {
  const out = gain(0);
  const air = noise(5),
    af = filter('lowpass', 520),
    ag = gain(0.05);
  chain(air, af, ag, out);
  air.start();
  lfo(3.1, 0.018, ag.gain); // the fan blades pushing air, about three turns a second
  const hum = audio.createOscillator(),
    hg = gain(0.012);
  hum.frequency.value = 100;
  chain(hum, filter('lowpass', 300), hg, out);
  hum.start();
  return out;
}
function metroBed() {
  const out = gain(0);
  const rum = noise(6, true),
    rf = filter('lowpass', 220),
    rg = gain(0.4);
  chain(rum, rf, rg, out);
  rum.start();
  lfo(0.3, 0.08, rg.gain);
  const hiss = noise(4),
    hf = filter('highpass', 2500),
    hg = gain(0.012);
  chain(hiss, hf, hg, out);
  hiss.start();
  // rail joints: a pair of soft knocks every couple of seconds
  const clack = () => {
    if (on && cur === 'metro') for (const dt of [0, 0.16]) knock(out, audio.currentTime + dt, 0.12);
    setTimeout(clack, 1900 + Math.random() * 500);
  };
  clack();
  return out;
}
function knock(dest, t, v) {
  const o = audio.createOscillator(),
    g = gain(0);
  o.frequency.setValueAtTime(140, t);
  o.frequency.exponentialRampToValueAtTime(60, t + 0.08);
  chain(o, g, dest);
  g.gain.setValueAtTime(v, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + 0.12);
  o.start(t);
  o.stop(t + 0.14);
}

// the guitar: fetched only once sound is on, one loop per place, faded over when you change place
const loops = {};
let musicBus = null,
  hushed = false;
async function tune(key) {
  if (!audio) return;
  const t = audio.currentTime;
  for (const [k, l] of Object.entries(loops))
    if (l.g) l.g.gain.setTargetAtTime(k === cur && !hushed ? 1 : 0, t, k === cur ? 1.1 : 0.5);
  if (!key || loops[key]) return;
  const l = (loops[key] = {});
  try {
    const meta = (loopTimes = loopTimes || (await fetch(asset('snd/loops.json')).then(r => r.json()))),
      buf = await audio.decodeAudioData(await (await fetch(asset(`snd/${key}.mp3`))).arrayBuffer());
    const s = audio.createBufferSource();
    l.g = gain(0);
    s.buffer = buf;
    s.loop = true;
    s.loopStart = meta.pad / 2;
    s.loopEnd = meta.pad / 2 + meta.loops[key];
    chain(s, l.g, musicBus);
    s.start(0, meta.pad);
    tune();
  } catch (e) {
    delete loops[key];
    console.warn('music', e);
  }
}

function ensure() {
  if (audio) return;
  audio = new (window.AudioContext || window.webkitAudioContext)();
  master = gain(0);
  master.connect(audio.destination);
  beds = {roofs: roofBed(), room: roomBed(), metro: metroBed()};
  const bedBus = gain(0.55);
  bedBus.connect(master);
  for (const b of Object.values(beds)) b.connect(bedBus);
  musicBus = gain(0.5);
  musicBus.connect(master);
}
function level() {
  if (!audio) return;
  const t = audio.currentTime;
  master.gain.cancelScheduledValues(t);
  master.gain.setTargetAtTime(on ? (ducked ? LEVEL * DUCK : LEVEL) : 0, t, 0.4);
}

export const SOUND = {
  get on() {
    return on;
  },
  set(v) {
    on = v;
    try {
      sessionStorage.setItem('snd', v ? '1' : '0');
    } catch {}
    if (v) {
      ensure();
      audio.resume();
      this.place(cur || 'roofs');
    }
    level();
    this.onchange?.(on);
  },
  // first click anywhere starts it, unless the visitor already turned it off this visit
  arm() {
    if (started) return;
    started = true;
    let pref = null;
    try {
      pref = sessionStorage.getItem('snd');
    } catch {}
    if (pref === '0') return this.onchange?.(false);
    const go = e => {
      if (e.target.closest && e.target.closest('#snd')) return;
      removeEventListener('pointerdown', go, true);
      this.set(true);
    };
    addEventListener('pointerdown', go, true);
  },
  place(key) {
    cur = key;
    if (!audio) return;
    const t = audio.currentTime;
    for (const [k, b] of Object.entries(beds)) b.gain.setTargetAtTime(k === key ? 1 : 0, t, 0.8);
    if (on) tune(key);
  },
  // a Spotify song is playing: the guitar stops for it
  hush(v) {
    hushed = v;
    tune();
  },
  duck(v) {
    ducked = v;
    level();
  },
  // a soft wooden tap for a dot
  tap() {
    if (!on) return;
    const t = audio.currentTime,
      o = audio.createOscillator(),
      g = gain(0);
    o.type = 'triangle';
    o.frequency.setValueAtTime(660, t);
    o.frequency.exponentialRampToValueAtTime(330, t + 0.09);
    chain(o, g, master);
    g.gain.setValueAtTime(0.16, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
    o.start(t);
    o.stop(t + 0.18);
  },
  // paper: a card or slip opening
  paper() {
    if (!on) return;
    const t = audio.currentTime,
      n = noise(1),
      f = filter('bandpass', 3200, 0.8),
      g = gain(0);
    chain(n, f, g, master);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(0.09, t + 0.03);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.28);
    f.frequency.exponentialRampToValueAtTime(1400, t + 0.28);
    n.start(t);
    n.stop(t + 0.3);
  },
  // a found secret: the sticker peels (a quick rising rip), then two bright notes
  found() {
    if (!on) return;
    const t = audio.currentTime,
      n = noise(1),
      f = filter('bandpass', 900, 2),
      g = gain(0);
    chain(n, f, g, master);
    f.frequency.setValueAtTime(700, t);
    f.frequency.exponentialRampToValueAtTime(5000, t + 0.22);
    g.gain.setValueAtTime(0.0, t);
    g.gain.linearRampToValueAtTime(0.12, t + 0.05);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.26);
    n.start(t);
    n.stop(t + 0.3);
    [
      [784, 0.3],
      [1175, 0.42],
    ].forEach(([hz, dt]) => {
      const o = audio.createOscillator(),
        e = gain(0);
      o.type = 'sine';
      o.frequency.value = hz;
      chain(o, e, master);
      e.gain.setValueAtTime(0, t + dt);
      e.gain.linearRampToValueAtTime(0.1, t + dt + 0.01);
      e.gain.exponentialRampToValueAtTime(0.001, t + dt + 0.6);
      o.start(t + dt);
      o.stop(t + dt + 0.65);
    });
  },
  // the sticker landing on the counter
  stick() {
    if (on) knock(master, audio.currentTime, 0.2);
  },
};
