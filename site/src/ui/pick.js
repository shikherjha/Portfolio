// Every object is a button: click any part of the uncle, the tea stall, the booth. Dots are only hints.
import * as THREE from 'three';
import {$} from '../dom.js';
import {call} from '../call/line.js';
import {THINGS} from '../content.js';
import {SOUND} from '../sound.js';
import {state} from '../state.js';
import {visitor} from '../visitor.js';
import {PLACES} from '../scene/places.js';
import {camera, canvas, pointerNdc} from '../scene/renderer.js';
import {isVisible, vec} from '../scene/util.js';
import {closePanel} from './panels.js';
import {SPOTS} from './spot-list.js';
import {spotAt, useSpot} from './spots.js';
import {letKiteGo} from '../scene/roofs.js';
import {LID} from '../scene/laptop-lid.js';
import {toast} from './toast.js';

// Objects made of several parts, or with no dot of their own. 'say' shows its text as a message.
const rule = (pattern, label, kind, what) => ({pattern, label, kind, what});
const GROUPS = {
  roofs: [
    rule(/^(sign_Samora|boothbulb|f_booth)/, 'Samora', 'info', 'samora'),
    rule(/^(sign_Signal|hoardbulb|f_hoarding)/, 'Signal', 'info', 'signal'),
    rule(/^sos_/, 'storeOS', 'info', 'storeos'),
    rule(/^cin_(?!beam)/, 'Bedsheet cinema', 'info', 'films'),
    rule(/^(f_kiosk|menu_)/, 'Tea stall', 'egg', 'chai'),
    rule(/^f_uncle/, 'Uncle ji', 'info', 'resume'),
    rule(/^char/, 'This guy', 'info', 'me'),
    rule(/^(metro|m_via)/, 'Ride the Metro', 'go', 'metro'),
    rule(/^f_roomx/, 'My room', 'go', 'room'),
    rule(/^lane_kite/, 'Kite', 'kite', visitor ? visitor.line : 'Put your name up here. Mail me and I will.'),
  ],
  room: [
    rule(/^screen/, 'The scoreboard', 'info', 'standings'),
    rule(/^sticker_relay/, 'Relay', 'peel', 'relay'),
    rule(/^sticker_corridor/, 'Corridor', 'peel', 'corridor'),
    rule(/^sticker_dowel/, 'Dowel', 'peel', 'dowel'),
    rule(/^sticker_hisaab/, 'Hisaab', 'peel', 'hisaab'),
    rule(/^(laptop_screen|gear_lap)/, 'Side projects', 'info', 'projects'),
    rule(/^r_window/, 'Back to the roof', 'go', 'roofs'),
    rule(/^r_chair/, 'Hacker Cup T-shirt', 'egg', 'tee'),
    rule(/^(r_headset|hp_)/, 'Headphones', 'egg', 'headset'),
  ],
  metro: [
    rule(/^print_route/, 'Route map', 'info', 'route'),
    rule(/^print_led/, 'Next station', 'egg', 'm_led'),
    rule(/^ext_/, 'Extinguisher', 'egg', 'm_fire'),
    rule(/^alarm_/, 'Alarm', 'egg', 'm_alarm'),
    rule(/^gap_/, 'Mind the gap', 'egg', 'm_gap'),
    rule(/^print_sign_ladies/, 'Ladies seat', 'egg', 'm_ladies'),
    rule(/^print_sign_senior/, 'Reserved', 'egg', 'm_senior'),
  ],
};

const escapeRegExp = text => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const fromSpots = key =>
  SPOTS[key]
    .filter(spot => typeof spot.on === 'string')
    .map(({on, label, kind, what}) =>
      rule(new RegExp('^' + escapeRegExp(on.split('.')[0])), label, kind, what),
    );
const fromThings = key =>
  THINGS[key].filter(([, , line]) => line).map(([pattern, label, line]) => rule(pattern, label, 'say', line));

