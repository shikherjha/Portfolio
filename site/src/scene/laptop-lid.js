// The laptop lid: four clay stickers (Blender, room.glb) on its back, one per side project. Tap the laptop and the lid
// folds shut towards you; tap a sticker and it peels up, flips over, and its back is the card. The hinge comes from
// blender/desk_gear.py (LC, LYv, LZ), turned into three.js axes.
import * as THREE from 'three';
import {params} from '../config.js';
import {$} from '../dom.js';
import {SOUND} from '../sound.js';
import {actions, state} from '../state.js';
import {ease, fly, settle} from '../move/camera.js';
import {bloom, camera, controls, renderer} from './renderer.js';
import {PLACES} from './places.js';
import {vec} from './util.js';
import {toast} from '../ui/toast.js';

const HINGE = vec([3.2123, 0.704, -4.4042]);
const AXIS = new THREE.Vector3(0.97548, 0, 0.2201).normalize();
const SHUT = 1.815; // ~104 degrees: it rests on the keys
const KEYS = ['relay', 'corridor', 'dowel', 'hisaab'];
// up close the desk lamp is bright and the tone curve bleaches colour, so darken a little
const lidExposure = () => renderer.toneMappingExposure * +(params.get('lidexp') || 0.62);

let pivot = null;
let angle = 0;
let want = 0;
let frame = 0;
let flipping = 0; // stickers mid-flip, so the check below leaves them alone
let peeled = null;
let home = null;

const panelOpen = () => $('#panel').classList.contains('open');

/** Hangs the lid, its bezel, the screen and the stickers on a pivot at the hinge, once the room is there. */
function rig() {
  const scene = PLACES.room?.scene;
  if (pivot && pivot.parent === scene) return true;
  // the room was freed and built again (phones), so the old pivot hangs in a scene that is gone
  pivot = peeled = home = null;
  angle = want = 0;
  if (!scene) return false;
  const parts = [];
  scene.traverse(o => {
    if (
      /^(gear_lap_lid|gear_lap_bezel|laptop_screen|sticker_)/.test(o.name) &&
      !/^(gear_lap|laptop_screen|sticker_)/.test(o.parent.name || '')
    )
      parts.push(o);
  });
  if (!parts.length) return false;
  pivot = new THREE.Group();
  pivot.position.copy(HINGE);
  scene.add(pivot);
  pivot.updateMatrixWorld();
  parts.forEach(o => pivot.attach(o));
  return true;
}

function swing() {
  cancelAnimationFrame(frame);
  const from = angle;
  const started = performance.now();
  const ms = 900;
  const step = () => {
    const k = Math.min(1, (performance.now() - started) / ms);
    angle = from + (want - from) * ease(k);
    pivot.quaternion.setFromAxisAngle(AXIS, angle);
    if (k < 1) frame = requestAnimationFrame(step);
  };
  step();
}

// the closed lid seen from above, from where you sit: the hinge is at the top of the picture, so the words read the right way up
const overLid = () => {
  const centre = HINGE.clone().addScaledVector(new THREE.Vector3(-0.2201, 0, 0.97548), 0.105);
  centre.y += 0.02;
  return {pos: centre.clone().add(new THREE.Vector3(-0.047, 0.36, 0.21)), tgt: centre, lens: 34};
};

async function show() {
  if (!rig()) return actions.openPanel('projects', true);
  if (state.flying || want) return;
  state.flying = true;
  controls.enabled = false;
  home = {
    pos: camera.position.clone(),
    tgt: controls.target.clone(),
    on: true,
    bloom: bloom.strength,
    exposure: renderer.toneMappingExposure,
  };
  bloom.strength = 0.05;
  renderer.toneMappingExposure = lidExposure();
  want = SHUT;
  swing();
  await fly(overLid(), 1100);
  state.flying = false;
  toast('Stickers on my laptop. Tap one.', '', false);
}

// the room's look controls clamp the camera to a few cm from its target, so they stay off while the lid is shut;
// opening flies you back to where you were
async function open() {
  if (!pivot || !want) return;
  unpeel();
  want = 0;
  swing();
  const back = home;
  home = null;
  actions.closePanel();
  if (back && state.place === 'room') {
    bloom.strength = back.bloom;
    renderer.toneMappingExposure = back.exposure;
  }
  if (back && state.place === 'room' && !state.busy) {
    state.flying = true;
    await fly(back, 900);
    settle();
    state.flying = false;
    controls.enabled = back.on;
  }
}

const shut = () => !!want;

// one sticker: lift it off the lid, turn it over towards you, then the card
function flip(sticker, on, done) {
  const box = new THREE.Box3().setFromObject(sticker);
  const centre = box.getCenter(new THREE.Vector3());
  if (!sticker.userData.rest)
    sticker.userData.rest = {p: sticker.position.clone(), q: sticker.quaternion.clone(), c: centre};
  flipping++;
  const rest = sticker.userData.rest;
  const started = performance.now();
  const ms = 650;
  const up = new THREE.Vector3(0, 1, 0);
  const lift = new THREE.Vector3();
  const turn = new THREE.Quaternion();
  const step = () => {
    const k = Math.min(1, (performance.now() - started) / ms);
    const e = ease(on ? k : 1 - k);
    const a = e * Math.PI;
    // turn about an axis through the sticker's own middle (world), lifted off the lid
    turn.setFromAxisAngle(AXIS.clone().applyQuaternion(pivot.quaternion.clone().invert()), -a);
    sticker.quaternion.copy(turn).multiply(rest.q);
    const middle = pivot.worldToLocal(rest.c.clone());
    lift
      .copy(up)
      .applyQuaternion(pivot.quaternion.clone().invert())
      .multiplyScalar(Math.sin(e * Math.PI) * 0.05 + e * 0.012);
    sticker.position.copy(rest.p).sub(middle).applyQuaternion(turn).add(middle).add(lift);
    if (k < 1) requestAnimationFrame(step);
    else {
      flipping--;
      done?.();
    }
  };
  step();
}

function unpeel() {
  if (!peeled) return;
  const sticker = peeled;
  peeled = null;
  flip(sticker, false);
}

function tap(key) {
  if (!rig()) return actions.openPanel(key);
  if (!want) return void show();
  const sticker = pivot.getObjectByName('sticker_' + key);
  if (!sticker) return actions.openPanel(key);
  if (peeled === sticker) return actions.openPanel(key);
  unpeel();
  peeled = sticker;
  SOUND.paper();
  flip(sticker, true, () => {
    if (peeled === sticker) actions.openPanel(key);
  });
}

export const LID = {show, open, tap, shut, KEYS};

/** Call after the card's own Escape handler is set up, so one Escape closes the card and then the lid. */
export function setUpLid() {
  // put the lid back up when you walk away from the desk, leave the room or close the card far from the laptop
  setInterval(() => {
    if (!pivot || !want) return;
    if (state.place !== 'room') {
      home = null;
      open();
    } else if (peeled && !flipping && !panelOpen()) unpeel();
  }, 400);
  addEventListener('keydown', e => {
    if (e.key === 'Escape' && want && !panelOpen()) open();
  });
}
