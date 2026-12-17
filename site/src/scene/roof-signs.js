// The two hoardings on the roof: Signal as a neon bar sign with an LED strip, storeOS as clay
// letters with a row of chasing bulbs.
import {paintablePanel} from './textures.js';

const TICKER =
  'PEOPLE USING IT 500+   ·   ACTUALLY PAYING 30+   ·   NEW SIGNUPS A DAY 15–20   ·   OPEN JOBS IN INDIA ~34K   ·   GETSIG.IN   ·   ';

export function addHoardings(place, scene) {
  addSignalSign(place, scene);
  addStoreBulbs(place, scene);
}

function addSignalSign(place, scene) {
  const W = 1024;
  const H = 472;
  const panel = paintablePanel(scene, 'sign_Signal', W, H);
  if (!panel) return;
  const {g, texture} = panel;
  let last = 0;
  let offset = 0;

  const drawBricks = () => {
    g.fillStyle = '#140b12';
    g.fillRect(0, 0, W, H);
    g.strokeStyle = '#2a1820';
    g.lineWidth = 2;
    for (let y = 0; y < H - 80; y += 34)
      for (let x = ((y / 34) % 2) * 40; x < W; x += 80) g.strokeRect(x, y, 80, 34);
  };

  const drawName = now => {
    const flickers = Math.sin(now / 900) > 0.93 || now % 5200 < 140; // one tired tube: the n
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.font = '800 150px Unbounded, sans-serif';
    g.shadowColor = '#ff4fb0';
    g.shadowBlur = 40;
    g.fillStyle = '#ffd0ec';
    const word = 'Signal';
    let x = W / 2 - g.measureText(word).width / 2;
    g.textAlign = 'left';
    for (const letter of word) {
      g.globalAlpha = letter === 'n' && flickers ? 0.25 : 1;
      g.fillText(letter, x, 175);
      x += g.measureText(letter).width;
    }
    g.globalAlpha = 1;
    g.textAlign = 'center';
    g.font = '600 34px Unbounded, sans-serif';
    g.shadowColor = '#6fd35a';
    g.shadowBlur = 22;
    g.fillStyle = '#c9f5bb';
    g.fillText('OPEN LATE · SERVED STRAIGHT UP', W / 2, 300);
    g.shadowBlur = 0;
  };

  const drawTicker = () => {
    g.fillStyle = '#1a0606';
    g.fillRect(0, H - 86, W, 86);
    g.font = '64px VT323, monospace';
    g.textAlign = 'left';
    g.fillStyle = '#ff5a3c';
    g.shadowColor = '#ff3a1c';
    g.shadowBlur = 14;
    const width = g.measureText(TICKER).width;
    for (let k = -1; k < 3; k++) g.fillText(TICKER, k * width - ((offset * 2) % width), H - 40);
    g.shadowBlur = 0;
  };

  place.ticks.push(now => {
    if (now - last < 50) return;
    last = now;
    offset = (offset + 3) % 4000;
    drawBricks();
    drawName(now);
    drawTicker();
    texture.needsUpdate = true;
  });
}

function addStoreBulbs(place, scene) {
  const bulbs = [];
  scene.traverse(o => {
    if (!o.isMesh || !/^sos_bulb_/.test(o.name)) return;
    o.material = o.material.clone(); // each bulb lights on its own
    bulbs.push(o);
  });
  if (!bulbs.length) return;
  bulbs.sort((a, b) => (a.name < b.name ? -1 : 1));
  let last = 0;
  place.ticks.push(now => {
    if (now - last < 80) return;
    last = now;
    const head = Math.floor(now / 110);
    bulbs.forEach((bulb, i) => {
      const lit = (((i - head) % 7) + 7) % 7 < 3;
      bulb.material.emissiveIntensity = lit ? 4 : 0.35;
    });
  });
}
