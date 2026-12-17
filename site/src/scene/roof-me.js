// The me on the roof wall. me.py (Blender) rigged the same clay figure and gave it a blink; here a few slow
// sums move it: breathing, bursts of typing, a dangling leg, a look around now and then, and blinks.
// The still figure stays for clicks but draws nothing.
import * as THREE from 'three';
import {asset} from '../assets.js';
import {appearWithBlock} from './arrive.js';
import {loader} from './loader.js';
import {compileAhead} from './renderer.js';
import {approach} from './util.js';

const bones = {};
const restPose = {};
const skins = [];
const euler = new THREE.Euler();
const turnBy = new THREE.Quaternion();

function turn(name, x, y, z) {
  if (bones[name]) bones[name].quaternion.copy(restPose[name]).multiply(turnBy.setFromEuler(euler.set(x, y, z)));
}

export function loadRoofMe(place, scene) {
  return loader
    .loadAsync(asset('m/me.glb'))
    .then(gltf => {
      const still = [];
      const materials = {};
      scene.getObjectByName('char_final')?.traverse(o => {
        if (o.isMesh) still.push(o);
      });
      for (const o of still) materials[o.material.name] = o.material;
      gltf.scene.traverse(o => {
        if (o.isBone) {
          bones[o.name] = o;
          restPose[o.name] = o.quaternion.clone();
        }
        if (!o.isSkinnedMesh) return;
        o.material = materials[o.material.name] || o.material; // the roof's own clay, lit like the rest
        o.castShadow = o.receiveShadow = true;
        o.frustumCulled = false;
        skins.push(o);
      });
      if (!skins.length || !still.length) return;
      // invisible but still in the scene, so clicks and the dot on "This guy" keep finding him
      const ghost = new THREE.MeshBasicMaterial({colorWrite: false, depthWrite: false});
      for (const o of still) {
        o.material = ghost;
        o.castShadow = false;
      }
      scene.add(gltf.scene);
      compileAhead(gltf.scene, scene).catch(() => {}); // his skinned clay is a shader of its own
      appearWithBlock(gltf.scene); // arriving mid-opening: he waits for his roof like the wires do
      place.ticks.push(step);
    })
    .catch(error => console.warn('me', error));
}

const me = {time: 0, lastNow: 0, blinkIn: 1.5, blink: 0, lookIn: 3, lookY: 0, lookX: 0, typing: 0, burstIn: 1, headY: 0, headX: 0};

function step(now) {
  const dt = Math.min(0.05, (now - me.lastNow) / 1000 || 0);
  me.lastNow = now;
  me.time += dt;
  const t = me.time;

  me.blinkIn -= dt;
  if (me.blinkIn < 0) {
    me.blink = 1;
    me.blinkIn = Math.random() < 0.2 ? 0.25 : 2.2 + Math.random() * 3.5; // now and then a double blink
  }
  me.blink = Math.max(0, me.blink - dt * 6);
  const lid = me.blink > 0 ? Math.sin((1 - me.blink) * Math.PI) : 0;
  for (const mesh of skins) {
    const i = mesh.morphTargetDictionary?.blink;
    if (i != null) mesh.morphTargetInfluences[i] = lid;
  }

  // types in bursts, stops to think
  me.burstIn -= dt;
  if (me.burstIn < 0) {
    me.typing = me.typing ? 0 : 1;
    me.burstIn = me.typing ? 1.5 + Math.random() * 3 : 0.8 + Math.random() * 2.2;
  }
  me.lookIn -= dt;
  if (me.lookIn < 0) {
    const up = Math.random() < 0.35; // a proper look round, or just a glance
    me.lookY = up ? (Math.random() - 0.5) * 0.9 : (Math.random() - 0.5) * 0.25;
    me.lookX = up ? -0.12 : 0;
    me.lookIn = up ? 1.6 + Math.random() : 2.5 + Math.random() * 3;
  }
  me.headY = approach(me.headY, me.typing ? me.lookY * 0.3 : me.lookY, dt, 2.4);
  me.headX = approach(me.headX, (me.typing ? 0.1 : me.lookX) + Math.sin(t * 1.3) * 0.012, dt, 2.4);

  const breath = Math.sin(t * 1.6) * 0.018;
  const typing = me.typing ? 1 : 0;
  turn('head', me.headX, me.headY, Math.sin(t * 0.5) * 0.02);
  turn('chest', breath + typing * 0.03, me.headY * 0.15, 0);
  turn('hand_l', -typing * Math.max(0, Math.sin(t * 17)) * 0.07, 0, 0);
  turn('hand_r', -typing * Math.max(0, Math.sin(t * 15 + 1.3)) * 0.07, 0, 0);
  turn('leg_l', Math.sin(t * 1.1) * 0.16, 0, 0);
  turn('leg_r', Math.sin(t * 1.1 + 2.1) * 0.13, 0, 0);
}
