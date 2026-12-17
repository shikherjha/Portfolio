// Where the camera stands and how it gets there.
import * as THREE from 'three';
import {STAGE, num} from '../config.js';
import {state} from '../state.js';
import {PLACES} from '../scene/places.js';
import {camera, controls, setSize} from '../scene/renderer.js';
import {vec} from '../scene/util.js';

/** Blender lens (mm) to a vertical field of view, widened on tall screens so the subject still fits. */
export function lensFov(lens) {
  const horizontal = 2 * Math.atan(18 / lens);
  const aspect = camera.aspect;
  let vertical = 2 * Math.atan(Math.tan(horizontal / 2) / Math.max(aspect, 0.9));
  if (aspect < 1) vertical *= 1.35;
  return Math.min(THREE.MathUtils.radToDeg(vertical), 85);
}

/** A shot from a camera placed in Blender, aimed at a point or at a distance along its view. */
export function shotFrom(blenderCamera, toward, distance) {
  const pos = vec(blenderCamera.pos);
  const dir = vec(blenderCamera.dir).normalize();
  let reach = distance || 10;
  if (toward) reach = Math.max(1, vec(toward).sub(pos).dot(dir));
  return {pos, tgt: pos.clone().add(dir.multiplyScalar(reach)), lens: blenderCamera.lens};
}

export const ease = t => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

let flightId = 0;

/** Stops any flight where it is; its promise resolves. */
export const cancelFlight = () => flightId++;

export function fly(to, ms = 1800) {
  return new Promise(resolve => {
    const id = ++flightId;
    const fromPos = camera.position.clone();
    const fromTarget = controls.target.clone();
    const fromFov = camera.fov;
    const toFov = to.lens ? lensFov(to.lens) : fromFov;
    const started = performance.now();
    const step = () => {
      if (id !== flightId) return resolve();
      const progress = Math.min(1, (performance.now() - started) / ms);
      const eased = ease(progress);
      camera.position.lerpVectors(fromPos, to.pos, eased);
      controls.target.lerpVectors(fromTarget, to.tgt, eased);
      camera.fov = fromFov + (toFov - fromFov) * eased;
      camera.updateProjectionMatrix();
      camera.lookAt(controls.target);
      progress < 1 ? requestAnimationFrame(step) : resolve();
    };
    step();
  });
}

export function setCamera(shot) {
  camera.position.copy(shot.pos);
  controls.target.copy(shot.tgt);
  camera.fov = lensFov(shot.lens);
  camera.updateProjectionMatrix();
  camera.lookAt(shot.tgt);
}

/**
 * On foot you start past the wardrobe: the ride's shot is from behind it, through a wall that only
 * the ride removes.
 */
export const roomStand = lens => ({
  pos: new THREE.Vector3(0.8, 1.6, -0.86),
  tgt: new THREE.Vector3(2.15, 1.02, -3.3),
  lens,
});

/** The first view of a place. */
export function homeShot(key) {
  const {cameras, objects} = PLACES[key].meta;
  if (key === 'roofs' && STAGE) {
    const tgt = vec([-0.5, 4.5, -1.5]);
    const aspect = camera.aspect;
    const pullBack = aspect < 1 ? num('pk', 0.6) / aspect : 1; // further away on a tall screen
    const offset = vec([-33.5, 29.5, 69.5]).multiplyScalar(pullBack * num('hd', 0.92));
    return {pos: tgt.clone().add(offset), tgt, lens: aspect < 1 ? 40 : 45};
  }
  if (key === 'roofs') {
    const shot = shotFrom(cameras.cam, objects.char_final.c);
    shot.pos.lerp(shot.tgt, num('zoom', -0.06));
    return shot;
  }
  if (key === 'room') return {pos: vec([0.85, 1.55, -0.55]), tgt: vec([2.25, 1.0, -3.0]), lens: 18};
  return shotFrom(cameras.cam, null, 6);
}

/** Indoors the orbit centre sits just in front of the eye, so dragging turns the head. */
export function settle() {
  const place = PLACES[state.place];
  if (!place || !(place.look || place.freeFlight)) return;
  const dir = controls.target.clone().sub(camera.position).normalize();
  controls.target.copy(camera.position).addScaledVector(dir, 0.05);
}

/** Orbit limits of a place. freeFlight is the roof once the visitor has used the walking keys. */
export function applyOrbit(place) {
  const {orbit, look, freeFlight} = place;
  const firstPerson = look || freeFlight;
  Object.assign(controls, {
    rotateSpeed: freeFlight ? -0.14 : orbit.speed,
    minDistance: firstPerson ? 0.04 : orbit.min,
    maxDistance: firstPerson ? 0.06 : orbit.max,
    minPolarAngle: freeFlight ? 0.15 : orbit.polarMin,
    maxPolarAngle: freeFlight ? 2.8 : orbit.polarMax,
    enableZoom: false,
    enablePan: !firstPerson,
    screenSpacePanning: false,
    panSpeed: 0.45,
  });
}

addEventListener('resize', () => {
  setSize(innerWidth, innerHeight);
  camera.aspect = innerWidth / innerHeight;
  if (state.place) camera.fov = lensFov(homeShot(state.place).lens);
  camera.updateProjectionMatrix();
});
