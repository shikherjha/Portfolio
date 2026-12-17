// The opening: the block puts itself together, each piece growing up out of the plinth, nearest first.
import * as THREE from 'three';
import {REDUCED_MOTION, SKIP_INTRO} from '../config.js';
import {state} from '../state.js';
import {fly, homeShot, setCamera} from '../move/camera.js';
import {hideSpots, makeSpots} from '../ui/spots.js';
import {PLACES} from './places.js';
import {controls} from './renderer.js';
import {vec} from './util.js';

const GROW_MS = 520;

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

function growPieces(pieces) {
  const started = performance.now();
  const gap = Math.min(45, 1500 / Math.max(1, pieces.length));
  const toFoot = new THREE.Matrix4();
  const scaling = new THREE.Matrix4();
  const fromFoot = new THREE.Matrix4();
  const step = now => {
    let running = false;
    pieces.forEach((piece, i) => {
      const progress = (now - started - 250 - i * gap) / GROW_MS;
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
  };
  step(started);
}

function overshoot(k) {
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(k - 1, 3) + c1 * Math.pow(k - 1, 2);
}
