// What the page adds to the roof model: night light, signs at the edge of the world, the lane banner.
import * as THREE from 'three';
import {num} from '../config.js';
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
  addLaneBanner(scene);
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
 * Real cloth from Blender, on its rope between two hooks. The page prints it: a Delhi welcome in Hindi,
 * with an English line for the person the link was sent to.
 */
function addLaneBanner(scene) {
  const banner = scene.getObjectByName('lane_banner');
  if (!banner) return;
  const W = 1600;
  const H = 320;
  const map = canvasTexture(W, H, () => {});
  map.flipY = false;
  banner.traverse(o => {
    if (o.isMesh)
      o.material = new THREE.MeshStandardMaterial({
        map,
        roughness: 0.9,
        side: THREE.DoubleSide,
        emissive: 0xffffff,
        emissiveMap: map,
        emissiveIntensity: 0.28,
      });
  });
  const draw = () => {
    printBanner(map.image.getContext('2d'), W, H, visitor ? visitor.name : 'whoever you are');
    map.needsUpdate = true;
  };
  draw();
  document.fonts?.ready.then(draw); // again once the Hindi letters have arrived
}

function printBanner(g, W, H, who) {
  const cloth = g.createLinearGradient(0, 0, 0, H);
  cloth.addColorStop(0, '#ff9a1f');
  cloth.addColorStop(1, '#f05a12');
  g.fillStyle = cloth;
  g.fillRect(0, 0, W, H);

  g.fillStyle = '#ffe9b8'; // little triangles along both edges
  for (let x = 0; x < W; x += 44) {
    for (const [edge, tip] of [
      [0, 20],
      [H, H - 20],
    ]) {
      g.beginPath();
      g.moveTo(x, edge);
      g.lineTo(x + 22, tip);
      g.lineTo(x + 44, edge);
      g.fill();
    }
  }
  g.fillStyle = 'rgba(255,255,255,.14)';
  for (let i = 0; i < 9; i++) {
    g.beginPath();
    g.arc(120 + i * 180, H / 2, 150, 0, 7);
    g.fill();
  }

  const welcome = 'हार्दिक स्वागत!';
  g.textAlign = 'left';
  g.textBaseline = 'middle';
  g.font = '700 128px "Tiro Devanagari Hindi", serif';
  g.lineWidth = 14;
  g.strokeStyle = '#7a1d06';
  g.lineJoin = 'round';
  g.strokeText(welcome, 60, 150);
  g.fillStyle = '#fff8e6';
  g.fillText(welcome, 60, 150);

  g.save(); // the name is on a slip of paper stuck on at a slight angle
  g.translate(900 + 320, 138);
  g.rotate(-0.035);
  g.fillStyle = 'rgba(70,20,0,.35)';
  g.fillRect(-318, -78, 648, 168);
  g.fillStyle = '#fff';
  g.fillRect(-326, -88, 648, 168);
  g.fillStyle = '#14110d';
  g.textAlign = 'center';
  g.font = '700 46px Inter, sans-serif';
  g.fillText('A very warm welcome,', -2, -36);
  g.font = `800 ${who.length > 22 ? 44 : 58}px "Baloo 2", sans-serif`;
  g.fillStyle = '#d8461a';
  g.fillText(who, -2, 26, 600);
  g.restore();

  g.fillStyle = '#22150d';
  g.font = '800 42px Inter, sans-serif';
  g.textAlign = 'left';
  g.fillText('from the whole flat · New Delhi', 64, 266);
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
