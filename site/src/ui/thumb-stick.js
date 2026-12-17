// Phones have no keyboard, so in walk mode the keycaps give way to a thumb stick whose knob is the same clay W key.
// Push it and it turns into the key for that way, pressed (W, A, S or D; diagonals hold two). It holds the same
// letters the keyboard does, so walking works exactly as on a laptop. Pushed all the way it runs. Dragging anywhere
// else on the screen still looks around. Beside it, two clay keys stand in for E and Q: hold E to rise, Q to sink
// (on the roof you fly up and down; indoors you stand taller or crouch), the same letters a laptop uses.
import {asset} from '../assets.js';
import {state} from '../state.js';
import {heldKeys, stick} from '../move/held-keys.js';
import {hideHint} from './hint.js';

const REACH = 36; // how far the knob travels from the middle, in px
const canWalk = () => state.place && !state.riding && !state.inMoment && !state.paused;

const element = document.createElement('div');
element.id = 'stick';
element.setAttribute('role', 'group');
element.setAttribute('aria-label', 'Walk: push the key');
element.innerHTML =
  '<p>Push the key to walk. Hold E to go up, Q to go down. Drag anywhere else to look.</p>' +
  `<img src="${asset('m/keys/w_0.webp')}" alt="" draggable="false">`;
document.body.appendChild(element);
const knob = element.querySelector('img');

const lift = document.createElement('div');
lift.id = 'lift';
lift.setAttribute('role', 'group');
lift.setAttribute('aria-label', 'Up and down');
lift.innerHTML = [
  ['e', 'Hold to go up'],
  ['q', 'Hold to go down'],
]
  .map(
    ([key, label]) =>
      `<button data-k="${key}" aria-label="${label}"><img src="${asset(`m/keys/${key}_0.webp`)}" alt="" draggable="false">` +
      `<img class="dn" src="${asset(`m/keys/${key}_1.webp`)}" alt="" draggable="false"></button>`,
  )
  .join('');
document.body.appendChild(lift);
for (const button of lift.querySelectorAll('button')) {
  const key = button.dataset.k;
  const release = () => {
    button.classList.remove('on');
    heldKeys.delete(key);
  };
  button.addEventListener('pointerdown', e => {
    if (!canWalk()) return;
    e.preventDefault();
    e.stopPropagation();
    try {
      button.setPointerCapture(e.pointerId);
    } catch {
      // the browser no longer tracks this pointer
    }
    button.classList.add('on');
    heldKeys.add(key);
    hideHint();
  });
  for (const event of ['pointerup', 'pointercancel', 'lostpointercapture', 'pointerleave']) button.addEventListener(event, release);
  addEventListener('blur', release);
  button.addEventListener('contextmenu', e => e.preventDefault()); // a long press must not open the menu
}
for (const key of 'wasd') new Image().src = asset(`m/keys/${key}_1.webp`);

let pointer = null;
let showing = '';

function push(x, y) {
  knob.style.transform = `translate(${x}px,${y}px)`;
  const ax = x / REACH;
  const ay = y / REACH;
  const strength = Math.hypot(ax, ay);
  const now = new Set();
  if (strength > 0.3) {
    if (ay < -0.38) now.add('w');
    if (ay > 0.38) now.add('s');
    if (ax < -0.38) now.add('a');
    if (ax > 0.38) now.add('d');
  }
  for (const key of 'wasd') now.has(key) ? heldKeys.add(key) : heldKeys.delete(key);
  stick.run = strength > 0.96;
  const top = now.size ? (Math.abs(x) > Math.abs(y) ? (x > 0 ? 'd' : 'a') : y > 0 ? 's' : 'w') : '';
  if (top !== showing) {
    showing = top;
    knob.src = asset(`m/keys/${top || 'w'}_${top ? 1 : 0}.webp`);
  }
}

function offset(e) {
  const box = element.getBoundingClientRect();
  let x = e.clientX - box.left - box.width / 2;
  let y = e.clientY - box.top - box.height / 2;
  const far = Math.hypot(x, y);
  if (far > REACH) {
    x *= REACH / far;
    y *= REACH / far;
  }
  return [x, y];
}

element.addEventListener('pointerdown', e => {
  if (!canWalk()) return;
  e.preventDefault();
  e.stopPropagation();
  pointer = e.pointerId;
  try {
    element.setPointerCapture(pointer);
  } catch {
    // a pointer the browser no longer tracks; the move events still arrive
  }
  element.classList.add('held', 'used');
  hideHint();
  push(...offset(e));
});
element.addEventListener('pointermove', e => {
  if (e.pointerId === pointer) push(...offset(e));
});
function letGo(e) {
  if (e && e.pointerId !== pointer) return;
  pointer = null;
  element.classList.remove('held');
  push(0, 0);
  stick.run = false;
}
for (const event of ['pointerup', 'pointercancel', 'lostpointercapture']) element.addEventListener(event, letGo);

export const usesThumbStick = matchMedia('(max-width: 700px)');

export const thumbStick = {
  show() {
    element.classList.add('on');
    lift.classList.add('on');
  },
  hide() {
    element.classList.remove('on');
    lift.classList.remove('on');
    for (const button of lift.querySelectorAll('.on')) button.classList.remove('on');
    heldKeys.delete('e');
    heldKeys.delete('q');
    if (pointer != null) letGo();
  },
};
