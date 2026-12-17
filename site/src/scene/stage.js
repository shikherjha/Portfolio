// The roof block as a model on a plinth, by day or by night.
import * as THREE from 'three';
import {num} from '../config.js';
import {state} from '../state.js';
import {$} from '../dom.js';
import {renderer, setGrade} from './renderer.js';
import {canvasTexture, skyTexture} from './textures.js';

const BOUNDS = {x0: -26, x1: 25.2, z0: -13.6, z1: num('sz1', 11)};
const IDENTITY = new THREE.Matrix4();

export const isOnStage = p => p.x >= BOUNDS.x0 && p.x <= BOUNDS.x1 && p.z >= BOUNDS.z0 && p.z <= BOUNDS.z1;

export function setUpStage(place, scene) {
  renderer.localClippingEnabled = true;
  const {pieces, glowing, roads} = trimToStage(scene);
  const lights = findLights(scene);
  const nightKeyPosition = lights.key.position.clone();
  scene.fog = null;

  const plinth = makePlinth();
  const ground = makeGroundShadow();
  scene.add(plinth, ground);
  const sky = {
    day: skyTexture(['#6db7d6', '#bfe0de', '#ffe3b4']),
    night: skyTexture(['#23255a', '#171740', '#0c0c26']),
  };
  const shadowMap = {day: shadowTexture('rgba(120,70,40,.42)'), night: shadowTexture('rgba(0,0,0,.55)')};

  place.setDay = day => {
    state.day = day;
    try {
      sessionStorage.setItem('tod', day ? 'day' : 'night');
    } catch {
      // storage can be blocked; the choice then lasts until the page closes
    }
    lightFor(day, lights, nightKeyPosition);
    for (const [material, strength] of glowing)
      material.emissiveIntensity = strength * (day ? num('dayglow', 0.3) : 1);
    for (const [light, strength] of lights.points) light.intensity = strength * (day ? 0.12 : 1);
    for (const [material, nightColor] of roads)
      day ? material.color.set(0x77747a) : material.color.copy(nightColor);
    plinth.material.color.set(day ? 0xb86b4c : 0x8a5645);
    ground.material.map = day ? shadowMap.day : shadowMap.night;
    ground.material.needsUpdate = true;
    scene.background = day ? sky.day : sky.night;
    place.bloom = day ? 0.04 : 0.4;
    place.exposure = day ? num('exp', 1.02) : num('exp', 1.15);
    place.toneMapping = day ? THREE.NeutralToneMapping : THREE.AgXToneMapping;
    if (state.place === 'roofs') setGrade(place);
    document.body.classList.toggle('stage-day', day);
    $('#tod').innerHTML = day ? MOON_ICON : SUN_ICON; // the button shows what you would switch to
  };

  document.body.classList.add('stage');
  place.setDay(state.day);
  place.pieces = pieces.sort((a, b) => a.distance - b.distance);
  place.onStage = true;
  place.orbit.max = 150;
  place.move.box = [
    [-95, 1.4, -95],
    [95, 60, 95],
  ];
  place.move.circle = [2, 1, 130];
  if (!$('#tilt')) document.body.appendChild(Object.assign(document.createElement('div'), {id: 'tilt'}));
}

/** Hides what stands off the plinth, cuts what crosses its edge, and lists what reacts to day and night. */
function trimToStage(scene) {
  const {x0, x1, z0, z1} = BOUNDS;
  const planes = [
    new THREE.Plane(new THREE.Vector3(1, 0, 0), -x0),
    new THREE.Plane(new THREE.Vector3(-1, 0, 0), x1),
    new THREE.Plane(new THREE.Vector3(0, 0, 1), -z0),
    new THREE.Plane(new THREE.Vector3(0, 0, -1), z1),
  ];
  const box = new THREE.Box3();
  const center = new THREE.Vector3();
  const size = new THREE.Vector3();
  const pieces = [];
  const glowing = [];
  const roads = [];
  scene.updateMatrixWorld(true);
  scene.traverse(o => {
    if (o.isPoints || o.isSprite) {
      o.visible = false;
      return;
    }
    if (!o.isMesh || !o.visible) return;
    box.setFromObject(o);
    box.getCenter(center);
    box.getSize(size);
    const big =
      Math.max(size.x, size.z) > 16 || /^(metro|cable|fairy|m_via)/.test(o.name) || o.userData.noFade;
    if (!big && !isOnStage(center)) {
      o.visible = false;
      return;
    }
    if (!big && o.parent && o.parent.matrixWorld.equals(IDENTITY)) {
      pieces.push({
        object: o,
        foot: new THREE.Vector3(center.x, box.min.y, center.z),
        rest: o.matrix.clone(),
        distance: Math.hypot(center.x, center.z),
      });
    }
    for (const material of [].concat(o.material)) {
      material.clippingPlanes = planes;
      material.clipShadows = true;
      if (material.name === 'asphalt') roads.push([material, material.color.clone()]);
      const glows = material.emissive && (material.emissiveMap || material.emissive.getHex());
      if (glows && !glowing.some(([known]) => known === material))
        glowing.push([material, material.emissiveIntensity]);
    }
  });
  return {pieces, glowing, roads};
}

