// The opening: the block puts itself together, each piece growing up out of the plinth, nearest first.
// What isn't a piece (wires, fairy lights, the Metro, him) waits until the ground under it has grown, then
// appears. The pieces run on their own clock that pauses through a slow frame (a shader compiling the
// first time a building shows), so a stall never makes half the block pop in at once.
import * as THREE from 'three';
import {REDUCED_MOTION, SKIP_INTRO} from '../config.js';
import {state} from '../state.js';
import {fly, homeShot, setCamera} from '../move/camera.js';
import {hideSpots, makeSpots} from '../ui/spots.js';
import {PLACES} from './places.js';
import {controls} from './renderer.js';
import {vec} from './util.js';

const GROW_MS = 520;
const START_MS = 250;
const LONGEST_FRAME_MS = 50;

let schedule = null; // while the block grows: when each extra appears, by distance from the middle

/** Resolves when the camera has landed. */
export function arrive() {
  const {onStage, pieces} = PLACES.roofs;
  if (!onStage || REDUCED_MOTION || SKIP_INTRO) return Promise.resolve();
  const home = homeShot('roofs');
  hideSpots();
  for (const {object} of pieces) {
    object.matrixAutoUpdate = false;
    object.visible = false;
  }
  const gap = Math.min(45, 1500 / Math.max(1, pieces.length));
  schedule = {pieces, gap, extras: []};
  for (const object of extrasOf(PLACES.roofs.scene, pieces)) appearWithBlock(object);
  setCamera({pos: home.pos.clone().add(vec([0, 16, 26])), tgt: home.tgt.clone(), lens: home.lens});
  state.busy = true;
  const landed = fly(home, 2600).then(() => {
    state.busy = false;
    controls.enabled = true;
    makeSpots('roofs');
  });
  growPieces(pieces);
  return landed;
}

/** Meshes that stand on the block but aren't pieces: the wires, lights, signs on poles, him. */
function extrasOf(scene, pieces) {
  const isPiece = new Set(pieces.map(p => p.object));
  const size = new THREE.Vector3();
  const box = new THREE.Box3();
  const extras = [];
  scene.traverse(o => {
    if (!o.isMesh || !o.visible || isPiece.has(o) || /^stage_/.test(o.name)) return;
    box.setFromObject(o).getSize(size);
    const isGround = size.y < 1.5 && Math.max(size.x, size.z) > 16; // the lanes and the plinth top stay
    if (!isGround) extras.push(o);
  });
  return extras;
}

/**
 * Keeps something hidden until the pieces around it have grown. Anything added while the block is growing
 * (him, who loads a moment later) goes through here too; after that it does nothing.
 */
export function appearWithBlock(object) {
  if (!schedule) return;
  const center = new THREE.Box3().setFromObject(object).getCenter(new THREE.Vector3());
  const distance = Math.hypot(center.x, center.z);
  let index = schedule.pieces.findIndex(p => p.distance > distance);
  if (index < 0) index = schedule.pieces.length;
  object.visible = false;
  schedule.extras.push({object, at: START_MS + index * schedule.gap + GROW_MS});
}

function growPieces(pieces) {
  const {gap} = schedule;
  let clock = 0;
  let last = performance.now();
  const toFoot = new THREE.Matrix4();
  const scaling = new THREE.Matrix4();
  const fromFoot = new THREE.Matrix4();
  const step = now => {
    clock += Math.min(LONGEST_FRAME_MS, now - last);
    last = now;
    let running = false;
    for (const extra of schedule.extras) {
      if (extra.shown) continue;
      if (clock >= extra.at) extra.object.visible = extra.shown = true;
      else running = true;
    }
    pieces.forEach((piece, i) => {
      const progress = (clock - START_MS - i * gap) / GROW_MS;
      if (progress <= 0) {
        running = true;
        return;
      }
      if (piece.done) return;
      const {object, foot, rest} = piece;
      const scale = progress >= 1 ? 1 : Math.max(0.001, overshoot(progress));
      object.visible = true;
      object.matrix
        .copy(toFoot.makeTranslation(foot.x, foot.y, foot.z))
        .multiply(scaling.makeScale(scale, scale, scale))
        .multiply(fromFoot.makeTranslation(-foot.x, -foot.y, -foot.z))
        .multiply(rest);
      object.matrixWorldNeedsUpdate = true;
      if (progress >= 1) {
        object.matrix.copy(rest);
        object.matrixAutoUpdate = true;
        piece.done = true;
      } else running = true;
    });
    if (running) requestAnimationFrame(step);
    else schedule = null;
  };
  step(last);
}

function overshoot(k) {
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(k - 1, 3) + c1 * Math.pow(k - 1, 2);
}
