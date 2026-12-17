// The ride: scrolling carries the camera over the roof, into the room and onto the Metro.
// `position` runs from 0 to the last stop; between two whole numbers the camera is between two stops.
import * as THREE from 'three';
import {LOW, PHONE, params} from '../config.js';
import {$} from '../dom.js';
import {state} from '../state.js';
import {build, buildInTurn} from '../scene/build.js';
import {dropMoment} from '../scene/moments.js';
import {PLACES} from '../scene/places.js';
import {camera, controls} from '../scene/renderer.js';
import {showPlace} from '../scene/show-place.js';
import {clamp, vec} from '../scene/util.js';
import {hideHint, showHint} from '../ui/hint.js';
import {keycaps} from '../ui/keycaps.js';
import {closePanel} from '../ui/panels.js';
import {buildRail, markRail, placeMark, showCaption} from '../ui/ride-captions.js';
import {makeSpots} from '../ui/spots.js';
import {applyOrbit, cancelFlight, ease, lensFov, roomStand, settle} from './camera.js';
import {pendingStep} from './collisions.js';
import {STOPS, firstStopOf, lastStopOf} from './ride-stops.js';
import {walkInClose} from './walk.js';

const LAST = STOPS.length - 1;
const fade = $('#fade');
const smooth = t => t * t * (3 - 2 * t);

let position = 0;
let wanted = 0;
let jumpTo = null; // a far stop: fade out, then appear there
let veil = 0; // how black the fade of a jump is
let takeover = 1; // 0 to 1 while the camera glides from where the visitor left it onto the ride
let takeoverFrom = null;
let callCloseness = 0; // 0 to 1 as the camera moves in on virtual me
let calling = false;
let hasScrolled = false;
let heading = 1; // which way the ride last went, for building ahead on phones
const pointer = {x: 0, y: 0, easedX: 0, easedY: 0};

// shots depend on the window's shape, so they are kept until it changes
const shots = new Map();
addEventListener('resize', () => shots.clear());
function shotAt(index) {
  if (!shots.has(index)) shots.set(index, STOPS[index].shot());
  const {pos, tgt, lens} = shots.get(index);
  return {pos: pos.clone(), tgt: tgt.clone(), fov: lensFov(lens)};
}

const isBuilt = place => !!PLACES[place].scene;

/** Put a place on screen, unless it is there already. */
function enter(key) {
  if (state.place === key || !isBuilt(key)) return;
  closePanel();
  const place = showPlace(key);
  $('#back').style.display = 'none';
  place.eye = shotAt(firstStopOf(key)).pos.y;
  makeSpots(key);
}

function setFadeTitle(key) {
  const [title, subtitle] = PLACES[key].title;
  fade.querySelector('h3').textContent = title;
  fade.querySelector('small').textContent = subtitle;
}

/** Go to a stop: ride there if it is near, else fade. */
function go(index) {
  if (!state.riding || calling) return;
  closePanel();
  heading = Math.sign(index - position) || heading;
  if (STOPS[index].place === state.place && Math.abs(index - position) < 3.5) wanted = index;
  else jumpTo = index;
}

/** One stop forward or back. */
export function rideBy(direction) {
  if (calling) return;
  closePanel();
  wanted = clamp(Math.round(wanted) + direction, 0, LAST);
  if (!hasScrolled) {
    hasScrolled = true;
    hideHint();
  }
}

/** The camera sways a little with the pointer. Both run from -1 to 1. */
export function swayWith(x, y) {
  pointer.x = x;
  pointer.y = y;
}

function start() {
  if (ride.off || state.riding) return;
  dropMoment();
  cancelFlight();
  state.flying = false;
  PLACES.roofs.freeFlight = false;
  document.body.classList.remove('flying');
  keycaps.hide();
  state.riding = true;
  document.body.classList.add('tour');
  controls.enabled = false;
  pendingStep.set(0, 0, 0);
  takeoverFrom = {pos: camera.position.clone(), tgt: controls.target.clone(), fov: camera.fov};
  takeover = 0;
  position = wanted = clamp(Math.round(position), firstStopOf(state.place), lastStopOf(state.place));
  $('#free').setAttribute('aria-checked', 'false');
  showHint(PHONE ? 'Swipe up to take the ride ↑' : 'Scroll to take the ride ↓', !hasScrolled);
  // phones build a place only as the ride nears it (buildAhead); everything else has all three
  if (!LOW) buildInTurn(['room', 'metro']);
}

