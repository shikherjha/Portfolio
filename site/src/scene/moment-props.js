// The clay pieces of each moment, modelled in Blender (moments.py) and parked in their final pose.
// Here they are only hidden, then grown, dropped, slid and popped in.
import * as THREE from 'three';
import {paintablePanel} from './textures.js';

/** Pieces per moment: names in Blender are mo_<group>_<piece>. */
export const pieces = {sto: [], sig: [], sam: [], cin: []};

const PIECE_NAME = /^mo_(sto|sig|sam)_/;
const pieceName = object => object.name.slice('mo_sto_'.length);

let shopBoard = null;
let shopLamp = null;
let ribbonProgress = null; // a shader uniform: how much of the call transcript has unrolled

export function findPieces(scene) {
  scene.traverse(o => {
    const match = PIECE_NAME.exec(o.name);
    if (!match || (o.parent && /^mo_/.test(o.parent.name))) return;
    Object.assign(o.userData, {
      restPosition: o.position.clone(),
      restScale: o.scale.clone(),
      restQuaternion: o.quaternion.clone(),
      noFade: true,
    });
    o.visible = false;
    pieces[match[1]].push(o);
  });
  shopBoard = paintablePanel(scene, 'mo_sto_board', 1024, 200, 0xf2eee4);
  scene.traverse(o => {
    if (!o.isLight || !/mo_sto_lamp/.test(o.name + (o.parent ? o.parent.name : ''))) return;
    shopLamp = o;
    o.userData.fullIntensity = o.intensity;
    o.intensity = 0;
  });
  scene.getObjectByName('mo_sam_ribbon')?.traverse(o => {
    if (o.isMesh) ribbonProgress = makeUnrolling(o);
  });
  const sheet = scene.getObjectByName('cin_screen');
  if (sheet) pieces.cin.push(sheet);
  paintShopName('');
}

/** The ribbon is a strip of paper that appears along its length. Only its front is printed. */
function makeUnrolling(mesh) {
  const progress = {value: 0};
  const material = (mesh.material = mesh.material.clone());
  material.side = THREE.DoubleSide;
  if (material.map) {
    material.map = material.map.clone();
    material.map.repeat.set(-1, 1);
    material.map.offset.set(1, 0);
    material.map.needsUpdate = true;
  }
  material.emissiveMap = null;
  material.emissive.setRGB(0, 0, 0);
  material.color.setRGB(1.2, 1.18, 1.12);
  material.onBeforeCompile = shader => {
    shader.uniforms.uProgress = progress;
    shader.fragmentShader =
      'uniform float uProgress;\n' +
      shader.fragmentShader.replace(
        '#include <map_fragment>',
        'if (1.0 - vMapUv.x > uProgress) discard;\nif (gl_FrontFacing) {\n#include <map_fragment>\n}',
      );
  };
  material.customProgramCacheKey = () => 'ribbon';
  return progress;
}

/** The shop's board carries whatever the visitor says they sell. */
export function paintShopName(product) {
  if (!shopBoard) return;
  const {g, texture} = shopBoard;
  const W = 1024;
  const H = 200;
  const name = product ? (product.charAt(0).toUpperCase() + product.slice(1)).slice(0, 26) : 'Your shop';
  g.fillStyle = '#f6f4ef';
  g.fillRect(0, 0, W, H);
  g.strokeStyle = '#14110d';
  g.lineWidth = 10;
  g.strokeRect(5, 5, W - 10, H - 10);
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillStyle = '#14110d';
  g.font = `800 ${name.length > 16 ? 64 : 84}px "Baloo 2", sans-serif`;
  g.fillText(name, W / 2, 92, W - 60);
  g.font = 'italic 40px "Instrument Serif", serif';
  g.fillStyle = '#e8622f';
  g.fillText('a storeOS store · live in 2 minutes', W / 2, 160);
  texture.needsUpdate = true;
}

/** Back to nothing on stage. The cinema's sheet is part of the roof, so it always stays. */
export function hidePieces(group) {
  if (shopLamp) shopLamp.intensity = 0;
  if (group === 'sam' && ribbonProgress) ribbonProgress.value = 0;
  if (group !== 'cin') for (const o of pieces[group]) o.visible = false;
}

const unit = k => Math.min(1, Math.max(0, k));
const overshoot = k => 1 + 2.7 * Math.pow(unit(k) - 1, 3) + 1.7 * Math.pow(unit(k) - 1, 2);
const easeOut = k => 1 - Math.pow(1 - unit(k), 3);
function bounce(k) {
  k = unit(k);
  const n = 7.5625;
  const d = 2.75;
  if (k < 1 / d) return n * k * k;
  if (k < 2 / d) return n * (k -= 1.5 / d) * k + 0.75;
  if (k < 2.5 / d) return n * (k -= 2.25 / d) * k + 0.9375;
  return n * (k -= 2.625 / d) * k + 0.984375;
}

