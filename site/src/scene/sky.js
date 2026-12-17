import * as THREE from 'three';
import {canvasTexture} from './textures.js';

export function moonSprite() {
  const map = canvasTexture(512, 512, g => {
    const glow = g.createRadialGradient(256, 256, 0, 256, 256, 256);
    glow.addColorStop(0, 'rgba(255,250,235,1)');
    glow.addColorStop(0.17, 'rgba(250,244,225,1)');
    glow.addColorStop(0.19, 'rgba(200,210,255,.35)');
    glow.addColorStop(0.45, 'rgba(140,160,255,.08)');
    glow.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = glow;
    g.fillRect(0, 0, 512, 512);
    g.fillStyle = 'rgba(190,180,160,.35)';
    const craters = [
      [236, 240, 14],
      [275, 270, 10],
      [250, 285, 7],
      [270, 232, 6],
    ];
    for (const [x, y, radius] of craters) {
      g.beginPath();
      g.arc(x, y, radius, 0, 7);
      g.fill();
    }
  });
  return new THREE.Sprite(new THREE.SpriteMaterial({map, fog: false, depthWrite: false, transparent: true}));
}

export function stars(count, radius) {
  const positions = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    const around = Math.random() * 2 * Math.PI;
    const up = 0.08 + Math.random() * 0.9;
    positions.set(
      [
        Math.cos(around) * Math.cos(up) * radius,
        Math.sin(up) * radius,
        Math.sin(around) * Math.cos(up) * radius,
      ],
      i * 3,
    );
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  const material = new THREE.PointsMaterial({
    color: 0xdfe6ff,
    size: 1.6,
    sizeAttenuation: false,
    fog: false,
    transparent: true,
    opacity: 0.7,
  });
  return new THREE.Points(geometry, material);
}
