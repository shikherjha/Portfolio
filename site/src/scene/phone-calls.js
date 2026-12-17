// Samora's PCO booth: calls come in along the lane's wires as beads of light (the paths are the wires
// Blender drew), drop down the phone line, and the booth's bulb rings.
import * as THREE from 'three';
import {num} from '../config.js';
import {vec} from './util.js';

export function addPhoneCalls(place, scene) {
  const paths = place.meta.paths;
  if (!paths || !paths.calls_out) return;
  const speed = num('callv', 6);
  const geometry = new THREE.SphereGeometry(0.075, 10, 8);
  const beads = [];
  const addBeads = (points, count, color, phase) => {
    const curve = new THREE.CatmullRomCurve3(points.map(vec));
    const seconds = curve.getLength() / speed;
    for (let k = 0; k < count; k++) {
      const material = new THREE.MeshBasicMaterial({color, toneMapped: false, transparent: true});
      const mesh = new THREE.Mesh(geometry, material);
      mesh.userData.noFade = true;
      scene.add(mesh);
      beads.push({mesh, curve, seconds, phase: phase(k)});
    }
  };
  paths.calls_in.forEach((wire, i) => addBeads(wire, 2, 0xffb35c, k => (i * 0.37 + k * 0.5) % 1));
  addBeads(paths.calls_out, 5, 0xffe08a, k => k / 5);

  const lamp = nearestLamp(scene, place.anchors.boothbulb);
  place.calls = {
    beads,
    lamp,
    lampStrength: lamp ? lamp.intensity : 0,
    bulb: scene.getObjectByName('boothbulb'),
  };
}

function nearestLamp(scene, bulb) {
  if (!bulb) return null;
  const at = vec(bulb.c);
  let lamp = null;
  let nearest = 1.2;
  scene.traverse(o => {
    if (!o.isPointLight) return;
    const distance = o.position.distanceTo(at);
    if (distance < nearest) {
      nearest = distance;
      lamp = o;
    }
  });
  return lamp;
}

export function stepPhoneCalls({beads, lamp, lampStrength, bulb}, seconds) {
  for (const bead of beads) {
    const along = (seconds / bead.seconds + bead.phase) % 1;
    bead.curve.getPointAt(along, bead.mesh.position);
    bead.mesh.material.opacity = Math.min(1, along * 8, (1 - along) * 8);
  }
  // tring-tring, then a pause
  const r = seconds % 3.2;
  const ringing = r < 0.45 || (r > 0.7 && r < 1.15);
  const ring = ringing ? 0.6 + 0.4 * Math.sin(seconds * 150) : 0;
  if (lamp) lamp.intensity = lampStrength * (0.45 + 0.9 * ring);
  if (bulb) bulb.material.emissiveIntensity = 0.5 + 1.6 * ring;
}
