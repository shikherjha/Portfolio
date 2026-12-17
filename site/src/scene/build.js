// Loads a place once: the model, its lights, and whatever the page adds to it.
import * as THREE from 'three';
import {acceleratedRaycast, computeBoundsTree} from 'three-mesh-bvh';
import {LOW, STAGE, num} from '../config.js';
import {asset} from '../assets.js';
import {loader} from './loader.js';
import {dressMetro} from './metro.js';
import {PLACES} from './places.js';
import {dressRoofs} from './roofs.js';
import {dressRoom} from './room.js';
import {setUpStage} from './stage.js';
import {skyTexture} from './textures.js';
import {compileAhead, renderer} from './renderer.js';
import {sleep, vec} from './util.js';
import {detachVirtualMe} from './virtual-me.js';

// Every click, step and dot asks the scene what is in the way; a tree per mesh keeps that cheap.
THREE.BufferGeometry.prototype.computeBoundsTree = computeBoundsTree;
THREE.Mesh.prototype.raycast = acceleratedRaycast;

const CANVAS_FONTS = ['56px "Yatra One"', '600 34px "Bricolage Grotesque"'];

/** Lets the browser draw a frame and run its timers before more work. */
const breathe = () => (globalThis.scheduler?.yield ? scheduler.yield() : new Promise(resolve => setTimeout(resolve)));

/** Builds places one after another rather than all at once, so their heavy moments don't pile up. */
let queue = Promise.resolve();
export function buildInTurn(keys) {
  for (const key of keys) queue = queue.then(() => build(key)).catch(error => console.error(key, error));
  return queue;
}

const RETRY_MS = 3000;

/**
 * Safe to call again: the second call gets the first one's promise. A build that failed (a dropped connection on
 * a phone, say) is forgotten, so going there again tries again, but not more often than every few seconds.
 */
export function build(key, onProgress) {
  const place = PLACES[key];
  if (!place.loading && place.failed && performance.now() - place.failed.at < RETRY_MS) return place.failed.promise;
  if (!place.loading) {
    const loading = load(key, place, onProgress);
    place.loading = loading;
    loading.catch(error => {
      if (place.loading === loading) place.loading = null;
      place.failed = {at: performance.now(), promise: loading};
      if (!(error instanceof NotWanted)) console.error(key, error);
    });
  }
  return place.loading;
}

/** A phone moved on before this place finished building, so it was thrown away (see release). */
class NotWanted extends Error {}

async function load(key, place, onProgress) {
  place.unwanted = false;
  // a canvas doesn't wait for fonts, so the signs do
  if (document.fonts) await Promise.all(CANVAS_FONTS.map(font => document.fonts.load(font).catch(() => 0)));
  place.meta = await (await fetch(asset(place.file.replace('.glb', '.json')))).json();
  place.anchors = place.meta.objects;
  const gltf = await new Promise((resolve, reject) =>
    loader.load(
      asset(fileFor(place)),
      resolve,
      e => onProgress && e.total && onProgress(e.loaded / e.total),
      reject,
    ),
  );

  const scene = new THREE.Scene();
  scene.background = skyTexture(place.sky);
  if (place.fog) scene.fog = new THREE.FogExp2(place.fog[0], num('fog', place.fog[1]));
  place.twinkling = [];
  gltf.scene.traverse(o => {
    if (o.isMesh) adjustMesh(o, place);
  });
  scene.add(gltf.scene);
  for (const light of place.meta.lights) addLight(key, scene, light);

  if (key === 'roofs') {
    dressRoofs(place, scene);
    if (STAGE) setUpStage(place, scene);
  }
  if (key === 'room') dressRoom(place, scene);
  if (key === 'metro') dressMetro(place, scene);

  // collision trees for every mesh are the slowest part; done a few at a time, with a breath between, so the
  // loading face (and anything else on screen) keeps moving instead of freezing for a third of a second
  const meshes = [];
  scene.traverse(o => {
    if (o.isMesh && o.visible && o.geometry) meshes.push(o);
  });
  place.colliders = [];
  let since = performance.now();
  for (const o of meshes) {
    if (!o.geometry.boundsTree) o.geometry.computeBoundsTree();
    place.colliders.push(o);
    if (performance.now() - since > 12) {
      await breathe();
      since = performance.now();
    }
  }
  if (key === 'metro') {
    place.move.box = place.coach.box;
    place.move.avoid = peopleToWalkAround(place.anchors);
  }
  await warmUp(scene);
  if (place.unwanted) {
    // a phone left for the other place while this one was still building: never hold all three at once
    place.colliders = [];
    dispose(scene);
    throw new NotWanted(key);
  }
  place.scene = scene;
  return place;
}

/**
 * Compiles every shader and uploads every picture now, behind the loader or the fade, instead of the first
 * time each thing is seen. The first visit used to stall on each new building as it appeared, so the
 * opening came out in the wrong order; the browser keeps compiled shaders, so later visits never did.
 */
