// Walking with the wheel and the keyboard.
import * as THREE from 'three';
import {num} from '../config.js';
import {isTyping} from '../dom.js';
import {state} from '../state.js';
import {momentInterruptsRide, stopMoment} from '../scene/moments.js';
import {PLACES} from '../scene/places.js';
import {camera, canvas, controls, pointerNdc} from '../scene/renderer.js';
import {clamp} from '../scene/util.js';
import {hideHint} from '../ui/hint.js';
import {keycaps} from '../ui/keycaps.js';
import {applyOrbit, cancelFlight, fly, settle} from './camera.js';
import {firstHit, moveBy, pendingStep} from './collisions.js';
import {heldKeys, stick, walkingKey} from './held-keys.js';

const ray = new THREE.Raycaster();
const velocity = new THREE.Vector3();
let running = false;

const canWalk = () => state.place && !state.riding && !state.inMoment && !state.paused;

/** The way the camera looks, along the floor. */
function levelForward() {
  const forward = controls.target.clone().sub(camera.position).setY(0);
  return forward.lengthSq() < 1e-10 ? null : forward.normalize();
}

function onWheel(e) {
  if (momentInterruptsRide()) {
    e.preventDefault();
    if (Math.abs(e.deltaY) > 8) stopMoment();
    return;
  }
  if (!state.place || state.busy || !controls.enabled) return;
  e.preventDefault();
  hideHint();
  const {look, move} = PLACES[state.place];
  const unit = e.deltaMode ? 33 : 1; // some mice count in lines, not pixels
  const limit = value => clamp(value, -60, 60);
  const dy = limit(e.deltaY * unit * (e.ctrlKey ? 2 : 1)); // a trackpad pinch arrives as ctrl + wheel
  const dx = limit(e.deltaX * unit);
  const sideways = Math.abs(dx) >= Math.abs(dy);

  if (look) {
    const forward = levelForward();
    if (Math.abs(dx) > Math.abs(dy) || !forward) return;
    pendingStep.addScaledVector(forward, -dy * num('walk', 0.012));
    if (pendingStep.length() > 2.5) pendingStep.setLength(2.5);
    return;
  }
  if (dy < 0) {
    // towards whatever is under the cursor, faster the further it is
    ray.setFromCamera(pointerNdc(e), camera);
    const direction = ray.ray.direction.clone();
    const hit = firstHit(camera.position, direction, 400);
    const distance = hit ? hit.distance : move.back * 4;
    pendingStep.addScaledVector(
      direction,
      Math.min(-dy * 0.0007 * distance, Math.max(0, distance - move.close)),
    );
  } else if (dy > 0) {
    const forward = controls.target.clone().sub(camera.position).normalize();
    pendingStep.addScaledVector(forward, -dy * 0.0007 * move.back * 4);
  }
  if (dx && sideways) {
    const right = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 0).setY(0).normalize();
    pendingStep.addScaledVector(right, dx * 0.0006 * move.back * 3);
  }
}

let settlingEye = false; // indoors, E or Q changed the eye height and the camera is still getting there

/** Called every frame. */
export function stepKeyboard(dt) {
  const place = PLACES[state.place];
  const wanted = new THREE.Vector3();
  if (!canWalk()) {
    heldKeys.clear();
    velocity.set(0, 0, 0);
    settlingEye = false;
    return;
  }
  if (heldKeys.size) {
    if (state.place === 'roofs' && !place.freeFlight) startFreeFlight(place);
    const forward = levelForward() || new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion).setY(0);
    forward.normalize();
    const right = new THREE.Vector3(-forward.z, 0, forward.x);
    if (heldKeys.has('w')) wanted.add(forward);
    if (heldKeys.has('s')) wanted.sub(forward);
    if (heldKeys.has('d')) wanted.add(right);
    if (heldKeys.has('a')) wanted.sub(right);
    if (wanted.lengthSq()) wanted.normalize();
    const up = (heldKeys.has('e') ? 1 : 0) - (heldKeys.has('q') ? 1 : 0);
    if (!place.look) wanted.y = up;
    else if (up && place.eye != null) {
      // indoors E and Q stand you taller or lower
      const [low, high] = state.place === 'room' ? [0.6, 2.15] : [1.2, 2.5];
      place.eye = clamp(place.eye + up * dt * 0.8, low, high);
      settlingEye = true;
    }
    const fromBlock = Math.hypot(camera.position.x, camera.position.z);
    const stride = state.place === 'roofs' ? clamp(fromBlock / 16, 1, 4) : 1; // longer steps further out
    wanted.multiplyScalar(place.move.keys * stride * (running || stick.run ? 2.2 : 1));
  }
  velocity.lerp(wanted, 1 - Math.exp(-dt * 9));
  if (velocity.lengthSq() < 1e-7) {
    velocity.set(0, 0, 0);
    // standing still with E or Q: moveBy still eases the eye to its new height, and finishes after the key is let go
    if (settlingEye) moveBy(new THREE.Vector3());
  } else moveBy(velocity.clone().multiplyScalar(dt));
  if (settlingEye && !heldKeys.has('e') && !heldKeys.has('q') && Math.abs(camera.position.y - (place.eye ?? camera.position.y)) < 0.005)
    settlingEye = false;
}

/** The first key on the roof trades the model view for flying through it. */
function startFreeFlight(place) {
  cancelFlight(); // the visitor has taken over from any glide
  place.freeFlight = true;
  document.body.classList.add('flying');
  applyOrbit(place);
  settle();
  pendingStep.set(0, 0, 0);
}

export function setUpWalking() {
  canvas.addEventListener('wheel', onWheel, {passive: false});
  addEventListener('keydown', e => {
    if (e.metaKey || e.ctrlKey || e.altKey || isTyping(e)) return;
    running = e.shiftKey;
    const key = walkingKey(e);
    if (!key || !canWalk()) return;
    e.preventDefault();
    heldKeys.add(key);
    keycaps.press(key, true);
    hideHint();
  });
  addEventListener('keyup', e => {
    running = e.shiftKey;
    const key = walkingKey(e);
    heldKeys.delete(key);
    keycaps.press(key, false);
  });
  addEventListener('blur', () => {
    heldKeys.clear();
    keycaps.clear();
  });
}

/**
 * Phones walk on the roof itself. The whole-block view is too wide to walk in, and his name and numbers
 * would sit under the stick and the E/Q keys, so the camera glides in close (to `shot`, when given) and
 * the flight starts there.
 */
export function walkInClose(shot) {
  const place = PLACES.roofs;
  document.body.classList.add('flying');
  if (!shot) return startFreeFlight(place);
  state.flying = true;
  fly(shot, 1100).then(() => {
    state.flying = false;
    if (!place.freeFlight && !state.riding) startFreeFlight(place);
  });
}
