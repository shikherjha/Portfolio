import * as THREE from 'three';

export const vec = ([x, y, z]) => new THREE.Vector3(x, y, z);
export const clamp = (value, low, high) => Math.max(low, Math.min(high, value));
export const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
/** Move a towards b, at the given speed, whatever the frame rate. */
export const approach = (a, b, dt, speed) => a + (b - a) * Math.min(1, dt * speed);

/** Visible including its parents: a hidden group hides its children without touching them. */
export function isVisible(object) {
  while (object) {
    if (!object.visible) return false;
    object = object.parent;
  }
  return true;
}