/** One piece, part of the way (0 to 1) into its entrance. */
function pose(o, progress, entrance) {
  const {restPosition, restScale, restQuaternion} = o.userData;
  o.visible = progress > 0.001;
  if (!o.visible) return;
  o.position.copy(restPosition);
  o.scale.copy(restScale);
  o.quaternion.copy(restQuaternion);
  if (entrance === 'pop') o.scale.multiplyScalar(Math.max(0.001, overshoot(progress)));
  else if (entrance === 'rise') o.scale.y *= Math.max(0.001, overshoot(progress));
  else if (entrance === 'drop') o.position.y += (1 - bounce(progress)) * 2.2;
  else if (entrance === 'widen') o.scale.x *= Math.max(0.001, easeOut(progress));
}

/** Each scene is a function of the seconds since it began. */
export const choreography = {sto: buildShop, sig: serveDrinks, sam: unrollCalls};

// storeOS: a shop puts itself up, gets its board, opens its shutter and fills its shelves
function buildShop(time) {
  const since = (start, length) => (time - start) / length;
  for (const o of pieces.sto) {
    const name = pieceName(o);
    if (name === 'base' || name === 'plinth') pose(o, since(0, 0.35), 'pop');
    else if (name === 'back') pose(o, since(0.3, 0.55), 'rise');
    else if (name === 'sideL') pose(o, since(0.42, 0.55), 'rise');
    else if (name === 'sideR') pose(o, since(0.54, 0.55), 'rise');
    else if (name === 'roof') pose(o, since(1.0, 0.7), 'drop');
    else if (/^shelf/.test(name)) pose(o, since(name === 'shelf2' ? 1.35 : 1.2, 0.4), 'widen');
    else if (name === 'awning') pose(o, since(1.7, 0.8), 'drop');
    else if (/^board/.test(name)) pose(o, since(2.3, 0.45), 'pop');
    else if (name === 'shutter') {
      pose(o, time > 1.0 ? 1 : 0);
      if (o.visible) o.scale.y = o.userData.restScale.y * (1 - 0.94 * easeOut(since(2.9, 0.9)));
    } else if (/^good/.test(name)) pose(o, since(3.7 + +name.slice(4) * 0.17, 0.45), 'pop');
    else if (/^(flex|bulb)$/.test(name)) pose(o, since(1.4, 0.3), 'pop');
    else if (name === 'lamp') o.visible = true;
  }
  if (shopLamp) shopLamp.intensity = shopLamp.userData.fullIntensity * 3 * unit(since(3.0, 0.6));
}

// Signal: bottles slide down the bar, then the numbers pop up
function serveDrinks(time, now) {
  const since = (start, length) => (time - start) / length;
  for (const o of pieces.sig) {
    const name = pieceName(o);
    const i = +(name.match(/\d+$/) || [0])[0];
    if (/^(bartop|bar|bracket)/.test(name)) pose(o, since(0.1, 0.4), 'pop');
    else if (/^(bottle|label)/.test(name)) {
      const start = 0.6 + i * 0.45;
      const left = 1 - easeOut(since(start, 0.9));
      o.visible = time > start;
      o.position.copy(o.userData.restPosition);
      o.position.x += left * 6;
      o.rotation.z = left * 0.25 * Math.sin(time * 9);
    } else if (/^num/.test(name)) {
      pose(o, since(1.9 + i * 0.35, 0.5), 'pop');
      if (o.visible) o.position.y += Math.sin(now / 600 + i) * 0.04;
    }
  }
}

// Samora: the transcript unrolls while calls keep bouncing in
function unrollCalls(time, now) {
  if (ribbonProgress) ribbonProgress.value = Math.min(1, easeOut(time / 3.6) * 1.02);
  for (const o of pieces.sam) {
    const name = pieceName(o);
    if (name === 'ribbon') {
      o.visible = true;
      o.rotation.y = Math.sin(now / 1800) * 0.04;
    } else if (/^ball/.test(name)) {
      const i = +name.slice(4);
      const cycle = ((time + i * 0.55) % 3.3) / 3.3;
      o.visible = time > i * 0.3;
      o.position.copy(o.userData.restPosition);
      o.scale.copy(o.userData.restScale);
      if (cycle < 0.5) o.position.y += (1 - bounce(cycle * 2)) * 4 + 0.05;
      else {
        const gone = (cycle - 0.5) / 0.5;
        o.scale.multiplyScalar(Math.max(0.001, 1 - gone * 1.4));
        o.scale.y *= 1 - 0.3 * Math.sin(gone * Math.PI);
      }
    }
  }
}
