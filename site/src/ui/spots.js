// The dots on things worth clicking, and what happens when one is clicked.
import * as THREE from 'three';
import {$} from '../dom.js';
import {EGGS, SONGS} from '../content.js';
import {SOUND} from '../sound.js';
import {actions, state} from '../state.js';
import {homeShot} from '../move/camera.js';
import {PLACES} from '../scene/places.js';
import {camera} from '../scene/renderer.js';
import {isOnStage} from '../scene/stage.js';
import {isVisible, vec} from '../scene/util.js';
import {playSong} from './panels.js';
import {COACH_SECRETS, SPOTS} from './spot-list.js';
import {toast} from './toast.js';

const SECRETS = {...EGGS, ...COACH_SECRETS};
const ray = new THREE.Raycaster();
let shown = []; // {element, point} of each dot on screen

/**
 * The dot under a point on screen, or null. The dots let every touch, drag and scroll through to the world
 * (a drag that starts on one still turns the view), so a tap on one is found here instead.
 */
export function spotAt(x, y) {
  for (let i = shown.length - 1; i >= 0; i--) {
    const {element} = shown[i];
    if (!element.offsetParent || element.classList.contains('hid')) continue;
    if (getComputedStyle(element).visibility !== 'visible') continue;
    const box = element.getBoundingClientRect();
    if (x >= box.left && x <= box.right && y >= box.top && y <= box.bottom) return element;
  }
  return null;
}

export function hideSpots() {
  $('#spots').innerHTML = '';
  shown = [];
}

export function makeSpots(key) {
  hideSpots();
  const place = PLACES[key];
  for (const spot of SPOTS[key]) {
    const point = surfacePoint(place, key, spot.on);
    if (!point) {
      console.warn('no anchor', spot.on);
      continue;
    }
    if (place.onStage && !isOnStage(point)) continue;
    const element = document.createElement('button');
    element.className = `spot ${spot.kind}${state.found.has(spot.what) ? ' found' : ''}`;
    element.innerHTML = `<i></i><span>${spot.label}</span>`;
    element.dataset.k = spot.what;
    element.onclick = () => useSpot(spot, element.getBoundingClientRect());
    $('#spots').appendChild(element);
    shown.push({element, point});
  }
}

/** @param at where on screen it was clicked; a found secret's sticker starts there */
export function useSpot({label, kind, what}, at) {
  if (kind === 'egg') return openSecret(label, what, at);
  SOUND.tap();
  if (kind === 'go') actions.enterPlace(what);
  if (kind === 'info') actions.openPanel(what);
}

function openSecret(label, what, at) {
  const isNew = !state.found.has(what);
  state.found.add(what);
  shown.find(s => s.element.dataset.k === what)?.element.classList.add('found');
  if (isNew) {
    SOUND.found();
    throwSticker(label, at);
  } else {
    SOUND.tap();
    updateCount();
  }
  toast(SECRETS[what], isNew ? `secret ${state.found.size}` : '', true);
  if (what === 'headset' || what === 'p_lyric') actions.openPanel('songs');
  if (what === 'p_lyric') playSong(SONGS[0][2]);
}

const updateCount = () => ($('#count').textContent = state.found.size ? `${state.found.size} found` : '');

/** A found secret peels off the object as a clay sticker and flies into the counter. */
function throwSticker(label, at) {
  const sticker = document.createElement('div');
  sticker.className = 'sticker';
  sticker.textContent = label;
  const moveTo = rect => {
    sticker.style.left = rect.left + rect.width / 2 + 'px';
    sticker.style.top = rect.top + rect.height / 2 + 'px';
  };
  moveTo(at);
  document.body.appendChild(sticker);
  const counter = $('#count');
  setTimeout(() => {
    updateCount(); // before measuring: the empty counter takes no room
    moveTo(counter.getBoundingClientRect());
    sticker.style.transform = 'scale(.2) rotate(380deg)';
    sticker.style.opacity = 0;
    setTimeout(() => {
      sticker.remove();
      SOUND.stick();
      counter.classList.remove('bump');
      void counter.offsetWidth; // restarts the animation
      counter.classList.add('bump');
    }, 800);
  }, 1100);
}

/** Where a dot goes: on the side of the object that faces a visitor. */
function surfacePoint(place, key, on) {
  let center;
  let radius;
  let object = null;
  if (Array.isArray(on)) {
    center = vec(on);
    radius = key === 'roofs' ? 1.2 : 0.45;
  } else {
    object = place.scene.getObjectByName(on.replace(/\./g, '')); // names lose their dots on export
    if (!object) return null;
    const box = new THREE.Box3().setFromObject(object);
    center = box.getCenter(new THREE.Vector3());
    radius = Math.max(0.15, box.getSize(new THREE.Vector3()).length() / 2);
  }
  const eye = viewpoint(key, center);
  const distance = eye.distanceTo(center);
  ray.set(eye, center.clone().sub(eye).normalize());
  ray.far = distance + radius;
  ray.firstHitOnly = false;
  const hit =
    (object && ray.intersectObject(object, true).find(h => isVisible(h.object))) ||
    ray
      .intersectObjects(place.colliders, false)
      .find(h => isVisible(h.object) && h.distance > distance - radius);
  if (!hit) return center;
  const towardEye = eye.sub(hit.point).normalize();
  return hit.point.clone().add(towardEye.multiplyScalar(key === 'roofs' ? 0.12 : 0.04));
}

function viewpoint(key, center) {
  if (key === 'room') return vec([1.0, 1.6, -2.6]);
  if (key === 'metro') return vec([center.x - 2.5, 2.2, PLACES.metro.coach.cz]);
  return homeShot('roofs').pos.clone();
}

const projected = new THREE.Vector3();

/** Every frame: keep the dots on their objects. */
export function placeSpots() {
  for (const {element, point} of shown) {
    projected.copy(point).project(camera);
    const inView = projected.z < 1 && Math.abs(projected.x) < 1.05 && Math.abs(projected.y) < 1.05;
    element.style.display = inView ? 'flex' : 'none';
    if (!inView) continue;
    element.style.left = Math.round((projected.x * 0.5 + 0.5) * innerWidth) + 'px';
    element.style.top = Math.round((-projected.y * 0.5 + 0.5) * innerHeight) + 'px';
  }
}

let turn = 0;

/** Every frame: check three dots, in turn, for something standing in front of them. */
export function hideCoveredSpots() {
  const place = PLACES[state.place];
  if (!place?.colliders || !shown.length) return;
  for (let k = 0; k < 3; k++) {
    const {element, point} = shown[turn++ % shown.length];
    ray.set(camera.position, point.clone().sub(camera.position).normalize());
    ray.far = Math.max(0, point.distanceTo(camera.position) - 0.06);
    ray.firstHitOnly = false;
    const covered = ray.intersectObjects(place.colliders, false).some(h => isVisible(h.object));
    element.classList.toggle('hid', covered);
  }
}
