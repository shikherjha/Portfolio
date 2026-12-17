// Click the floor to walk there, double-click anything to get close; the same two with fingers.
import * as THREE from 'three';
import {state} from '../state.js';
import {PLACES} from '../scene/places.js';
import {camera, canvas, controls, pointerNdc} from '../scene/renderer.js';
import {hideHint} from '../ui/hint.js';
import {objectAt} from '../ui/pick.js';
import {spotAt} from '../ui/spots.js';
import {fly, settle} from './camera.js';
import {clampToPlace, firstHit} from './collisions.js';

const ray = new THREE.Raycaster();

function hitUnder(event, far) {
  ray.setFromCamera(pointerNdc(event), camera);
  return firstHit(camera.position, ray.ray.direction.clone(), far);
}

// a ring on the floor shows where you are going
const ring = new THREE.Mesh(
  new THREE.RingGeometry(0.16, 0.24, 40).rotateX(-Math.PI / 2),
  new THREE.MeshBasicMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0,
    depthTest: false,
    toneMapped: false,
  }),
);
ring.renderOrder = 9;

export function fadeRing(dt) {
  if (ring.material.opacity > 0) ring.material.opacity = Math.max(0, ring.material.opacity - dt * 0.9);
}

function flyTo(pos, tgt, ms) {
  state.flying = true;
  fly({pos, tgt}, ms).then(() => {
    settle();
    state.flying = false;
  });
}

function walkToFloor(e) {
  const place = PLACES[state.place];
  const hit = hitUnder(e, 60);
  if (!hit?.face) return;
  const eye = place.eye ?? camera.position.y;
  const normal = hit.face.normal.clone().transformDirection(hit.object.matrixWorld);
  const isFloor = Math.abs(normal.y) >= 0.6 && hit.point.y <= eye - 0.7;
  if (!isFloor) return;

  const {margin} = place.move;
  const to = clampToPlace(new THREE.Vector3(hit.point.x, eye, hit.point.z), place.move);
  const way = to.clone().sub(camera.position);
  const distance = way.length();
  if (distance < 0.15) return;
  const from = camera.position.clone().setY(eye);
  const direction = way.clone().setY(0).normalize();
  const blocked = firstHit(from, direction, distance + margin);
  if (blocked) to.copy(from).addScaledVector(direction, Math.max(0, blocked.distance - margin));

  ring.position.copy(hit.point).y += 0.02;
  ring.material.opacity = 0.9;
  place.scene.add(ring);
  hideHint();
  const look = controls.target.clone().sub(camera.position).normalize();
  flyTo(to, to.clone().addScaledVector(look, 0.05), Math.min(1400, 350 + distance * 160));
}

function goCloser(e) {
  const place = PLACES[state.place];
  if (!place || state.busy) return;
  // a phone also sends its own dblclick after our double tap
  if (e.isTrusted && performance.now() - lastTouch < 800) return;
  const hit = hitUnder(e, 400);
  if (!hit) return;
  const {close, margin} = place.move;
  const back = camera.position.clone().sub(hit.point).normalize();
  const wanted = close * 2.2;
  const behind = firstHit(hit.point.clone().addScaledVector(back, 0.02), back, wanted);
  const distance = behind ? Math.max(close * 0.6, behind.distance - margin) : wanted;
  const pos = clampToPlace(hit.point.clone().addScaledVector(back, distance), place.move);
  flyTo(pos, hit.point.clone(), 1100);
}

let lastTouch = 0;

function setUpClicks() {
  let pressed = null;
  canvas.addEventListener('pointerdown', e => {
    pressed = {x: e.clientX, y: e.clientY, time: performance.now()};
  });
  canvas.addEventListener('pointerup', e => {
    const start = pressed;
    pressed = null;
    const busy = state.busy || state.flying || !controls.enabled;
    if (!start || !PLACES[state.place]?.look || busy) return;
    const moved = Math.hypot(e.clientX - start.x, e.clientY - start.y) > 6;
    if (moved || performance.now() - start.time > 400 || spotAt(e.clientX, e.clientY) || objectAt(e)) return;
    walkToFloor(e);
  });
  canvas.addEventListener('dblclick', goCloser);
}

/** Pinch walks (same as the wheel), double-tap goes closer (same as double-click). */
function setUpTouch() {
  const fingers = new Map();
  let spread = 0;
  let lastTap = null;

  canvas.addEventListener('pointerdown', e => {
    if (e.pointerType !== 'touch') return;
    fingers.set(e.pointerId, [e.clientX, e.clientY]);
    spread = 0;
  });
  canvas.addEventListener('pointermove', e => {
    if (!fingers.has(e.pointerId)) return;
    fingers.set(e.pointerId, [e.clientX, e.clientY]);
    if (fingers.size !== 2) return;
    const [a, b] = [...fingers.values()];
    const now = Math.hypot(a[0] - b[0], a[1] - b[1]);
    if (spread)
      canvas.dispatchEvent(
        new WheelEvent('wheel', {
          deltaY: (spread - now) * 2.2,
          clientX: (a[0] + b[0]) / 2,
          clientY: (a[1] + b[1]) / 2,
          cancelable: true,
        }),
      );
    spread = now;
  });
  const onLift = e => {
    if (!fingers.delete(e.pointerId)) return;
    spread = 0;
    lastTouch = performance.now();
    if (e.type !== 'pointerup' || fingers.size) return;
    const {clientX, clientY} = e;
    const isSecondTap =
      lastTap && lastTouch - lastTap.time < 320 && Math.hypot(clientX - lastTap.x, clientY - lastTap.y) < 30;
    if (isSecondTap) canvas.dispatchEvent(new MouseEvent('dblclick', {clientX, clientY}));
    lastTap = isSecondTap ? null : {x: clientX, y: clientY, time: lastTouch};
  };
  canvas.addEventListener('pointerup', onLift);
  canvas.addEventListener('pointercancel', onLift);
}

export function setUpGoToPoint() {
  setUpClicks();
  setUpTouch();
}
