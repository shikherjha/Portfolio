// Everything printed in the coach. Blender leaves blank panels (print_*); the page prints on them.
import * as THREE from 'three';
import {PINK, STATIONS} from './metro-line.js';
import {canvasTexture, wrapText} from './textures.js';

/** Put a texture on every panel whose name matches. `lit` panels glow by themselves. */
function print(scene, pattern, texture, {lit = false, glow = 0.16} = {}) {
  scene.traverse(o => {
    if (!o.isMesh || !pattern.test(o.name)) return;
    texture.flipY = false;
    texture.needsUpdate = true;
    o.material = lit
      ? new THREE.MeshBasicMaterial({map: texture})
      : new THREE.MeshStandardMaterial({
          map: texture,
          roughness: 0.6,
          emissive: 0xffffff,
          emissiveMap: texture,
          emissiveIntensity: glow,
        });
  });
}

/** The scrolling LED strip above the doors. */
export function printLedStrip(scene) {
  const texture = canvasTexture(4096, 96, () => {});
  texture.wrapS = THREE.RepeatWrapping;
  texture.repeat.set(0.24, 1);
  print(scene, /^print_led_/, texture, {lit: true});
  const write = text => {
    const {width, height} = texture.image;
    const g = texture.image.getContext('2d');
    g.fillStyle = '#0b0b0b';
    g.fillRect(0, 0, width, height);
    g.fillStyle = '#ff9a1f';
    g.font = '700 52px "JetBrains Mono", "Mukta", monospace';
    g.textBaseline = 'middle';
    g.fillText(text, 20, height / 2 + 2, width - 40);
    texture.needsUpdate = true;
  };
  return {texture, write};
}

/**
 * The route map above the doors, drawn like the real strip: stations above and below the line, a lamp at
 * each (red = covered, green blinking = next). Returns draw(index of the next station, at it?, blink on?).
 */
export function printRouteMap(scene) {
  const texture = canvasTexture(1700, 260, () => {});
  print(scene, /^print_route_/, texture, {glow: 0.22});
  const g = texture.image.getContext('2d');
  const {width: w, height: h} = texture.image;
  const dot = (x, y, radius, color) => {
    g.fillStyle = color;
    g.beginPath();
    g.arc(x, y, radius, 0, 7);
    g.fill();
  };

  return (next, isThere, blinkOn) => {
    g.textAlign = 'left';
    g.fillStyle = '#fbfbf8';
    g.fillRect(0, 0, w, h);
    g.fillStyle = PINK;
    g.fillRect(0, 0, w, 58);
    g.textBaseline = 'middle';
    dot(46, 29, 21, '#fff');
    g.fillStyle = PINK;
    g.fillRect(26, 23, 40, 12);
    g.fillStyle = '#fff';
    g.font = '700 32px "Bricolage Grotesque"';
    g.fillText('PINK LINE', 84, 31);
    g.font = '32px "Yatra One"';
    g.fillText('पिंक लाइन', 282, 33);
    g.textAlign = 'right';
    g.font = '600 26px "Bricolage Grotesque"';
    g.fillText('SHIKHER JHA  ·  towards AMAZON', w - 36, 31);
    g.fillStyle = PINK;
    g.fillRect(80, 150, w - 160, 12);

    STATIONS.forEach((station, i) => {
      const x = 110 + (i * (w - 220)) / (STATIONS.length - 1);
      const above = i % 2 === 0;
      const covered = i < next || (i === next && isThere);
      const isNext = i === next && !isThere;
      g.fillStyle = PINK;
      g.fillRect(x - 5, above ? 122 : 150, 10, 40);
      dot(x, 156, 13, covered ? '#e0201b' : isNext ? (blinkOn ? '#18c24a' : '#0c4a20') : '#c4c4c0');
      g.strokeStyle = '#fff';
      g.lineWidth = 4;
      g.stroke();
      g.fillStyle = '#1b1b1b';
      g.textAlign = 'center';
      g.font = 'italic 600 33px "Bricolage Grotesque"';
      g.fillText(station.en, x, above ? 96 : 218);
    });

    g.textAlign = 'left';
    g.font = '500 19px "Bricolage Grotesque"';
    dot(34, 240, 8, '#e0201b');
    dot(150, 240, 8, '#18c24a');
    g.fillStyle = '#555';
    g.fillText('covered', 48, 241);
    g.fillText('next', 164, 241);
    texture.needsUpdate = true;
  };
}

/**
 * The name board on the platform: Hindi over English, the line's colour underneath, the stations either
 * side. Returns draw(index).
 */
