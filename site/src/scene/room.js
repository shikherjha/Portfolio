// Nothing in the room is moved, hidden or rebuilt here: it is exactly what the Blender scene exports.
// The page adds light, and takes away whichever wall stands between the camera and the room.
import * as THREE from 'three';
import {num} from '../config.js';

// [wall, axis, the side that is outside, what hangs on it]
const WALLS = [
  ['Cube001', 'x', 1],
  ['Cube002', 'z', -1],
  ['Cube003', 'z', -1],
  ['Cube004', 'x', -1, 'r_door2001'],
  ['Cube005', 'z', 1, 'r_door2002', 'poster_vibe', 'r_wardrobe001'],
];
const CEILING = ['Cube006', 'Cube007', 'r_fan001'];

export function dressRoom(place, scene) {
  const fill = new THREE.PointLight(0xffd8a8, num('rfill', 1.6), 7, 1.5);
  fill.position.set(1.9, 2.45, -2.3);
  const moon = new THREE.SpotLight(0x9fb4ff, num('rmoon', 14), 12, 0.7, 1, 1.5);
  moon.position.set(2.2, 2.6, -6.8);
  moon.target.position.set(2.2, 0.4, -2.6);
  const screen = new THREE.PointLight(0x9ec4ff, num('rscreen', 1.2), 3, 2);
  screen.position.set(3.1, 1.05, -4.0);
  scene.add(fill, moon, moon.target, screen);
  scene.add(new THREE.HemisphereLight(0xb4bddc, 0x6e5f50, num('rhemi', 0.5)));

  const find = names => names.map(name => scene.getObjectByName(name)).filter(Boolean);
  place.walls = WALLS.map(([wall, axis, outside, ...hanging]) => ({
    axis,
    outside,
    // names lose their dot on export (Cube.001), but not in room.json
    at: place.anchors[wall.replace(/(\d{3})$/, '.$1')]?.c,
    objects: find([wall, ...hanging]),
  })).filter(wall => wall.at);
  place.ceiling = find(CEILING);
}

export function hideNearWalls({walls, ceiling}, eye) {
  for (const {axis, outside, at, objects} of walls) {
    const isOutside = (eye[axis] - at['xyz'.indexOf(axis)]) * outside > 0;
    for (const o of objects) o.visible = !isOutside;
  }
  for (const o of ceiling) o.visible = eye.y < 2.7;
}
