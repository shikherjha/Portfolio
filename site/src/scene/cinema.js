// The bedsheet cinema plays its reel: one little clay scene per film he loves, rendered in Blender
// (blender/cinema_reels.py -> m/reel.mp4, 3 s each, in the order of his list). The page projects it on
// the sheet with a flicker and grain, and fades each film's name in under its scene.
import * as THREE from 'three';
import {asset} from '../assets.js';
import {PANELS} from '../content.js';
import {state} from '../state.js';
import {canvasTexture} from './textures.js';

const W = 640;
const H = 384;
const SECONDS_PER_FILM = 3;

export function addCinema(place, scene) {
  const sheet = scene.getObjectByName('cin_screen');
  if (!sheet) return;
  const beam = scene.getObjectByName('cin_beam');
  if (beam)
    beam.material = new THREE.MeshBasicMaterial({
      color: 0xfff0c8,
      transparent: true,
      opacity: 0.07,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    });

  const texture = canvasTexture(W, H, () => {});
  texture.flipY = false;
  sheet.material = new THREE.MeshBasicMaterial({map: texture, toneMapped: false, color: 0xe6e0d2});
  const g = texture.image.getContext('2d');
  const films = filmList();
  const video = reelVideo();
  let last = 0;

  place.ticks.push(now => {
    if (now - last < 50) return;
    last = now;
    const flicker = 0.9 + Math.random() * 0.1;
    const ready = video.readyState >= 2;
    const time = ready ? video.currentTime : now / 1000;
    if (ready) {
      g.filter = `brightness(${flicker * 0.95}) contrast(1.3) saturate(1.35)`;
      g.drawImage(video, 0, 0, W, H);
      g.filter = 'none';
    } else {
      g.fillStyle = '#e4d8bd';
      g.fillRect(0, 0, W, H);
    }
    drawVignette(g);
    const film = films[Math.floor(time / SECONDS_PER_FILM) % films.length];
    drawTitle(g, film, (time % SECONDS_PER_FILM) / SECONDS_PER_FILM);
    drawGrain(g);
    texture.needsUpdate = true;
    if (beam) beam.material.opacity = 0.035 + 0.015 * flicker * (state.day ? 0.3 : 1);
  });
}

/** [name, note] for each film, read off the cinema card so the two can't disagree. */
const filmList = () =>
  [...PANELS.films.body.matchAll(/<li>([^<]+)(?:<span>([^<]*)<\/span>)?<\/li>/g)].map(m => [
    m[1],
    m[2] || '',
  ]);

function reelVideo() {
  const video = document.createElement('video');
  Object.assign(video, {
    muted: true,
    loop: true,
    playsInline: true,
    preload: 'auto',
    src: asset('m/reel.mp4'),
  });
  video.setAttribute('muted', '');
  const play = () => video.play().catch(() => {});
  play();
  addEventListener('pointerdown', play, {once: true}); // some phones only play after a touch
  return video;
}

function drawVignette(g) {
  const vignette = g.createRadialGradient(W / 2, H / 2, 60, W / 2, H / 2, W * 0.62);
  vignette.addColorStop(0, 'rgba(255,250,235,0)');
  vignette.addColorStop(1, 'rgba(30,20,10,.55)');
  g.fillStyle = vignette;
  g.fillRect(0, 0, W, H);
}

function drawTitle(g, [name, note], progress) {
  const alpha = Math.max(0, Math.min(1, (progress - 0.15) * 5, (1 - progress) * 6));
  if (alpha <= 0) return;
  g.globalAlpha = alpha;
  g.fillStyle = 'rgba(15,10,6,.55)';
  g.fillRect(0, H - 92, W, 92);
  g.textAlign = 'center';
  g.fillStyle = '#fff6e2';
  g.font = `400 ${name.length > 24 ? 32 : 42}px "Yatra One"`;
  g.fillText(name, W / 2, H - 46, W - 40);
  if (note) {
    g.font = 'italic 24px "Instrument Serif", serif';
    g.fillStyle = '#ffc98a';
    g.fillText(note, W / 2, H - 16, W - 40);
  }
  g.globalAlpha = 1;
}

function drawGrain(g) {
  for (let i = 0; i < 70; i++) {
    g.fillStyle = `rgba(40,25,10,${Math.random() * 0.16})`;
    g.fillRect(Math.random() * W, Math.random() * H, 2, 2);
  }
  if (Math.random() < 0.25) {
    g.fillStyle = 'rgba(40,25,10,.1)';
    g.fillRect(Math.random() * W, 0, 1, H);
  }
}
