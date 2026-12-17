// What the page adds to the roof model: night light, signs at the edge of the world, the kite in the lane wire.
import * as THREE from 'three';
import {REDUCED_MOTION, num} from '../config.js';
import {EDGE} from '../content.js';
import {visitor} from '../visitor.js';
import {addCinema} from './cinema.js';
import {setUpMoments} from './moments.js';
import {addPhoneCalls} from './phone-calls.js';
import {loadRoofMe} from './roof-me.js';
import {addHoardings} from './roof-signs.js';
import {moonSprite, stars} from './sky.js';
import {canvasTexture, wrapText} from './textures.js';

export function dressRoofs(place, scene) {
  addHoardings(place, scene);
  addCinema(place, scene);
  setUpMoments(place, scene);
  loadRoofMe(place, scene); // comes in a moment later and takes over from the still figure
  addNightLight(scene);
  addPhoneCalls(place, scene);
  addEdgeSigns(scene);
  addLaneKite(place, scene);
  fadeToBlack(scene);
}

function addNightLight(scene) {
  const toMoon = new THREE.Vector3(0.55, 0.2, -0.81).normalize();
  const moon = moonSprite();
  moon.position.copy(toMoon.clone().multiplyScalar(420));
  moon.scale.setScalar(110);
  scene.add(moon, stars(1400, 900));

  const moonlight = new THREE.DirectionalLight(0xaebfff, num('moon', 1.5));
  moonlight.position.set(-26, 34, 18);
  moonlight.target.position.set(2, 4, 0);
  moonlight.castShadow = true;
  moonlight.shadow.mapSize.set(4096, 4096);
  Object.assign(moonlight.shadow.camera, {left: -30, right: 30, top: 30, bottom: -30, near: 1, far: 120});
  moonlight.shadow.bias = -0.0003;
  moonlight.shadow.normalBias = 0.05;
  moonlight.shadow.radius = 3;

  const rim = new THREE.DirectionalLight(0x7a8cff, num('rim', 0.5));
  rim.position.copy(toMoon.clone().multiplyScalar(60));
  scene.add(moonlight, moonlight.target, rim);
  scene.add(new THREE.HemisphereLight(0x4258a8, 0x2a1d16, num('hemi', 0.9)));
}

/** Painted signs on the dark blocks where the map ends. */
function addEdgeSigns(scene) {
  EDGE.forEach((text, i) => {
    const angle = -2.3 + i * 0.78;
    const radius = 33 + (i % 2) * 3;
    const sign = signBoard(text, 6.5, 1.4);
    sign.userData.noFade = true;
    sign.position.set(2 + Math.cos(angle) * radius, 5 + (i % 3) * 1.6, 1 + Math.sin(angle) * radius);
    sign.lookAt(2, sign.position.y, 1);
    scene.add(sign);
  });
}

function signBoard(text, width, height) {
  const map = canvasTexture(1024, 220, (g, W, H) => {
    g.fillStyle = '#f2c230';
    g.fillRect(0, 0, W, H);
    g.strokeStyle = '#1b1b1b';
    g.lineWidth = 10;
    g.strokeRect(12, 12, W - 24, H - 24);
    g.fillStyle = '#1b1b1b';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.font = '56px "Yatra One"';
    wrapText(g, text, W / 2, H / 2 + 4, W - 90, 62);
    g.globalAlpha = 0.12;
    for (let i = 0; i < 260; i++)
      g.fillRect(Math.random() * W, Math.random() * H, 2 + Math.random() * 6, 1 + Math.random() * 3);
  });
  const material = new THREE.MeshStandardMaterial({
    map,
    roughness: 0.9,
    emissive: 0xffffff,
    emissiveMap: map,
    emissiveIntensity: 0.22,
    side: THREE.DoubleSide,
  });
  return new THREE.Mesh(new THREE.PlaneGeometry(width, height), material);
}

/**
 * A cut kite caught in the wire along the lane (modelled in blender/moments.py). The page writes on its paper in
 * marker: the name from the link, or a hello for anyone. It tugs in the breeze; a tap lets it go, and it's back
 * on the wire a little later.
 */
const kite = {rig: null, home: null, flewAt: 0};

