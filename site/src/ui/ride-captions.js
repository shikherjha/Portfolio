// What the ride shows over the scene: the caption of a stop, the mark on what it talks about, and the
// rail of dots on the right.
import * as THREE from 'three';
import {MAIL} from '../config.js';
import {$} from '../dom.js';
import {actions} from '../state.js';
import {STOPS} from '../move/ride-stops.js';
import {camera} from '../scene/renderer.js';
import {hideCaptionTitle, spellCaption} from './titles.js';

const captionBox = $('#cap');
const captionText = $('#cap .in');
const mark = $('#wire');
const markRing = mark.querySelector('circle');
const twoDigits = n => String(n).padStart(2, '0');
let shown = -1;

/** Show the caption of a stop; -1 for none. */
export function showCaption(index) {
  if (index === shown) return;
  shown = index;
  captionBox.classList.remove('on');
  mark.classList.remove('on');
  hideCaptionTitle();
  const stop = STOPS[index];
  if (!stop?.caption) return;
  const {kicker, title, line} = stop.caption;
  const words = title
    .split(' ')
    .map((word, i) => `<span style="transition-delay:${i * 70}ms">${word}</span>`)
    .join(' ');
  captionText.innerHTML =
    `<small>${kicker}<b>${twoDigits(index)} / ${twoDigits(STOPS.length - 1)}</b></small>` +
    `<h3>${words}</h3><p>${line}</p>${captionButtons(stop.caption)}`;
  spellCaption(captionText.querySelector('h3'), title, stop.place);
  requestAnimationFrame(() => captionBox.classList.add('on'));
}

function captionButtons({more, moreLabel, mail, call}) {
  if (!more && !mail) return '';
  const buttons = [];
  if (call) buttons.push('<button data-call>Talk to virtual me</button>');
  if (mail) buttons.push(`<a href="${MAIL}">Email me</a>`);
  if (more) buttons.push(`<button data-more="${more}">${moreLabel || 'How I built it'} →</button>`);
  return `<div class="go">${buttons.join('')}</div>`;
}

captionBox.addEventListener('click', e => {
  if (e.target.closest('[data-call]')) return actions.openPanel('virtual');
  const more = e.target.closest('[data-more]');
  if (more) actions.openPanel(more.dataset.more);
});

const projected = new THREE.Vector3();

/** Every frame at a stop: keep the pulsing ring on the thing the caption is about. */
export function placeMark(index) {
  const {marker} = STOPS[index];
  if (!marker) return mark.classList.remove('on');
  projected.set(...marker).project(camera);
  markRing.setAttribute('cx', (projected.x * 0.5 + 0.5) * innerWidth);
  markRing.setAttribute('cy', (-projected.y * 0.5 + 0.5) * innerHeight);
  mark.classList.toggle('on', captionBox.classList.contains('on') && projected.z < 1);
}

const PLACE_NAMES = {roofs: 'Roof', room: 'Room', metro: 'Metro'};
let dots = [];

export function buildRail(onPick) {
  const rail = $('#rail');
  let heading = null;
  dots = STOPS.map((stop, i) => {
    if (stop.place !== heading) {
      heading = stop.place;
      rail.appendChild(Object.assign(document.createElement('b'), {textContent: PLACE_NAMES[heading]}));
    }
    const dot = document.createElement('button');
    dot.innerHTML = `<span>${stop.name}</span><i></i>`;
    dot.setAttribute('aria-label', stop.name);
    dot.onclick = () => onPick(i);
    return rail.appendChild(dot);
  });
}

export function markRail(current) {
  dots.forEach((dot, i) => {
    dot.classList.toggle('on', i === current);
    dot.classList.toggle('done', i < current);
  });
}
