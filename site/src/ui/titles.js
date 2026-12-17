// His name on the roof and the ride's titles, in clay. Until the letters load, or if they never do, the
// plain headings stay.
import {LOW, REDUCED_MOTION} from '../config.js';
import {$} from '../dom.js';
import {state} from '../state.js';
import {loader} from '../scene/loader.js';
import {clayText} from './clay-text.js';

const CAPTION_COLORS = {roofs: '#f2a128', room: '#f08a6c', metro: '#ee5f9c'};
const isSmall = () => innerWidth < 700;
const between = (low, high, value) => Math.min(high, Math.max(low, value));

let clay = null;
let hero = null;
let caption = null;
let litForDay = null;

export async function loadTitles() {
  try {
    clay = await clayText({loader, low: LOW, still: REDUCED_MOTION});
    hero = clay.block({
      cap: () => (isSmall() ? 40 : between(48, 92, innerWidth * 0.056)),
      colors: ['#e0562f', '#f2a128'],
      stagger: 60,
    });
    caption = clay.block({
      cap: () => (isSmall() ? 27 : between(34, 62, innerWidth * 0.042)),
      colors: ['#fff1dc'],
    });
    hero.spell($('#brand h1'), ['SHIKHER', 'JHA']);
    document.body.classList.add('clayon');
    hero.measure();
  } catch (error) {
    clay = null;
    console.warn('clay letters did not load, plain titles stay', error);
  }
}

export function spellCaption(heading, title, place) {
  if (!clay) return;
  caption.colors = [CAPTION_COLORS[place]];
  caption.spell(heading, [title]);
  caption.on = false; // so show() starts the letters from nothing
  caption.show(true);
}

export const hideCaptionTitle = () => clay && caption.show(false);

export function stepTitles(dt, time) {
  if (!clay) return;
  const loading = $('#load');
  const body = document.body.classList;
  const onRoof = state.place === 'roofs';
  const heroHidden =
    (loading && !loading.classList.contains('open')) ||
    body.contains('riding') ||
    body.contains('flying') ||
    state.inMoment;
  hero.show(onRoof && !heroHidden);
  const day = onRoof && state.day;
  if (litForDay !== day) {
    litForDay = day;
    clay.light(day);
  }
  clay.step(dt, time);
}
