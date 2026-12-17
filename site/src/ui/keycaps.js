// The controls, as clay keycaps (keycaps.py in Blender, one picture up and one pressed). They drop in big,
// press themselves once to show what they do while the camera really moves, then shrink into the corner,
// where they light up with your keys and can be held with the mouse.
import {asset} from '../assets.js';
import {$} from '../dom.js';
import {state} from '../state.js';
import {heldKeys, walkingKey} from '../move/held-keys.js';
import {canvas} from '../scene/renderer.js';
import {sleep} from '../scene/util.js';
import {thumbStick, usesThumbStick} from './thumb-stick.js';

const CAPS = [
  ['w', 'forward'],
  ['a', 'left'],
  ['s', 'back'],
  ['d', 'right'],
  ['q', 'down'],
  ['e', 'up'],
  ['m', 'drag to look'], // a mouse, not a key
];
const WELCOME = {
  roofs: 'The roof is yours. Walk it.',
  room: 'My room is yours. Walk around.',
  metro: 'The coach is yours. Walk it.',
};

const element = $('#keys');
element.innerHTML =
  '<p></p><div class="caps">' +
  CAPS.map(
    ([key, label]) =>
      `<button class="k k-${key}" data-k="${key}" aria-label="${label}" tabindex="-1">` +
      `<img src="${asset(`m/keys/${key}_0.webp`)}" alt="" draggable="false">` +
      `<img class="dn" src="${asset(`m/keys/${key}_1.webp`)}" alt="" draggable="false">` +
      `<span>${label}</span></button>`,
  ).join('') +
  '</div>';
const cap = key => element.querySelector('.k-' + key);

let demoRunning = false;
let demoId = 0; // a newer number cancels the demo that is running
let seen = false;

function clear() {
  for (const pressed of element.querySelectorAll('.on')) pressed.classList.remove('on');
}

function shrink() {
  demoId++;
  demoRunning = false;
  seen = true;
  element.classList.remove('big');
}

/** The visitor took over: stop the demo where it is. */
function interruptDemo() {
  if (!demoRunning) return;
  heldKeys.clear();
  clear();
  shrink();
}

function press(key, isDown) {
  if (key) cap(key)?.classList.toggle('on', isDown);
  if (isDown && !demoRunning) shrink();
}

async function show() {
  if (usesThumbStick.matches) return thumbStick.show();
  element.classList.add('on');
  if (seen) return shrink();
  const id = ++demoId;
  const cancelled = () => id !== demoId;
  demoRunning = true;
  element.querySelector('p').textContent = WELCOME[state.place] || WELCOME.roofs;
  element.classList.add('big');
  await sleep(1150);
  for (const key of ['w', 's', 'a', 'd', 'e', 'q', 'm']) {
    if (cancelled()) return;
    const isMouse = key === 'm';
    cap(key).classList.add('on');
    if (!isMouse) heldKeys.add(key);
    await sleep(isMouse ? 620 : 330);
    if (cancelled()) return;
    heldKeys.delete(key);
    cap(key).classList.remove('on');
    await sleep(70);
  }
  await sleep(350);
  if (!cancelled()) shrink();
}

function hide() {
  thumbStick.hide();
  demoId++;
  demoRunning = false;
  element.classList.remove('on', 'big');
  clear();
  heldKeys.clear();
}

for (const button of element.querySelectorAll('.k')) {
  const key = button.dataset.k;
  if (key === 'm') continue;
  button.addEventListener('pointerdown', e => {
    e.preventDefault();
    button.setPointerCapture(e.pointerId);
    interruptDemo();
    shrink();
    heldKeys.add(key);
    button.classList.add('on');
  });
  const release = () => {
    if (demoRunning) return;
    heldKeys.delete(key);
    button.classList.remove('on');
  };
  for (const event of ['pointerup', 'pointercancel', 'lostpointercapture'])
    button.addEventListener(event, release);
}
canvas.addEventListener('pointerdown', interruptDemo);
// before walk.js hears the key, so the key then counts
addEventListener('keydown', e => walkingKey(e) && interruptDemo(), true);

export const keycaps = {show, hide, press, clear};
