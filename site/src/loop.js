// What happens every frame, in order: move, animate, draw, then place the HTML that sits on the scene.
import {$} from './dom.js';
import {state} from './state.js';
import {pendingStep, moveBy, stopAtWalls} from './move/collisions.js';
import {fadeRing} from './move/go-to-point.js';
import {ride} from './move/ride.js';
import {stepKeyboard} from './move/walk.js';
import {PLACES} from './scene/places.js';
import {stepPhoneCalls} from './scene/phone-calls.js';
import {camera, controls, render, renderer} from './scene/renderer.js';
import {hideNearWalls} from './scene/room.js';
import {stepVirtualMe} from './scene/virtual-me.js';
import {hideCoveredSpots, placeSpots} from './ui/spots.js';
import {stepTitles} from './ui/titles.js';

export const stats = {fps: 0};
const stationBar = $('#ride');

export function startLoop() {
  let lastTime = 0;
  renderer.setAnimationLoop(time => {
    const dt = Math.min(0.05, (time - lastTime) / 1000 || 0);
    lastTime = time;
    if (state.paused) return;
    const place = PLACES[state.place];
    moveVisitor(place, dt);
    if (place) animate(place, dt, time);
    fadeRing(dt);
    ride.step(dt);
    stepVirtualMe(dt);
    setNearPlane();
    // the ride may have changed the place during this frame
    if (state.place === 'roofs') for (const tick of PLACES.roofs.ticks) tick(time);
    if (place?.scene) {
      render();
      placeSpots();
      hideCoveredSpots();
    }
    stepTitles(dt, time);
    countFrame(time);
  });
}

/** Walking, when neither the ride nor a scripted move has the camera. */
function moveVisitor(place, dt) {
  if (!controls.enabled || state.flying) return;
  const before = camera.position.clone();
  controls.update();
  if (!place?.colliders || state.busy) return;
  stopAtWalls(before);
  if (pendingStep.lengthSq() > 1e-6) {
    const step = pendingStep.clone().multiplyScalar(0.1);
    pendingStep.sub(step);
    moveBy(step);
  } else pendingStep.set(0, 0, 0);
  stepKeyboard(dt);
}

function animate(place, dt, time) {
  place.twinkling?.forEach((material, i) => {
    material.emissiveIntensity = 1 + 0.35 * Math.sin(time * 0.003 + i * 1.7);
  });
  if (place.led) place.led.texture.offset.x = time * 0.00006;
  if (place.calls) stepPhoneCalls(place.calls, time * 0.001);
  if (place.ride) place.ride.step(dt, time);
  if (place.walls) hideNearWalls(place, camera.position);
  const display = place.ride ? 'flex' : 'none';
  if (stationBar.style.display !== display) stationBar.style.display = display;
}

/** Far from the block the near plane moves out, or distant walls flicker into each other. */
function setNearPlane() {
  const {x, y, z} = camera.position;
  const outside = state.place === 'roofs' ? Math.max(Math.abs(x) - 28, Math.abs(z) - 16, y - 21) : 0;
  const near = outside > 4 ? Math.min(8, outside * 0.5) : 0.05;
  if (Math.abs(near - camera.near) <= camera.near * 0.1) return;
  camera.near = near;
  camera.updateProjectionMatrix();
}

let frames = 0;
let countedFrom = performance.now();
function countFrame(time) {
  frames++;
  if (time - countedFrom <= 1000) return;
  stats.fps = Math.round((frames * 1000) / (time - countedFrom));
  frames = 0;
  countedFrom = time;
}
