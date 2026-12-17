// The him on the phone. talk.py (Blender) gave the coach figure a mouth, eyelids, brows and a few bones; here
// his own voice moves them. Between words he shuts his mouth, blinks, and nods along while you talk.
import * as THREE from 'three';
import {asset} from '../assets.js';
import {call} from '../call/line.js';
import {loader} from './loader.js';
import {PLACES} from './places.js';
import {approach} from './util.js';

const bones = {};
const restPose = {};
let model = null;
let mesh = null; // with the shape keys: close, wide, round, blink, brow, smile
let still = []; // the parts of the figure he replaces in the coach
let loading = null;

export function loadVirtualMe() {
  loading ||= loader
    .loadAsync(asset('m/talk.glb'))
    .then(gltf => {
      model = gltf.scene;
      model.traverse(o => {
        if (o.isSkinnedMesh) mesh = o;
        if (!o.isBone) return;
        bones[o.name] = o;
        restPose[o.name] = o.quaternion.clone();
      });
      mesh.frustumCulled = false;
    })
    .catch(error => {
      loading = null;
      console.warn('talk', error);
    });
  return loading;
}

/** The Metro is being freed: take him out of it first, so his own model survives. */
export function detachVirtualMe() {
  model?.parent?.remove(model);
  still = [];
}

/** Swap the still figure for the talking one, or back. False when either isn't there yet. */
function show(on) {
  const {scene} = PLACES.metro;
  if (!scene || !mesh) return false;
  if (on && !model.parent) {
    still = [];
    scene.traverse(o => {
      if (o.isMesh && /^sh_call/.test(o.name)) still.push(o);
    });
    if (!still.length) return false;
    mesh.material = still[0].material.clone();
    mesh.material.side = THREE.DoubleSide; // his inside is drawn too, or the seams glint dark
    mesh.castShadow = still[0].castShadow;
    mesh.receiveShadow = still[0].receiveShadow;
    scene.add(model);
  }
  for (const o of still) o.visible = !on;
  model.visible = on;
  return true;
}

const face = {open: 0, wide: 0, round: 0, brow: 0, smile: 0.9, blink: 0};
const body = {nod: 0, turn: 0, tilt: 0, arm: 0};
let time = 0;
let silence = 9; // seconds since he last spoke
let previousOpen = 0;
let lastBeat = 0; // when he last stressed a word
let armGoal = 0;
let nextBlink = 2;
let nextGlance = 0;
let glance = 0;

/** Called every frame. */
export function stepVirtualMe(dt) {
  const level = call.step(dt);
  if (!call.on) {
    if (model?.visible) show(false);
    return;
  }
  if (!mesh) return void loadVirtualMe();
  if (!show(true)) return;
  time += dt;
  const mouth = call.mouth(dt);
  silence = mouth.talk ? 0 : silence + dt;
  moveMouth(mouth, dt);
  feelBeats(mouth, dt);
  blinkAndGlance(mouth.talk, dt);
  applyFace(mouth.talk);
  moveBody(mouth.talk, level, dt);
}

function moveMouth({talk, open, wide, round}, dt) {
  face.open = approach(face.open, open, dt, open > face.open ? 34 : 22);
  face.wide = approach(face.wide, talk || silence < 0.5 ? wide : 0.55, dt, talk ? 16 : 5);
  face.round = approach(face.round, round, dt, 16);
  face.smile = approach(face.smile, talk ? 0.6 : 0.9, dt, 3);
}

/** A sudden loud syllable is a stressed word: it gets a nod, sometimes a hand and the brows. */
function feelBeats({talk, open}, dt) {
  if (talk && open - previousOpen > 0.3 && time - lastBeat > 0.55) {
    lastBeat = time;
    armGoal = Math.random() < 0.55 ? (Math.random() - 0.35) * 0.5 : armGoal * 0.3;
    if (Math.random() < 0.4) face.brow = 0.8;
  }
  previousOpen = approach(previousOpen, open, dt, 8);
  face.brow = approach(face.brow, 0, dt, 1.6);
}

function blinkAndGlance(talk, dt) {
  nextBlink -= dt;
  if (nextBlink < 0) {
    face.blink = 1;
    nextBlink = Math.random() < 0.15 ? 0.22 : 2 + Math.random() * 3.2; // now and then a double one
  }
  face.blink = Math.max(0, face.blink - dt * 5.5);
  nextGlance -= dt;
  if (nextGlance < 0) {
    nextGlance = 1.6 + Math.random() * 2.6;
    glance = (Math.random() - 0.5) * (talk ? 0.2 : 0.1);
  }
}

function applyFace(talk) {
  const {morphTargetDictionary: index, morphTargetInfluences: influence} = mesh;
  const set = (name, value) => {
    if (index[name] != null) influence[index[name]] = value;
  };
  const lid = face.blink > 0 ? Math.sin(Math.min(1, (1 - face.blink) * 1.25) * Math.PI) : 0;
  set('close', 1 - face.open * 1.12);
  set('wide', face.wide * (talk ? 0.35 + face.open * 0.65 : 1));
  set('round', face.round * Math.min(1, face.open * 1.6));
  set('blink', Math.max(0, lid));
  set('brow', face.brow + face.open * 0.15);
  set('smile', face.smile);
}

const euler = new THREE.Euler();
const rotation = new THREE.Quaternion();
function turnBone(name, x, y, z) {
  bones[name]?.quaternion.copy(restPose[name]).multiply(rotation.setFromEuler(euler.set(x, y, z)));
}

function moveBody(talk, level, dt) {
  const sinceBeat = time - lastBeat;
  const beatNod = Math.exp(-sinceBeat * 4.5) * Math.sin(sinceBeat * 9) * 0.11;
  // small "haan, haan" nods while he listens
  const isListening = !talk && silence > 1;
  const listenNod = isListening ? Math.max(0, Math.sin(time * 1.15)) ** 6 * Math.sin(time * 7) * 0.05 : 0;
  const tilt = (talk ? Math.sin(time * 1.7) * 0.045 : 0.05) + glance * 0.3;
  const arm = talk ? armGoal + Math.sin(time * 3.1) * 0.05 * level : 0;
  body.nod = approach(body.nod, beatNod + listenNod + Math.sin(time * 0.9) * 0.012, dt, 14);
  body.turn = approach(body.turn, glance + Math.sin(time * 0.6) * 0.03, dt, 3.2);
  body.tilt = approach(body.tilt, tilt, dt, 3);
  body.arm = approach(body.arm, arm, dt, 5);
  turnBone('head', body.nod, body.turn, body.tilt);
  turnBone('chest', Math.sin(time * 1.5) * 0.008 + face.open * 0.012, body.turn * 0.25, body.tilt * 0.25);
  turnBone('arm', body.arm, body.arm * 0.25, 0);
}