function addLaneKite(place, scene) {
  const paper = scene.getObjectByName('lane_kite');
  if (!paper) return;
  const map = canvasTexture(512, 512, () => {});
  map.flipY = false;
  map.anisotropy = 4;
  paper.traverse(o => {
    if (o.isMesh)
      o.material = new THREE.MeshStandardMaterial({map, roughness: 0.85, side: THREE.DoubleSide, emissive: 0xffffff, emissiveMap: map, emissiveIntensity: 0.22});
  });
  const draw = () => {
    writeOnKite(map.image.getContext('2d'), visitor ? visitor.name : 'whoever you are');
    map.needsUpdate = true;
  };
  draw();
  document.fonts?.load('700 80px Caveat').then(draw, () => {}); // again once the marker hand has arrived

  // everything of the kite swings from where its string loops over the wire
  scene.updateMatrixWorld(true);
  const parts = [];
  scene.traverse(o => {
    if (/^lane_kite/.test(o.name) && !/^lane_kite/.test(o.parent?.name || '')) parts.push(o);
  });
  const string = scene.getObjectByName('lane_kite_string');
  const top = new THREE.Box3().setFromObject(paper);
  const hook = new THREE.Vector3((top.min.x + top.max.x) / 2, string ? new THREE.Box3().setFromObject(string).max.y : top.max.y, (top.min.z + top.max.z) / 2);
  const rig = new THREE.Group();
  rig.name = 'kite_rig';
  rig.position.copy(hook);
  scene.add(rig);
  rig.updateMatrixWorld(true);
  for (const part of parts) rig.attach(part);
  kite.rig = rig;
  kite.home = hook.clone();
  place.ticks.push(now => swayKite(now / 1000));
}

function swayKite(t) {
  const {rig, home, flewAt} = kite;
  if (flewAt) {
    const k = (performance.now() - flewAt) / 1000;
    if (k < 6) {
      // up and away on a gust, turning as it goes
      const up = Math.pow(k, 1.5) * 1.9;
      rig.position.set(home.x + k * 1.4 + Math.sin(k * 2) * 0.3, home.y + up, home.z - k * 0.5);
      rig.rotation.set(Math.sin(k * 3) * 0.2, k * 0.4, Math.sin(k * 2.4) * 0.5);
      rig.visible = k < 5.6;
      return;
    }
    if (k < 14) return void (rig.visible = false);
    // another one has caught on the wire: it drops in from above and settles
    const d = Math.min(1, (k - 14) / 1.4);
    const fall = 1 - d;
    rig.visible = true;
    rig.position.set(home.x, home.y + fall * fall * 3, home.z);
    rig.rotation.set(0, 0, Math.sin(d * 9) * 0.25 * fall);
    if (d >= 1) kite.flewAt = 0;
    return;
  }
  if (REDUCED_MOTION) return;
  const gust = 0.5 + 0.5 * Math.sin(t * 0.23);
  rig.rotation.set(Math.sin(t * 0.9) * 0.05 * gust, 0, Math.sin(t * 1.3) * 0.07 * gust + Math.sin(t * 3.1) * 0.025);
}

/** A tap on the kite: it tugs free. */
export function letKiteGo() {
  if (!kite.rig || kite.flewAt) return;
  kite.flewAt = performance.now();
}

/** Paper patang, two colours split across the middle, and the hello in marker across the cross-stick. */
function writeOnKite(g, who) {
  const S = 512;
  g.fillStyle = '#ff5fa2';
  g.fillRect(0, 0, S, S);
  g.fillStyle = '#ffd23f';
  g.beginPath();
  g.moveTo(0, S / 2);
  g.lineTo(S / 2, 0);
  g.lineTo(S, S / 2);
  g.closePath();
  g.fill();
  g.save();
  g.translate(S / 2, S / 2 + 38);
  g.rotate(-0.12);
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillStyle = '#1a0a14';
  g.font = '700 76px Caveat, "Baloo 2", cursive';
  g.fillText('Hi,', -110, -62);
  const size = who.length > 14 ? 62 : who.length > 8 ? 84 : 108;
  g.font = `700 ${size}px Caveat, "Baloo 2", cursive`;
  g.fillText(who, 0, 24, 400);
  g.restore();
}

/** A diorama: every material fades to pitch black past a radius around the block. */
function fadeToBlack(scene) {
  const circle = {value: new THREE.Vector4(2, 1, num('r0', 24), num('r1', 34))}; // x, z, fade from, fade to
  const done = new Set();
  const patch = material => {
    if (!material || done.has(material)) return;
    done.add(material);
    const previous = material.onBeforeCompile;
    material.onBeforeCompile = (shader, renderer) => {
      previous?.call(material, shader, renderer);
      shader.uniforms.uCircle = circle;
      shader.vertexShader =
        'varying vec2 vWorldXZ;\n' +
        shader.vertexShader.replace(
          '#include <project_vertex>',
          '#include <project_vertex>\n  vWorldXZ = (modelMatrix * vec4(transformed, 1.0)).xz;',
        );
      shader.fragmentShader =
        'uniform vec4 uCircle; varying vec2 vWorldXZ;\n' +
        shader.fragmentShader.replace(
          '#include <dithering_fragment>',
          '#include <dithering_fragment>\n  gl_FragColor.rgb *= 1.0 - smoothstep(uCircle.z, uCircle.w, length(vWorldXZ - uCircle.xy));',
        );
    };
    material.customProgramCacheKey = () => 'diorama';
    material.needsUpdate = true;
  };
  scene.traverse(o => {
    if (o.isMesh && !o.userData.noFade && !o.isInstancedMesh) [].concat(o.material).forEach(patch);
  });
}
