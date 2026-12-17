// The first screen: a lump of clay that becomes me while the roof loads, then a button leads up to it.
// Every frame is one more slice loaded, so the clay never runs ahead of the truth. Frames come at stop-motion
// pace (about 11 a second); at the end I blink, and the button shows. Frames: blender/brand_shots.py, BRAND_ONLY=sculpt.
import {asset} from '../assets.js';
import {SKIP_INTRO} from '../config.js';
import {$} from '../dom.js';
import {state} from '../state.js';
import {escapeHtml, visitor} from '../visitor.js';

const FRAMES = 32; // lump to finished me; the sheet then holds four blink frames
const BLINK = 4;
const COLUMNS = 6;
const MS_PER_FRAME = 90;
const GIVE_UP_MS = 9000; // never hold the roof hostage to a picture
const LINES = ['Still a lump. Give it a second.', 'Getting the shape right.', 'Now the glasses.', "Painting. Don't touch, it's wet."];

/** @returns {{setProgress(share: number): void, finish(): void, fail(error: Error): void, ready: Promise<void>}} */
export function setUpLoaderScreen({onEnter}) {
  const screen = $('#load');
  const button = $('#enter');
  const line = $('#loadline');
  const clay = screen.querySelector('.clayme');
  const counter = screen.querySelector('.cnt b');
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let frame = 0;
  let blinked = 0;
  let progress = 0;
  let done = false;
  let doneAt = 0;
  let sheetReady = false;
  let markReady;
  const ready = new Promise(resolve => (markReady = resolve)); // the face is finished and the button is up

  screen.classList.toggle('day', state.day);
  if (visitor)
    screen.querySelector('.who').innerHTML =
      `<b>${escapeHtml(visitor.name)}</b>, this one's for you <span>from Shikher Jha</span>`;

  const show = i => {
    const step = 100 / (COLUMNS - 1);
    clay.style.backgroundPosition = `${(i % COLUMNS) * step}% ${Math.floor(i / COLUMNS) * step}%`;
    // a hair of wobble between frames, the way hand-posed clay never sits in the same place twice
    clay.style.transform = i < FRAMES - 1 ? `rotate(${(((i * 37) % 5) - 2) * 0.4}deg)` : '';
    counter.textContent = 'FRAME ' + String(Math.min(i + 1, FRAMES)).padStart(2, '0');
  };

  const sheet = new Image();
  sheet.src = asset('m/load/sculpt.webp');
  sheet.decode().then(
    () => {
      sheetReady = true;
      clay.style.backgroundImage = `url("${sheet.src}")`;
      clay.classList.add('sheet');
      show(frame);
    },
    () => (sheetReady = true), // the lump stays; the roof still opens
  );

  const makeReady = () => {
    clearInterval(timer);
    counter.textContent = 'WRAPPED';
    screen.classList.add('ready');
    button.classList.add('ready');
    markReady();
    if (SKIP_INTRO) button.click();
  };
  const timer = setInterval(() => {
    if (!screen.isConnected) return clearInterval(timer);
    if (done && (SKIP_INTRO || performance.now() - doneAt > GIVE_UP_MS)) return makeReady();
    if (!sheetReady) return;
    const wanted = Math.round((done ? 1 : progress) * (FRAMES - 1));
    if (frame < wanted) {
      frame = still ? wanted : frame + 1;
      show(frame);
      line.textContent = LINES[Math.min(LINES.length - 1, Math.floor(frame / 8))];
      return;
    }
    if (!done || frame < FRAMES - 1) return;
    if (blinked < BLINK && !still) {
      show(FRAMES + blinked);
      counter.textContent = 'FRAME ' + FRAMES;
      blinked++;
      return;
    }
    makeReady();
  }, MS_PER_FRAME);

  button.onclick = async () => {
    if (!button.classList.contains('ready')) return;
    await onEnter(() => {
      screen.classList.add('open');
      setTimeout(() => screen.remove(), 1100);
    });
  };

  return {
    ready,
    setProgress: share => (progress = share),
    finish: () => {
      done = true;
      doneAt = performance.now();
    },
    fail: error => (line.textContent = 'Failed to load: ' + error.message),
  };
}
