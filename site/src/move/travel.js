// Going to another place on foot: push in, black bars, its name, and a landing. On the ride this is a jump.
import {PHONE} from '../config.js';
import {$} from '../dom.js';
import {state} from '../state.js';
import {build} from '../scene/build.js';
import {dropMoment} from '../scene/moments.js';
import {PLACES} from '../scene/places.js';
import {camera, controls} from '../scene/renderer.js';
import {showPlace} from '../scene/show-place.js';
import {sleep, vec} from '../scene/util.js';
import {showHint} from '../ui/hint.js';
import {closePanel} from '../ui/panels.js';
import {hideSpots, makeSpots} from '../ui/spots.js';
import {toast} from '../ui/toast.js';
import {fly, homeShot, roomStand, setCamera, settle, shotFrom} from './camera.js';
import {ride} from './ride.js';
import {STOPS} from './ride-stops.js';
import {walkInClose} from './walk.js';

export async function enterPlace(key) {
  if (state.inMoment && dropMoment()) ride.start();
  if (state.riding && state.place) return ride.goToPlace(key);
  if (state.busy || state.place === key) return;
  state.busy = true;
  closePanel();
  controls.enabled = false;
  hideSpots();
  const cameFrom = state.place;
  const loading = build(key); // on a phone this may be a fresh build: the fly-in and the fade cover it
  let place;
  try {
    if (cameFrom) await leave(cameFrom, key, PLACES[key].title);
    place = await loading;
  } catch {
    // it didn't load (a dropped connection, usually): stay where you are, with everything working
    $('#fade').style.opacity = 0;
    $('#bars').classList.remove('on');
    if (cameFrom) makeSpots(cameFrom);
    controls.enabled = true;
    state.busy = false;
    toast("That didn't load. Check the connection and try again.");
    return;
  }

  showPlace(key);
  showHint(hintFor(place));
  $('#back').style.display = key === 'roofs' ? 'none' : 'block';
  // phones arrive on foot on his roof, not at the whole-block view (see walkInClose)
  const closeOnRoof = key === 'roofs' && innerWidth <= 700 && cameFrom && !state.riding;
  const home = closeOnRoof ? STOPS.find(s => s.name === 'Me').shot() : homeShot(key);
  if (cameFrom) await land(key, home, place.meta.cameras);
  else setCamera(home);
  if (closeOnRoof) walkInClose(null);

  settle();
  place.eye = camera.position.y;
  makeSpots(key);
  controls.enabled = true;
  controls.update();
  state.busy = false;
  if (key === 'room') explainRoomOnce();
}

async function leave(from, to, [title, subtitle]) {
  $('#bars').classList.add('on');
  if (from === 'roofs') {
    const tgt = to === 'room' ? vec([1.5, 14.0, 0.2]) : topOf(PLACES.roofs.anchors['metro.002']);
    const back = camera.position.clone().sub(tgt).normalize();
    const pos = tgt.clone().add(back.multiplyScalar(to === 'room' ? 2.2 : 4));
    await fly({pos, tgt, lens: 60}, 1700);
  } else {
    const tgt = controls.target.clone();
    await fly({pos: camera.position.clone().lerp(tgt, 0.6), tgt}, 800);
  }
  $('#fade h3').textContent = title;
  $('#fade small').textContent = subtitle;
  $('#fade').style.opacity = 1;
  await sleep(800);
}

async function land(key, home, cameras) {
  if (key === 'room' && cameras.outside) setCamera(shotFrom(cameras.outside, null, 3));
  else if (key === 'metro')
    setCamera({pos: home.pos.clone().add(vec([-1.4, 0.3, 0])), tgt: home.tgt.clone(), lens: 24});
  else setCamera({pos: home.pos.clone().lerp(home.tgt, -0.4), tgt: home.tgt.clone(), lens: home.lens});
  $('#fade').style.opacity = 0;
  await sleep(250);
  if (key === 'room') await fly(roomStand(home.lens), 2200);
  else await fly(home, 1800);
  $('#bars').classList.remove('on');
}

const topOf = ({c, s}) => vec([c[0], c[1] + s[1] / 2, c[2]]);

function hintFor({look}) {
  if (PHONE)
    return look
      ? 'Drag to look · tap the floor to walk there · some things hide secrets'
      : 'Drag to turn · pinch to walk · double-tap anything to go closer · some things hide secrets';
  return look
    ? 'Drag to look · click the floor to walk there · scroll or arrow keys to walk · some things hide secrets'
    : 'Drag to turn · double-click anything to go closer · scroll to walk · some things hide secrets';
}

function explainRoomOnce() {
  if (state.told.has('room')) return;
  state.told.add('room');
  const how = PHONE
    ? 'Double-tap anything to get close.' // the line at the top already says to tap the floor
    : 'Scroll to walk up to anything. Double-click to get close.';
  setTimeout(() => toast(`${how} Every poster has a story.`), 900);
}
