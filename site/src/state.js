// The one shared, mutable store. Modules read and write it instead of importing each other.
import {STAGE, params} from './config.js';

function startsInDaylight() {
  let mode = STAGE;
  try {
    // what the visitor picked earlier in this visit, unless the link asks for something else
    mode = (!params.get('stage') && sessionStorage.getItem('tod')) || mode;
  } catch {
    // storage can be blocked; the clock decides then
  }
  if (mode === 'day' || mode === 'night') return mode === 'day';
  const hour = new Date().getHours();
  return hour >= 6 && hour < 18;
}

export const state = {
  place: null, // 'roofs' | 'room' | 'metro'
  day: startsInDaylight(),
  busy: false, // a scripted camera move owns the screen
  flying: false, // a short move the visitor asked for (tap to walk, double-click)
  paused: false, // an article covers the scene, so nothing is drawn
  riding: false, // scrolling carries the camera
  inMoment: false, // a startup is playing its clay scene on the roof
  found: new Set(), // secrets already opened
  told: new Set(), // one-time messages already shown
};

/**
 * Things a lower module asks a higher one to do. main.js fills these in, which keeps the imports
 * pointing one way.
 */
export const actions = {
  openPanel: null,
  closePanel: null,
  openWork: null,
  enterPlace: null,
  startRide: null,
  stopRide: null,
};