export function printStationBoard(scene) {
  const texture = canvasTexture(1472, 400, () => {});
  print(scene, /^print_stn_/, texture, {lit: true});
  const g = texture.image.getContext('2d');
  const {width: w, height: h} = texture.image;
  return i => {
    const station = STATIONS[i];
    g.fillStyle = '#fdfdfa';
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#111';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.font = '150px "Yatra One"';
    g.fillText(station.hi, w / 2, 112, w - 80);
    g.font = '700 104px "Bricolage Grotesque"';
    g.fillText(station.en.toUpperCase(), w / 2, 248, w - 80);
    g.fillStyle = PINK;
    g.fillRect(0, h - 76, w, 76);
    g.fillStyle = '#fff';
    g.font = '600 38px "Bricolage Grotesque"';
    g.textAlign = 'left';
    if (i > 0) g.fillText('← ' + STATIONS[i - 1].en, 36, h - 36);
    g.textAlign = 'right';
    if (i < STATIONS.length - 1) g.fillText(STATIONS[i + 1].en + ' →', w - 36, h - 36);
    g.textAlign = 'center';
    g.fillText(station.when, w / 2, h - 36);
    texture.needsUpdate = true;
  };
}

const seatSign = (background, hindi, english, drawIcon) =>
  canvasTexture(512, 512, (g, w, h) => {
    g.fillStyle = '#fff';
    g.fillRect(0, 0, w, h);
    g.fillStyle = background;
    g.fillRect(14, 14, w - 28, h - 28);
    g.fillStyle = '#fff';
    g.strokeStyle = '#fff';
    g.lineWidth = 16;
    g.lineCap = 'round';
    drawIcon(g);
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.font = '62px "Yatra One"';
    wrapText(g, hindi, w / 2, 318, w - 70, 66);
    g.font = '700 34px "Bricolage Grotesque"';
    wrapText(g, english, w / 2, 440, w - 60, 38);
  });

function womanIcon(g) {
  g.beginPath();
  g.arc(256, 84, 34, 0, 7);
  g.fill();
  g.beginPath();
  g.moveTo(256, 124);
  g.lineTo(196, 244);
  g.lineTo(316, 244);
  g.closePath();
  g.fill();
}

function elderIcon(g) {
  g.beginPath();
  g.arc(236, 80, 32, 0, 7);
  g.fill();
  g.beginPath();
  g.moveTo(236, 122);
  g.lineTo(226, 190);
  g.lineTo(248, 246);
  g.moveTo(232, 150);
  g.lineTo(290, 176);
  g.lineTo(296, 246);
  g.stroke();
}

export function printSeatSigns(scene) {
  const ladies = seatSign(PINK, 'केवल महिलाएं', 'LADIES ONLY', womanIcon);
  const senior = seatSign('#0c8a4c', 'वृद्ध एवं दिव्यांगजन', 'FOR OLD OR PHYSICALLY CHALLENGED', elderIcon);
  print(scene, /^print_sign_ladies_/, ladies, {glow: 0.2});
  print(scene, /^print_sign_senior_/, senior, {glow: 0.2});
}

const ADS = {
  storeos: ['storeOS', 'You run the business. storeOS runs the store.', '#d6302a'],
  signal: ['Signal', 'Stop opening 400 tabs to find one job.', '#1f6feb'],
  samora: ['Samora', 'Voice agents. A human is one tap away.', '#7a3cff'],
  hiring: ['Hiring?', 'The guy on the wall is free after 3am.', '#ff8a1e'],
  ad5: ['Tealbox', 'Where this line started.', '#12908a'],
  ad6: ['Auric AI', 'Second stop. Still on the map.', '#c9972b'],
};

export function printAds(scene) {
  for (const [key, [name, line, color]] of Object.entries(ADS)) {
    const texture = canvasTexture(1840, 224, (g, w, h) => {
      g.fillStyle = '#fbf7ee';
      g.fillRect(0, 0, w, h);
      g.fillStyle = color;
      g.fillRect(0, 0, 26, h);
      g.textBaseline = 'middle';
      g.font = '104px "Yatra One"';
      g.fillText(name, 70, h / 2 + 6);
      const lineX = 70 + g.measureText(name).width + 60;
      g.fillStyle = '#2a2a2a';
      g.font = '600 56px "Bricolage Grotesque"';
      g.fillText(line, lineX, h / 2 + 6, w - lineX - 40);
    });
    print(scene, new RegExp(`^print_ad_${key}$`), texture, {glow: 0.3});
  }
}
