// One canvas, one camera, one post-processing chain. Places only swap the scene inside it.
import * as THREE from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {EffectComposer} from 'three/addons/postprocessing/EffectComposer.js';
import {RenderPass} from 'three/addons/postprocessing/RenderPass.js';
import {UnrealBloomPass} from 'three/addons/postprocessing/UnrealBloomPass.js';
import {OutputPass} from 'three/addons/postprocessing/OutputPass.js';
import {LOW, num, params} from '../config.js';

function createRenderer() {
  try {
    return new THREE.WebGLRenderer({antialias: !LOW, powerPreference: 'high-performance'});
  } catch (error) {
    location.replace('/lite?nogl=1'); // no WebGL: the plain page has the same facts
    throw error;
  }
}

export const renderer = createRenderer();
renderer.setPixelRatio(Math.min(devicePixelRatio, LOW ? 1.5 : 1.75));
renderer.setSize(innerWidth, innerHeight);
renderer.toneMapping = THREE.AgXToneMapping;
renderer.toneMappingExposure = +(params.get('exp') || 1);
renderer.shadowMap.enabled = !LOW;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
document.body.prepend(renderer.domElement);

export const canvas = renderer.domElement;

export const camera = new THREE.PerspectiveCamera(30, innerWidth / innerHeight, 0.05, 1500);

export const controls = new OrbitControls(camera, canvas);
controls.enableDamping = true;
controls.dampingFactor = 0.16;
controls.enablePan = false;

const composer = new EffectComposer(renderer);
const renderPass = new RenderPass(new THREE.Scene(), camera);
export const bloom = new UnrealBloomPass(new THREE.Vector2(innerWidth, innerHeight), 0.4, 0.6, 0.85);
composer.addPass(renderPass);
composer.addPass(bloom);
composer.addPass(new OutputPass());

export const render = () => composer.render();

/**
 * Compiles the shaders `object` will need, as the frame will draw it (into the effect buffer, lit by
 * `scene`), so the first frame it is seen doesn't stall. Resolves when the GPU has finished.
 */
export function compileAhead(object, scene = object) {
  const previous = renderer.getRenderTarget();
  renderer.setRenderTarget(composer.readBuffer);
  try {
    return renderer.compileAsync(object, camera, scene);
  } finally {
    renderer.setRenderTarget(previous);
  }
}

export function setSize(width, height) {
  renderer.setSize(width, height);
  composer.setSize(width, height);
}

/** The light of a place: its exposure, glow and film response. */
export function setGrade(place, bloomStrength = place.bloom) {
  bloom.strength = bloomStrength;
  renderer.toneMappingExposure = place.exposure;
  renderer.toneMapping = place.toneMapping || THREE.AgXToneMapping;
}

export function setScene(place) {
  renderPass.scene = place.scene;
  setGrade(place, num('bloom', place.bloom));
}

/** Pointer position in the -1..1 square that raycasting wants. */
export const pointerNdc = event =>
  new THREE.Vector2((event.clientX / innerWidth) * 2 - 1, (-event.clientY / innerHeight) * 2 + 1);
