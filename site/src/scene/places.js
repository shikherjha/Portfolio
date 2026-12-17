// The three places. build.js adds scene, meta, anchors and colliders to each once it has loaded.
import {num} from '../config.js';

export const PLACES = {
  roofs: {
    file: 'm/roofs.glb',
    sky: ['#03040f', '#020309', '#000000'],
    fog: [0x010205, 0.005],
    shadow: 30,
    bloom: 0.45,
    exposure: num('exp', 1.05),
    title: ['The Roofs', 'Old Delhi · 2nd floor · mind the wires'],
    orbit: {min: 0.5, max: 80, polarMin: 0.2, polarMax: 1.5, speed: 0.1},
    move: {
      box: [
        [-60, 1.4, -60],
        [60, 38, 60],
      ],
      circle: [2, 1, 46], // x, z, radius
      margin: 0.9,
      close: 5,
      keys: 6,
      back: 4,
    },
    ticks: [], // signs, bulbs and films that redraw themselves, called with the time every frame
  },
  room: {
    file: 'm/room.glb',
    sky: ['#04061a', '#090d26', '#0e1332'],
    shadow: 0,
    bloom: 0.3,
    exposure: num('rexp', 1.1),
    title: ['My room', 'Messy on purpose'],
    look: true, // indoors: the camera stands still and looks around
    orbit: {min: 0.05, max: 6, polarMin: 0.15, polarMax: 2.95, speed: -0.12},
    move: {
      box: [
        [0.28, 0.45, -4.62],
        [3.32, 2.42, -0.28],
      ],
      margin: 0.22,
      close: 0.45,
      keys: 0.7,
      back: 0.35,
    },
  },
  metro: {
    file: 'm/metro.glb',
    sky: ['#03051a', '#0b1336', '#1b1f45'],
    shadow: 0,
    bloom: 0.3,
    exposure: num('mexp', 1.0),
    title: ['Pink Line', 'Six of me · one coach · doors open on the left'],
    look: true,
    orbit: {min: 0.05, max: 14, polarMin: 0.15, polarMax: 2.95, speed: -0.12},
    move: {margin: 0.3, close: 0.8, keys: 1.8, back: 0.9},
  },
};