async function warmUp(scene) {
  try {
    await Promise.race([compileAhead(scene), sleep(5000)]);
  } catch (error) {
    console.warn('warm-up', error); // the place still works; it just compiles as it is first drawn
  }
  const pictures = new Set();
  scene.traverse(o => {
    for (const material of [].concat(o.material || []))
      for (const value of Object.values(material)) if (value?.isTexture) pictures.add(value);
  });
  let since = performance.now();
  for (const picture of pictures) {
    renderer.initTexture(picture);
    if (performance.now() - since > 12) {
      await breathe();
      since = performance.now();
    }
  }
}

const fileFor = place => (LOW ? place.file.replace('.glb', '.lo.glb') : place.file);

/**
 * Phones only hold the roof and one other place. This frees one that is off screen: its geometry,
 * materials and pictures, on the graphics card and off it. build() makes it again from the browser's cache.
 */
export function release(key) {
  const place = PLACES[key];
  if (!place.scene) {
    if (place.loading) place.unwanted = true; // still building: load() throws it away when it's done
    return;
  }
  if (key === 'metro') detachVirtualMe(); // the talking him is loaded once and kept
  dispose(place.scene);
  place.scene = place.loading = place.ride = null;
  place.colliders = [];
  // these point into the freed scene and would keep all of it alive until the next visit
  place.walls = place.ceiling = place.led = null;
  place.twinkling = [];
}

/** Frees a scene's geometry, materials and pictures, on the graphics card and off it. */
function dispose(scene) {
  const materials = new Set();
  scene.traverse(o => {
    if (o.geometry) {
      o.geometry.boundsTree = null;
      o.geometry.dispose();
    }
    for (const m of [].concat(o.material || [])) materials.add(m);
  });
  for (const m of materials) {
    for (const value of Object.values(m))
      if (value?.isTexture) {
        value.dispose();
        value.source?.data?.close?.(); // the decoded picture, which otherwise waits for the garbage collector
      }
    m.dispose();
  }
  scene.background?.dispose?.();
  scene.clear(); // and let go of its children, so nothing still parented here (the go-to ring) keeps it alive
}

/** Puts a place's files in the browser's cache without building it, so going there later waits on nothing but the build. */
export async function prefetch(keys) {
  for (const key of keys) {
    const place = PLACES[key];
    if (place.loading) continue;
    await fetch(asset(place.file.replace('.glb', '.json')), {priority: 'low'}).catch(() => 0);
    await fetch(asset(fileFor(place)), {priority: 'low'})
      .then(r => r.arrayBuffer())
      .catch(() => 0);
  }
}

/** Blender materials, matched to how three.js lights them. */
function adjustMesh(mesh, place) {
  const {material, name} = mesh;
  mesh.castShadow = mesh.receiveShadow = !!place.shadow;
  if (/^city/.test(name)) {
    mesh.visible = false;
    return;
  }
  if (/^blocks/.test(name)) {
    mesh.castShadow = false;
    material.color?.multiplyScalar(0.6);
  }
  if (material.name === 'asphalt') {
    material.color.set(num('road', 0x24242a));
    material.roughness = 0.95;
  }
  if (material.name === 'paving') material.color.multiplyScalar(0.8);

  const glows = material.emissive && (material.emissiveMap || material.emissive.getHex());
  if (glows) {
    mesh.castShadow = false;
    if (/fairy/.test(name)) place.twinkling.push(material);
    if (/hoarding|sign/.test(name)) material.emissiveIntensity *= num('signglow', 0.35);
  } else if (/^(char|sh_)/.test(name)) {
    material.metalness = Math.min(material.metalness, 0.15);
  } else {
    material.metalnessMap = null;
    material.roughnessMap = null;
    material.metalness = 0;
    material.roughness = Math.max(material.roughness, 0.7);
    material.needsUpdate = true;
  }
}

/** Blender gives light in watts; these factors were set by eye, per place. */
function addLight(key, scene, {type, energy, size, color, pos}) {
  const tint = new THREE.Color(...color);
  let light;
  if (key === 'roofs') {
    if (type !== 'POINT' || energy < 140) return;
    light = new THREE.PointLight(tint, energy * num('pt', 0.05), 9, 1.7);
  } else if (type === 'SUN') return;
  else if (type === 'POINT') {
    const factor = key === 'room' ? (energy > 100 ? 0.013 : 0.025) : 0.04;
    light = new THREE.PointLight(tint, energy * num(key[0] + 'pt', factor), key === 'room' ? 4 : 12, 1.8);
  } else {
    if (size > 3) return;
    const factor = key === 'room' ? 0.02 : 0.006;
    light = new THREE.PointLight(tint, energy * num(key[0] + 'area', factor), key === 'room' ? 4 : 14, 1.8);
  }
  light.position.copy(vec(pos));
  scene.add(light);
}

/** [x, z, radius, top] of each figure in the coach. */
const peopleToWalkAround = anchors =>
  Object.entries(anchors)
    .filter(([name]) => /^sh_/.test(name))
    .map(([, {c, s}]) => [c[0], c[2], (s[0] + s[2]) / 4 + 0.3, c[1] + s[1] / 2 + 0.25]);
