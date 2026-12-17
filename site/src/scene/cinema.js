// The bedsheet cinema plays its reel: one little clay scene per film he loves, rendered in Blender
// (blender/cinema_reels.py -> m/reel.mp4, 3 s each, in the order of his list). The page projects it on
// the sheet with a flicker and grain, and fades each film's name in under its scene. Opening the cinema
// rolls the whole list up the sheet as end credits, over the dimmed reel, instead of a card on top of the world.
import * as THREE from 'three';
import {asset} from '../assets.js';
import {PANELS} from '../content.js';
import {state} from '../state.js';
import {canvasTexture} from './textures.js';

const W = 640;
const H = 384;
const SECONDS_PER_FILM = 3;
const CREDITS_PX_PER_SECOND = 40;

let creditsFrom = 0; // when the credits started rolling, or 0 while the reel just plays

/** Starts the end credits on the sheet (from the top), or stops them. */
export function rollCredits(on) {
  creditsFrom = on ? performance.now() : 0;
}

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
    const credits = creditsFrom ? (now - creditsFrom) / 1000 : -1;
    if (ready) {
      g.filter = `brightness(${flicker * (credits >= 0 ? 0.32 : 0.95)}) contrast(1.3) saturate(${credits >= 0 ? 0.6 : 1.35})`;
      g.drawImage(video, 0, 0, W, H);
      g.filter = 'none';
    } else {
      g.fillStyle = '#e4d8bd';
      g.fillRect(0, 0, W, H);
    }
    if (!ready && credits >= 0) {
      g.fillStyle = 'rgba(20,14,8,.7)';
      g.fillRect(0, 0, W, H);
    }
    drawVignette(g);
    if (credits >= 0) {
      if (!drawCredits(g, films, credits * CREDITS_PX_PER_SECOND)) creditsFrom = 0; // rolled off the top: back to the reel
    } else {
      const film = films[Math.floor(time / SECONDS_PER_FILM) % films.length];
      drawTitle(g, film, (time % SECONDS_PER_FILM) / SECONDS_PER_FILM);
    }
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

/** The list as end credits, `scrolled` pixels up from below the sheet. False once the last line has left. */
function drawCredits(g, films, scrolled) {
  let y = H + 40 - scrolled;
  g.textAlign = 'center';
  g.fillStyle = '#ffc98a';
  g.font = 'italic 26px "Instrument Serif", serif';
  if (y > -40) g.fillText("films I'd watch again", W / 2, y);
  y += 78;
  for (const [name, note] of films) {
    if (y > -60 && y < H + 60) {
      g.fillStyle = '#fff6e2';
      g.font = `400 ${name.length > 24 ? 30 : 36}px "Yatra One"`;
      g.fillText(name, W / 2, y, W - 60);
      if (note) {
        g.fillStyle = '#ffc98a';
        g.font = 'italic 22px "Instrument Serif", serif';
        g.fillText(note, W / 2, y + 28, W - 60);
      }
    }
    y += note ? 78 : 56;
  }
  return y > -20;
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
