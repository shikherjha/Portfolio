// The wheel, the keys and a vertical swipe all move along the ride. These listen before everything else
// (capture), because on the ride the orbit controls and the walking must not hear them.
import {num} from '../config.js';
import {$, isTyping} from '../dom.js';
import {state} from '../state.js';
import {canvas} from '../scene/renderer.js';
import {rideBy, swayWith} from './ride.js';

const KEYS = {
  ArrowDown: 1,
  PageDown: 1,
  ' ': 1,
  ArrowRight: 1,
  ArrowUp: -1,
  PageUp: -1,
  ArrowLeft: -1,
};
const onRideCanvas = e => state.riding && e.target === canvas;

/** One flick of a trackpad is a long tail of events; it should move one stop, not five. */
function listenToWheel() {
  let scrolled = 0;
  let movedAt = 0;
  let lastWheel = 0;
  addEventListener(
    'wheel',
    e => {
      if (!onRideCanvas(e)) return;
      e.preventDefault();
      e.stopPropagation();
      const now = performance.now();
      const isNewGesture = now - lastWheel > 160;
      lastWheel = now;
      if (isNewGesture) {
        scrolled = 0;
        if (now - movedAt > 350) movedAt = 0;
      }
      if (movedAt && now - movedAt < 1300) return;
      movedAt = 0;
      scrolled += e.deltaY * (e.deltaMode ? 33 : 1);
      if (Math.abs(scrolled) < num('ridet', 40)) return;
      rideBy(Math.sign(scrolled));
      scrolled = 0;
      movedAt = now;
    },
    {capture: true, passive: false},
  );
}

function listenToKeys() {
  addEventListener(
    'keydown',
    e => {
      if (!state.riding || $('#reader').classList.contains('open') || isTyping(e)) return;
      const direction = KEYS[e.key];
      if (!direction) return;
      e.preventDefault();
      e.stopPropagation();
      rideBy(direction);
    },
    true,
  );
}

function listenToPointer() {
  let swipeFrom = null;
  addEventListener(
    'pointerdown',
    e => {
      if (!onRideCanvas(e)) return;
      e.stopPropagation();
      swipeFrom = e.pointerType === 'touch' ? e.clientY : null;
    },
    true,
  );
  addEventListener(
    'pointermove',
    e => {
      swayWith((e.clientX / innerWidth) * 2 - 1, (e.clientY / innerHeight) * 2 - 1);
      if (state.riding && swipeFrom != null) e.stopPropagation();
    },
    true,
  );
  const onEnd = e => {
    if (e.type === 'pointerup' && state.riding && swipeFrom != null) {
      const swiped = swipeFrom - e.clientY;
      if (Math.abs(swiped) > 36) rideBy(Math.sign(swiped));
    }
    if (e.type !== 'dblclick') swipeFrom = null;
    if (onRideCanvas(e)) e.stopPropagation();
  };
  for (const event of ['pointerup', 'pointercancel', 'dblclick']) addEventListener(event, onEnd, true);
}

export function setUpRideInput() {
  listenToWheel();
  listenToKeys();
  listenToPointer();
}