/**
 * Phones: start building a place two stops before the ride reaches it, so it rarely waits at a doorway.
 * Only ahead, in the way the visitor is going: behind them is the place a phone has just freed.
 */
function buildAhead() {
  if (Math.abs(wanted - position) > 0.05) heading = Math.sign(wanted - position);
  const from = heading > 0 ? Math.floor(position) : Math.ceil(position);
  for (let k = 1; k <= 2; k++) {
    const stop = STOPS[clamp(from + k * heading, 0, LAST)];
    if (!isBuilt(stop.place)) build(stop.place).catch(() => {}); // build() logs it and tries again later
  }
}

/** @param quiet no keycaps: a moment is about to play, not a walk */
function stop({quiet = false} = {}) {
  if (!state.riding) return;
  state.riding = false;
  document.body.classList.remove('tour', 'riding', 'capon');
  showCaption(-1);
  fade.style.opacity = 0;
  if (state.place === 'room' && camera.position.z > -0.75) {
    const stand = roomStand();
    camera.position.copy(stand.pos);
    controls.target.copy(stand.tgt);
  }
  applyOrbit(PLACES[state.place]);
  settle();
  controls.enabled = true;
  controls.update();
  if (!quiet && state.place === 'roofs' && innerWidth <= 700 && !PLACES.roofs.freeFlight) {
    // from the opening view, into the "That's me" shot on his roof; from any other roof stop, walk from there
    const atOverview = Math.round(position) === firstStopOf('roofs');
    walkInClose(atOverview ? STOPS.find(s => s.name === 'Me').shot() : null);
  }
  $('#back').style.display = state.place === 'roofs' ? 'none' : 'block';
  $('#free').setAttribute('aria-checked', 'true');
  if (!state.inMoment && !quiet) keycaps.show();
  showHint('', false);
}

/** On a call the camera goes to the him who is already on the phone, at the end of the coach. */
function setCalling(on) {
  if (on) {
    if (!state.riding) start();
    closePanel();
    go(LAST);
  }
  calling = on;
}

function callShot() {
  const isTall = innerWidth < innerHeight;
  return isTall
    ? {pos: vec([-1.05, 2.5, 2.5]), tgt: vec([-3.15, 1.62, 0.9]), fov: 50}
    : {pos: vec([-1.0, 2.45, 2.35]), tgt: vec([-3.0, 1.92, 0.72]), fov: 46};
}

/** How far the ride may go now: never into a place that hasn't loaded, in either direction. */
function reachable() {
  let low = 0;
  let high = LAST;
  for (let i = Math.max(0, Math.floor(position)); i < LAST; i++)
    if (STOPS[i].place !== STOPS[i + 1].place && !isBuilt(STOPS[i + 1].place)) {
      high = i + 0.4;
      break;
    }
  for (let i = Math.min(LAST, Math.ceil(position)); i > 0; i--)
    if (STOPS[i].place !== STOPS[i - 1].place && !isBuilt(STOPS[i - 1].place)) {
      low = i - 0.4;
      break;
    }
  return [low, high];
}

function stepJump(dt) {
  if (jumpTo == null) {
    veil = Math.max(0, veil - dt * 1.8);
    return;
  }
  veil = Math.min(1, veil + dt * 3.2);
  const {place} = STOPS[jumpTo];
  setFadeTitle(place);
  if (!isBuilt(place)) build(place).catch(() => {}); // a failed build is tried again every few seconds
  if (veil < 1 || !isBuilt(place)) return;
  enter(place);
  position = wanted = jumpTo;
  jumpTo = null;
  takeover = 1;
}