function findLights(scene) {
  const lights = {points: []};
  scene.traverse(o => {
    if (o.isDirectionalLight && o.castShadow) lights.key = o;
    else if (o.isDirectionalLight) lights.rim = o;
    else if (o.isHemisphereLight) lights.hemi = o;
    else if (o.isPointLight) lights.points.push([o, o.intensity]);
  });
  return lights;
}

function lightFor(day, {key, rim, hemi}, nightKeyPosition) {
  if (day) {
    key.color.set(0xfff1dc);
    key.intensity = num('sun', 4.2);
    key.position.set(-30, 36, 26);
    rim.color.set(0xbcd4ff);
    rim.intensity = 0.7;
    hemi.color.set(0xe6efff);
    hemi.groundColor.set(0xd2ad8c);
    hemi.intensity = num('dhemi', 1.25);
  } else {
    key.color.set(0xaebfff);
    key.intensity = num('moon', 1.9);
    key.position.copy(nightKeyPosition);
    rim.color.set(0x7a8cff);
    rim.intensity = num('rim', 0.5);
    hemi.color.set(0x5a6fc8);
    hemi.groundColor.set(0x2a1d16);
    hemi.intensity = 1.25;
  }
}

const stageSize = () => ({
  width: BOUNDS.x1 - BOUNDS.x0,
  depth: BOUNDS.z1 - BOUNDS.z0,
  cx: (BOUNDS.x0 + BOUNDS.x1) / 2,
  cz: (BOUNDS.z0 + BOUNDS.z1) / 2,
});

/** The clay slab under the block: a rounded rectangle with a soft edge. */
function makePlinth() {
  const {width, depth, cx, cz} = stageSize();
  const r = 2.6;
  const x = width / 2 + 0.7;
  const z = depth / 2 + 0.7;
  const outline = new THREE.Shape();
  outline.moveTo(-x + r, -z);
  outline.lineTo(x - r, -z);
  outline.quadraticCurveTo(x, -z, x, -z + r);
  outline.lineTo(x, z - r);
  outline.quadraticCurveTo(x, z, x - r, z);
  outline.lineTo(-x + r, z);
  outline.quadraticCurveTo(-x, z, -x, z - r);
  outline.lineTo(-x, -z + r);
  outline.quadraticCurveTo(-x, -z, -x + r, -z);
  const geometry = new THREE.ExtrudeGeometry(outline, {
    depth: 2.4,
    bevelEnabled: true,
    bevelSize: 0.35,
    bevelThickness: 0.35,
    bevelSegments: 5,
    curveSegments: 12,
  });
  const plinth = new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({color: 0xb86b4c, roughness: 0.85}));
  plinth.rotation.x = Math.PI / 2;
  plinth.position.set(cx, -0.62, cz);
  plinth.receiveShadow = plinth.castShadow = true;
  plinth.name = 'stage_plinth';
  return plinth;
}

const shadowTexture = middle =>
  canvasTexture(256, 256, g => {
    const gradient = g.createRadialGradient(128, 128, 30, 128, 128, 128);
    gradient.addColorStop(0, middle);
    gradient.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = gradient;
    g.fillRect(0, 0, 256, 256);
  });

function makeGroundShadow() {
  const {width, depth, cx, cz} = stageSize();
  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(width * 2.1, depth * 2.6),
    new THREE.MeshBasicMaterial({transparent: true, depthWrite: false, toneMapped: false}),
  );
  ground.rotation.x = -Math.PI / 2;
  ground.position.set(cx, -3.3, cz);
  ground.name = 'stage_shadow';
  return ground;
}

const MOON_ICON =
  '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M20 14A8 8 0 1 1 10 4a6 6 0 0 0 10 10z"/></svg>';
const SUN_ICON =
  '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>';
