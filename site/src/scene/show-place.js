// Put a loaded place on screen. Used by the ride and by travelling on foot.
import {call} from '../call/line.js';
import {LOW} from '../config.js';
import {$} from '../dom.js';
import {SOUND} from '../sound.js';
import {state} from '../state.js';
import {applyOrbit} from '../move/camera.js';
import {markStation} from '../ui/nav.js';
import {release} from './build.js';
import {PLACES} from './places.js';
import {setScene} from './renderer.js';

export function showPlace(key) {
  const place = PLACES[key];
  document.body.dataset.place = key;
  SOUND.place(key);
  setScene(place);
  state.place = key;
  // phones keep the roof and one other place: the room or the Metro, never both
  if (LOW && key !== 'roofs') {
    const other = key === 'room' ? 'metro' : 'room';
    if (!(other === 'metro' && call.on)) release(other);
  }
  applyOrbit(place);
  markStation(key);
  $('#brand').style.opacity = key === 'roofs' ? 1 : 0;
  return place;
}
