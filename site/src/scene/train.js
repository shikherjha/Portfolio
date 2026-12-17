// The train: it cruises, pulls in at the next station, opens its doors, and leaves again.
// The bar at the bottom of the screen drives it when you walk; the ride drives it when you scroll.
import {num} from '../config.js';
import {$} from '../dom.js';
import {actions} from '../state.js';
import {STATIONS} from './metro-line.js';

const BOARD_HIDDEN_AT = 95; // metres either side of the doors where the platform still shows

export function createTrain(scene, {scenery, writeLed, drawRouteMap, drawStationBoard}) {
  const bar = $('#ride');
  const title = bar.querySelector('b');
  const detail = bar.querySelector('small');
  const goButton = bar.querySelector('.go');
  const moreButton = bar.querySelector('.more');
  const platform = findPlatform(scene);
  const doors = findDoors(scene);

  const train = {
    station: 0, // the one we are at, or going to
    mode: 'cruise', // cruise -> arrive -> dwell -> leave -> cruise
    distance: 0,
    speed: num('mspeed', 14),
    target: null, // where the platform we are stopping at is
    previous: null, // where the one we just left was
    doorsOpen: 0,
    blink: 0,
  };
  const isLast = () => train.station === STATIONS.length - 1;

  const drawMap = blinkOn => drawRouteMap(train.station, train.mode === 'dwell', blinkOn);

  train.updateSigns = () => {
    const station = STATIONS[train.station];
    if (train.mode === 'dwell') {
      title.textContent = station.en + ' · ' + station.when;
      detail.textContent = station.line;
      moreButton.style.display = '';
      goButton.textContent = 'Next station →';
      goButton.disabled = false;
      writeLed(
        `यह स्टेशन ${station.hi} है  ·  THIS STATION IS ${station.en.toUpperCase()}  ·  ` +
          'कृपया दरवाज़ों से हटकर खड़े हों  ·  PLEASE STAND CLEAR OF THE DOORS  ·  ',
      );
    } else {
      title.textContent = 'Next station: ' + station.en;
      detail.textContent = travelLine(station);
      moreButton.style.display = 'none';
      goButton.textContent = isLast() ? 'Still on the way' : 'Stop here →';
      goButton.disabled = train.mode !== 'cruise' || isLast();
      writeLed(
        `अगला स्टेशन ${station.hi} है  ·  NEXT STATION IS ${station.en.toUpperCase()}  ·  ` +
          'दरवाज़े बायीं ओर खुलेंगे  ·  DOORS WILL OPEN ON THE LEFT  ·  PLEASE MIND THE GAP  ·  ',
      );
    }
    drawMap(true);
  };

  const travelLine = station => {
    if (train.mode === 'arrive') return 'Arriving. Doors will open on the left.';
    if (train.mode === 'leave') return 'Leaving ' + STATIONS[train.station - 1].en + '.';
    if (isLast()) return 'Not there yet. The train is still on its way.';
    return station.when + ' · ' + station.line;
  };

  /** The one button: stop at the next station, or leave this one. */
  train.go = () => {
    if (train.mode === 'cruise' && !isLast()) {
      train.target = train.distance + num('mrun', 150);
      train.mode = 'arrive';
      drawStationBoard(train.station);
    } else if (train.mode === 'dwell') {
      train.previous = train.target;
      train.target = null;
      train.mode = 'leave';
      train.station++;
    }
    train.updateSigns();
  };
  goButton.onclick = train.go;
  moreButton.onclick = () => actions.openPanel(STATIONS[train.station].panel);

  /** Called every frame while the ride is at station `wanted`: hurry there and stop. */
  train.headFor = (wanted, dt) => {
    const behind = train.station < wanted;
    if (behind || (train.station === wanted && train.mode !== 'dwell' && wanted < 3)) {
      train.step(dt, performance.now());
      train.step(dt, performance.now());
    }
    if (train.station < wanted) {
      if (train.mode === 'dwell') train.go();
      else if (train.mode === 'cruise') {
        train.station = wanted;
        train.updateSigns();
      } else if (train.mode === 'arrive') {
        train.station = wanted;
        drawStationBoard(wanted);
        train.updateSigns();
      }
    } else if (train.station === wanted && train.mode === 'cruise' && !goButton.disabled) {
      train.go();
      train.target = train.distance + num('trun', 60);
    }
  };

  train.step = (dt, time) => {
    advance(train, dt);
    movePlatform();
    for (const {speed, tiles, restX, tileWidth} of scenery) {
      const shift = (train.distance * speed) % tileWidth;
      tiles.forEach((tile, i) => (tile.position.x = restX[i] - shift));
    }
    moveDoors(dt);
    const blink = Math.floor(time / 450) % 2;
    if (blink !== train.blink) {
      train.blink = blink;
      drawMap(!!blink);
    }
  };

  function movePlatform() {
    const at = train.target ?? train.previous;
    const offset = at == null ? 500 : at - train.distance;
    for (const {object, restX} of platform) {
      object.position.x = restX + offset;
      object.visible = Math.abs(offset) < BOARD_HIDDEN_AT;
    }
  }

  function moveDoors(dt) {
    const wanted = train.mode === 'dwell' ? 1 : 0;
    const most = dt / 1.2;
    train.doorsOpen += Math.max(-most, Math.min(most, wanted - train.doorsOpen));
    const open = train.doorsOpen;
    const slide = open * open * (3 - 2 * open) * num('mdoor', 0.74);
    for (const {object, restX, side} of doors) object.position.x = restX + side * slide;
  }

  train.updateSigns();
  return train;
}

function advance(train, dt) {
  const cruising = num('mspeed', 14);
  if (train.mode === 'arrive') {
    const left = train.target - train.distance;
    const braking = Math.sqrt(2 * 5 * Math.max(0, left)) + 0.3;
    train.speed = Math.min(train.speed + 9 * dt, 26, braking);
    train.distance = Math.min(train.target, train.distance + train.speed * dt);
    if (train.target - train.distance < 0.02) {
      train.distance = train.target;
      train.speed = 0;
      train.mode = 'dwell';
      train.updateSigns();
    }
  } else if (train.mode === 'dwell') train.speed = 0;
  else if (train.mode === 'leave' && train.doorsOpen > 0.02)
    train.speed = 0; // the doors shut before it moves
  else {
    train.speed += (cruising - train.speed) * Math.min(1, dt * 0.7);
    train.distance += train.speed * dt;
    if (train.mode === 'leave' && train.distance - train.previous > 78) {
      train.mode = 'cruise';
      train.updateSigns();
    }
  }
}

function findPlatform(scene) {
  const parts = [];
  scene.traverse(o => {
    if (/^(stn_[ab]|print_stn_)/.test(o.name)) parts.push({object: o, restX: o.position.x});
  });
  return parts;
}

/** Door leaves, their glass and the caution stickers on them, with the way each one slides. */
function findDoors(scene) {
  const doors = [];
  scene.traverse(o => {
    const leaf = /^(?:glass_)?door_a_\d([LR])/.exec(o.name);
    const sticker = /^stk_caution_\da(\d)/.exec(o.name);
    if (!leaf && !sticker) return;
    const isLeft = leaf ? leaf[1] === 'L' : sticker[1] === '0';
    doors.push({object: o, restX: o.position.x, side: isLeft ? -1 : 1});
  });
  return doors;
}