/** The camera for the current position, and how black the cut between two places is. */
function shotNow(forward) {
  const i = Math.min(LAST - 1, Math.floor(position));
  const part = position - i;
  const here = STOPS[i];
  const next = STOPS[i + 1];
  if (here.place === next.place) {
    enter(here.place);
    const a = shotAt(i);
    const b = shotAt(i + 1);
    const k = smooth(part);
    return {
      cut: 0,
      shot: {pos: a.pos.lerp(b.pos, k), tgt: a.tgt.lerp(b.tgt, k), fov: a.fov + (b.fov - a.fov) * k},
    };
  }
  // between places: push in, black, ease out
  const cut = clamp(2 - Math.abs(part - 0.5) * 6, 0, 1);
  if (jumpTo == null) setFadeTitle((forward ? next : here).place);
  if (part < 0.5) {
    enter(here.place);
    const shot = shotAt(i);
    shot.pos.lerp(shot.tgt, 0.4 * smooth(part * 2));
    return {cut, shot};
  }
  enter(next.place);
  const shot = shotAt(i + 1);
  shot.fov *= 1 + 0.12 * (1 - smooth(part * 2 - 1));
  return {cut, shot};
}

const right = new THREE.Vector3();

function sway(shot, dt) {
  pointer.easedX += (pointer.x - pointer.easedX) * Math.min(1, dt * 3);
  pointer.easedY += (pointer.y - pointer.easedY) * Math.min(1, dt * 3);
  const reach = Math.min(60, shot.pos.distanceTo(shot.tgt));
  right.subVectors(shot.tgt, shot.pos).cross(camera.up).normalize();
  shot.pos.addScaledVector(right, pointer.easedX * reach * 0.03);
  shot.pos.y -= pointer.easedY * reach * 0.014;
}

/** Called every frame. */
function step(dt) {
  if (!state.riding || !state.place) return;
  if (LOW) buildAhead();
  stepJump(dt);
  const goal = clamp(wanted, ...reachable());
  const distance = goal - position;
  position += distance * (1 - Math.exp(-dt * 4.2));
  if (Math.abs(goal - position) < 1e-4) position = goal;

  const {shot, cut} = shotNow(distance >= 0);
  if (takeover < 1) {
    takeover = Math.min(1, takeover + dt / 1.1);
    const k = ease(takeover);
    shot.pos.lerpVectors(takeoverFrom.pos, shot.pos, k);
    shot.tgt.lerpVectors(takeoverFrom.tgt, shot.tgt, k);
    shot.fov = takeoverFrom.fov + (shot.fov - takeoverFrom.fov) * k;
  }
  if (!PHONE) sway(shot, dt);
  const atCall = calling && state.place === 'metro' && jumpTo == null;
  callCloseness = clamp(callCloseness + (atCall ? dt : -dt) / 1.3, 0, 1);
  if (callCloseness > 0 && state.place === 'metro') {
    const close = callShot();
    const k = ease(callCloseness);
    shot.pos.lerp(close.pos, k);
    shot.tgt.lerp(close.tgt, k);
    shot.fov += (close.fov - shot.fov) * k;
  }
  camera.position.copy(shot.pos);
  controls.target.copy(shot.tgt);
  if (Math.abs(camera.fov - shot.fov) > 0.01) {
    camera.fov = shot.fov;
    camera.updateProjectionMatrix();
  }
  camera.lookAt(shot.tgt);
  fade.style.opacity = Math.max(cut, veil);
  showStop(cut, goal, dt);
}

function showStop(cut, goal, dt) {
  const current = Math.round(position);
  const isClear = cut < 0.05 && veil < 0.05 && !calling;
  const arrived = isClear && Math.abs(position - current) < 0.28 && STOPS[current].place === state.place;
  showCaption(arrived ? current : -1);
  if (arrived) placeMark(current);
  document.body.classList.toggle('capon', arrived && !!STOPS[current].caption);
  document.body.classList.toggle('riding', position > 0.1);
  if (state.place === 'metro') {
    const {station} = STOPS[clamp(Math.round(goal), firstStopOf('metro'), LAST)];
    if (station != null) PLACES.metro.ride.headFor(station, dt);
  }
  if (ride.cur !== current) {
    ride.cur = current;
    markRail(current);
  }
}

export const ride = {
  off: params.has('free'), // ?free: no ride at all
  cur: null, // the stop we are at
  get on() {
    return state.riding;
  },
  go,
  goToPlace: key => go(firstStopOf(key)),
  start,
  stop,
  step,
  setCalling,
};

buildRail(go);
