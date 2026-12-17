// Moving the camera without going through things: walls, furniture and people block it.
import * as THREE from 'three';
import {state} from '../state.js';
import {PLACES} from '../scene/places.js';
import {camera, controls} from '../scene/renderer.js';
import {clamp, isVisible} from '../scene/util.js';

const ray = new THREE.Raycaster();

/** A step the wheel asked for, spent a little every frame so it glides. */
export const pendingStep = new THREE.Vector3();

export function firstHit(origin, direction, far) {
  ray.set(origin, direction);
  ray.far = far;
  ray.firstHitOnly = false; // the nearest hit may be on something hidden
  return ray.intersectObjects(PLACES[state.place].colliders, false).find(h => isVisible(h.object));
}

function clampToBox(point, box) {
  if (!box) return point;
  const [low, high] = box;
  return point.set(
    clamp(point.x, low[0], high[0]),
    clamp(point.y, low[1], high[1]),
    clamp(point.z, low[2], high[2]),
  );
}

/** Keeps a point inside the place and outside the people standing in it. */
export function clampToPlace(point, {box, avoid, circle}) {
  clampToBox(point, box);
  if (avoid) {
    for (const [cx, cz, radius, top] of avoid) {
      if (point.y > top) continue;
      const dx = point.x - cx;
      const dz = point.z - cz;
      const distance = Math.hypot(dx, dz) || 1e-3;
      if (distance >= radius) continue;
      point.x = cx + (dx / distance) * radius;
      point.z = cz + (dz / distance) * radius;
    }
    clampToBox(point, box);
  }
  if (circle) {
    const [cx, cz, radius] = circle;
    const dx = point.x - cx;
    const dz = point.z - cz;
    const distance = Math.hypot(dx, dz);
    if (distance > radius) {
      point.x = cx + (dx / distance) * radius;
      point.z = cz + (dz / distance) * radius;
    }
  }
  return point;
}

/** Goes as far along a step as the way is clear. Returns the share of it that was possible. */
function advance(step) {
  const {margin} = PLACES[state.place].move;
  const length = step.length();
  if (length < 1e-5) return 1;
  const direction = step.clone().divideScalar(length);
  const hit = firstHit(camera.position, direction, length + margin);
  const possible = hit ? Math.max(0, hit.distance - margin) : length;
  camera.position.addScaledVector(direction, possible);
  return possible / length;
}

/**
 * Indoors you walk on the level: no drifting up or down, and a wall or a pole makes you slide along it
 * instead of stopping.
 */
export function moveBy(step) {
  const place = PLACES[state.place];
  const {move} = place;
  const before = camera.position.clone();
  if (place.look) {
    const level = new THREE.Vector3(step.x, 0, step.z);
    if (advance(level) < 0.5) {
      advance(new THREE.Vector3(level.x, 0, 0));
      advance(new THREE.Vector3(0, 0, level.z));
    }
    if (place.eye != null) camera.position.y += (place.eye - camera.position.y) * 0.12;
  } else advance(step);
  clampToPlace(camera.position, move);
  controls.target.add(camera.position.clone().sub(before));
  if (!move.box) return;
  const [low, high] = move.box;
  clampToBox(controls.target, [
    [low[0] - 2, -1, low[2] - 2],
    [high[0] + 2, high[1] + 1, high[2] + 2],
  ]);
}

/** After the orbit controls moved the camera themselves: pull it back if that went through something. */
export function stopAtWalls(before) {
  const place = PLACES[state.place];
  const {move} = place;
  const step = camera.position.clone().sub(before);
  const length = step.length();
  if (length > 1e-5) {
    const direction = step.divideScalar(length);
    const hit = firstHit(before, direction, length + move.margin);
    if (hit) camera.position.copy(before).addScaledVector(direction, Math.max(0, hit.distance - move.margin));
  }
  const unclamped = camera.position.clone();
  clampToPlace(camera.position, move);
  if (place.look) controls.target.add(camera.position.clone().sub(unclamped));
}