// first match wins
const RULES = Object.fromEntries(
  Object.keys(PLACES).map(key => [key, [...GROUPS[key], ...fromSpots(key), ...fromThings(key)]]),
);

const ray = new THREE.Raycaster();
ray.far = 500;

const canPick = () => state.place && !state.busy && !state.inMoment && !call.on && !state.paused;

/** The thing under the pointer, as {label, kind, what}, or null. */
export function objectAt(event) {
  const place = PLACES[state.place];
  if (!place?.colliders) return null;
  ray.setFromCamera(pointerNdc(event), camera);
  const hit = ray
    .intersectObjects(place.colliders, false)
    .find(h => isVisible(h.object) && !/beam|shadow|stk_/.test(h.object.name));
  if (!hit) return null;
  for (let o = hit.object; o && o !== place.scene; o = o.parent) {
    const match = o.name && RULES[state.place].find(({pattern}) => pattern.test(o.name));
    if (match) return match;
  }
  const reach = state.place === 'roofs' ? 1.2 : 0.28;
  const near = SPOTS[state.place].find(({on}) => Array.isArray(on) && hit.point.distanceTo(vec(on)) < reach);
  return near || null;
}

export function setUpPicking() {
  const label = $('#tip');
  let pressed = null;
  let lastLook = 0;
  let overDot = null;

  addEventListener(
    'pointerdown',
    e => {
      pressed = e.target === canvas ? {x: e.clientX, y: e.clientY, time: e.timeStamp} : null;
      label.classList.remove('on');
    },
    true,
  );
  addEventListener(
    'click',
    e => {
      if (e.target !== canvas || !pressed || !canPick()) return;
      const {x, y, time} = pressed;
      pressed = null;
      const wasDrag = Math.hypot(e.clientX - x, e.clientY - y) > 6 || e.timeStamp - time > 600;
      if (wasDrag) return;
      const dot = spotAt(e.clientX, e.clientY);
      if (dot) return dot.click();
      const thing = objectAt(e);
      // while the lid is shut only the stickers answer; tapping off it puts the lid back up
      if (!thing || (LID.shut() && thing.kind !== 'peel')) {
        if (!thing && LID.shut() && !$('#panel').classList.contains('open')) LID.open();
        return closePanel();
      }
      if (thing.kind === 'kite') {
        letKiteGo();
        SOUND.tap();
        return toast(thing.what, '', true);
      }
      if (thing.kind === 'say') {
        SOUND.tap();
        return toast(thing.what, '', true);
      }
      if (thing.kind === 'peel') return LID.tap(thing.what);
      label.classList.remove('on');
      // the dot's own label wins over the group's, so both ways in give the same sticker
      const spot = SPOTS[state.place].find(s => s.kind === thing.kind && s.what === thing.what) || thing;
      useSpot(spot, {left: e.clientX, top: e.clientY, width: 0, height: 0});
    },
    true,
  );
  addEventListener(
    'pointermove',
    e => {
      if (e.pointerType === 'touch') return;
      const now = performance.now();
      if (now - lastLook < 70) return; // a raycast per mouse event would be wasteful
      lastLook = now;
      const onWorld = e.target === canvas && !e.buttons && canPick();
      const dot = onWorld ? spotAt(e.clientX, e.clientY) : null;
      if (dot !== overDot) {
        overDot?.classList.remove('over');
        dot?.classList.add('over');
        overDot = dot;
      }
      const thing = onWorld && !dot ? objectAt(e) : null;
      canvas.style.cursor = thing || dot ? 'pointer' : '';
      label.classList.toggle('on', !!thing);
      if (!thing) return;
      if (label.textContent !== thing.label) label.textContent = thing.label;
      label.style.transform = `translate(${Math.min(innerWidth - 170, e.clientX + 16)}px,${e.clientY + 18}px)`;
    },
    true,
  );
}
