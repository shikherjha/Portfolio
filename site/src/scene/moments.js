// Clicking a startup on the roof plays its clay moment, right there in the scene, with a short card below.
import * as THREE from 'three';
import {PANELS} from '../content.js';
import {$} from '../dom.js';
import {SOUND} from '../sound.js';
import {actions, state} from '../state.js';
import {fly, lensFov} from '../move/camera.js';
import {rollCredits} from './cinema.js';
import {choreography, findPieces, hidePieces, paintShopName, pieces} from './moment-props.js';
import {PLACES} from './places.js';
import {camera, controls} from './renderer.js';

const GROUPS = {storeos: 'sto', signal: 'sig', samora: 'sam', films: 'cin'};
const LINES = {
  storeos: [
    'storeOS',
    'My startup. You say what you sell, and a live store is up in under two minutes. 100 brands on the waitlist.',
  ],
  signal: [
    'Signal',
    'My startup. It finds the jobs you can actually get, then fills the application. 500+ people use it, 30+ pay for it.',
  ],
  films: [
    'Bedsheet Cinema',
    "A bedsheet on the roof and the films I'd watch again. The list is rolling on the sheet.",
  ],
  samora: [
    'Samora AI · YC W26',
    'Joined as an intern in June, ended up on the founding team. I built the first agent harness and the medical chronology engine.',
  ],
};
const SHOP_BUILT_MS = 2200; // a new shop name skips ahead to the board going up

let current = null; // a key of `pieces` while a moment is on
let startedAt = 0;
let cameBy = null; // where the camera stood before, to fly back to
let orbitLimits = null;
let cameFromRide = false;

export function setUpMoments(place, scene) {
  findPieces(scene);
  place.ticks.push(now => {
    if (current) choreography[current]?.((now - startedAt) / 1000, now);
  });
}

export const hasMoment = key => !!GROUPS[key] && state.place === 'roofs' && pieces[GROUPS[key]].length > 0;

/** The ride opened this moment, so scrolling should close it and carry on. */
export const momentInterruptsRide = () => !!current && cameFromRide;

export async function playMoment(key) {
  const group = GROUPS[key];
  if (!group || !pieces[group].length) return;
  if (current) stopMoment(true);
  SOUND.tap();
  if (state.riding) {
    cameFromRide = true;
    actions.stopRide({quiet: true});
  }
  hidePieces(group);
  cameBy = cameBy || {pos: camera.position.clone(), tgt: controls.target.clone()};
  current = group;
  showCard(key);
  document.body.classList.add('moment');
  state.inMoment = state.busy = true;
  freeTheOrbit();
  controls.enabled = false;
  await fly(frameShot(group), 1500);
  if (current !== group) return;
  controls.enabled = true;
  startedAt = performance.now();
  if (group === 'cin') rollCredits(true); // the full list, as end credits on the sheet
}

/** @param quick leave the camera where it is, because something else is about to take it */
export function stopMoment(quick) {
  if (!current) return;
  hidePieces(current);
  if (current === 'cin') rollCredits(false);
  current = null;
  $('#mo').classList.remove('on');
  document.body.classList.remove('moment');
  state.inMoment = state.busy = false;
  if (orbitLimits) {
    Object.assign(controls, orbitLimits);
    orbitLimits = null;
  }
  if (quick || !cameBy) return;
  const back = cameBy;
  cameBy = null;
  controls.enabled = false;
  fly(back, 1300).then(() => {
    if (current || state.riding) return;
    controls.enabled = true;
    if (cameFromRide) {
      cameFromRide = false;
      actions.startRide();
    }
  });
}

/** Leave at once, without flying home: the ride or another place is taking the camera. */
export function dropMoment() {
  const wasRiding = cameFromRide;
  if (current) stopMoment(true);
  cameBy = null;
  cameFromRide = false;
  return wasRiding;
}

/** The framing may break the roof's own orbit limits, so they are lifted until the moment ends. */
function freeTheOrbit() {
  const {minDistance, maxDistance, minPolarAngle, maxPolarAngle} = controls;
  orbitLimits = orbitLimits || {minDistance, maxDistance, minPolarAngle, maxPolarAngle};
  Object.assign(controls, {
    minDistance: 0,
    maxDistance: Infinity,
    minPolarAngle: 0,
    maxPolarAngle: Math.PI,
  });
}

/** Fits the pieces in view and leaves room below them for the card. */
function frameShot(group) {
  const box = new THREE.Box3();
  if (group === 'cin') box.setFromObject(pieces.cin[0]);
  else for (const o of pieces[group]) if (!/ball/.test(o.name)) box.expandByObject(o);
  const sign = group === 'sto' && PLACES.roofs.scene.getObjectByName('sos_store');
  if (sign) box.expandByObject(sign);

  const center = box.getCenter(new THREE.Vector3());
  const size = box.getSize(new THREE.Vector3());
  const halfView = Math.tan((lensFov(34) * Math.PI) / 180 / 2);
  const narrow = Math.min(1, camera.aspect);
  const tgt = center.clone();

  if (group === 'cin') {
    const toward = new THREE.Vector3(); // straight at the sheet, from the side the camera is on
    const axis = size.x < size.z ? 'x' : 'z';
    toward[axis] = Math.sign(camera.position[axis] - center[axis]) || 1;
    toward.y = 0.1;
    toward.normalize();
    const distance = Math.max(3, (Math.max(size.x, size.z) / 2 / halfView / narrow) * 1.25 + 0.4);
    tgt.y -= size.y * 0.12;
    return {pos: tgt.clone().addScaledVector(toward, distance), tgt, lens: 34};
  }
  const toward = new THREE.Vector3(group === 'sto' ? 0.38 : 0.22, 0.3, 1).normalize();
  const radius = Math.max(size.x, size.y * 1.6) / 2;
  const distance = Math.max(4.5, (radius / halfView / narrow) * 1.3);
  tgt.y -= size.y * 0.28;
  return {pos: tgt.clone().addScaledVector(toward, distance), tgt, lens: 34};
}

function showCard(key) {
  const [title, line] = LINES[key];
  const links = (PANELS[key].body.match(/<p class="links">([\s\S]*?)<\/p>/) || [, ''])[1];
  const form =
    key === 'storeos'
      ? `<form id="mof"><input maxlength="26" placeholder="What do you sell?" aria-label="What do you sell?" autocomplete="off"><button>Build it</button></form>`
      : '';
  const more = key === 'films' ? '' : `<a href="#" data-full="${key}">The details</a>`; // the films' list rolls on the sheet
  const card = $('#mo');
  card.innerHTML =
    `<button class="x" aria-label="Close">×</button><h3>${title}</h3><p>${line}</p>` +
    `${form}<div class="links">${links}${more}</div>`;
  card.classList.add('on');
}

document.addEventListener('click', e => {
  if (!e.target.closest('#mo')) return;
  if (e.target.closest('.x')) return stopMoment();
  const article = e.target.closest('a[data-work]');
  if (article) {
    e.preventDefault();
    actions.openWork(article.dataset.work);
  }
  const details = e.target.closest('a[data-full]');
  if (details) {
    e.preventDefault();
    stopMoment(true);
    actions.openPanel(details.dataset.full, true);
  }
});
document.addEventListener('submit', e => {
  if (e.target.id !== 'mof') return;
  e.preventDefault();
  const product = e.target.querySelector('input').value.trim();
  if (!product) return;
  paintShopName(product);
  startedAt = performance.now() - SHOP_BUILT_MS;
});
addEventListener('keydown', e => {
  if (e.key === 'Escape') stopMoment();
});
