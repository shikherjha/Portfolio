// The coach, the six of him and every fitting come from the Blender scene as they are. The page adds
// the night outside, the glass, the prints and the movement.
import * as THREE from 'three';
import {num} from '../config.js';
import {printAds, printLedStrip, printRouteMap, printSeatSigns, printStationBoard} from './metro-prints.js';
import {moonSprite, stars} from './sky.js';
import {createTrain} from './train.js';

export function dressMetro(place, scene) {
  const front = place.anchors.coach_a;
  const rear = place.anchors.coach_b;
  const cx = front.c[0];
  const cz = (front.c[2] + rear.c[2]) / 2;
  const halfLength = front.s[0] / 2 - 0.34;
  place.coach = {
    cx,
    cz,
    box: [
      [cx - halfLength + 0.6, 0.9, cz - 1.45],
      [cx + halfLength - 0.6, 3.4, cz + 1.45],
    ],
  };
  scene.add(new THREE.HemisphereLight(0xfff0dc, 0x6a5a48, num('mhemi', 0.8)));

  const scenery = findScenery(scene);
  scene.fog = new THREE.FogExp2(0x060a1c, num('mfog', 0.009)); // for the houses only, not the coach
  scene.traverse(o => {
    if (o.isMesh && !o.userData.outside) o.material.fog = false;
  });
  const moon = moonSprite();
  moon.position.set(cx + 110, 95, cz - 360);
  moon.scale.setScalar(80);
  scene.add(moon, stars(900, 800));

  scene.traverse(o => {
    if (o.isMesh && /^glass_/.test(o.name))
      Object.assign(o.material, {
        transparent: true,
        opacity: num('glass', 0.3),
        roughness: 0.08,
        metalness: 0,
        depthWrite: false,
        side: THREE.DoubleSide,
      });
  });

  place.led = printLedStrip(scene);
  place.ride = createTrain(scene, {
    scenery,
    writeLed: place.led.write,
    drawRouteMap: printRouteMap(scene),
    drawStationBoard: printStationBoard(scene),
  });
  printSeatSigns(scene);
  printAds(scene);
  scene.traverse(o => {
    if (o.isMesh && /^sh_/.test(o.name)) o.castShadow = true;
  });
}

/**
 * The houses and towers outside are Blender tiles in layers (pass<speed>_<side>_<n>). The page dims them to
 * night here; the train slides them past.
 */
function findScenery(scene) {
  const layers = {};
  scene.traverse(o => {
    const match = /^pass(\d+)_([ab])_(\d)$/.exec(o.name);
    if (!match) return;
    const layer = (layers[match[1] + match[2]] ||= {speed: +match[1] / 100, tiles: []});
    layer.tiles.push(o);
  });
  const materials = new Set();
  for (const layer of Object.values(layers)) {
    layer.tiles.sort((a, b) => a.position.x - b.position.x);
    layer.restX = layer.tiles.map(o => o.position.x);
    layer.tileWidth = layer.restX[1] - layer.restX[0];
    for (const tile of layer.tiles)
      tile.traverse(o => {
        if (!o.isMesh) return;
        o.castShadow = o.receiveShadow = false;
        o.userData.outside = true;
        materials.add(o.material);
      });
  }
  const night = new THREE.Color(num('nightr', 0.42), num('nightg', 0.48), num('nightb', 0.72));
  for (const material of materials)
    if (!(material.emissive && material.emissive.getHex())) material.color.multiply(night);
  return Object.values(layers);
}
