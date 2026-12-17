// The flat page. Facts come from content.js, so they live in one place. A copy of prototypes/f-world/lite/lite.js
// that differs only in the import lines below.
import {ME, PANELS, SONGS} from './content.js';
import {call as CALL} from './call/line.js';

window.__flatRan = true; // lite.html keeps the roof cover only once this runs
const $ = s => document.querySelector(s);
const esc = s => String(s).replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'})[c]);
const curly = s => s.replace(/(\w)'(\w)/g, '$1’$2').replace(/'(\d)/g, '’$1');
/** A panel's HTML as an inert fragment: nothing in it loads. */
const panel = key => { const t = document.createElement('template'); t.innerHTML = PANELS[key].body; return t.content };
const text = el => (el ? el.textContent.trim() : '');
const ext = href => (/^https?:/.test(href) ? ' target="_blank" rel="noopener"' : '');
const link = (a, label, cls = '') => a ? `<a class="go ${cls}" href="${esc(a.getAttribute('href'))}"${ext(a.getAttribute('href'))}>${esc(label)}</a>` : '';
/** The value of a row whose label matches. */
const value = (frag, re) => text([...frag.querySelectorAll('.row, .r')].find(r => re.test(text(r.querySelector('span'))))?.querySelector('b'));

// ---- the front page. The roof sits over the paper like a laptop sticker: the first PEEL px of scrolling peel it
// off from the bottom corner (arriving from the 3D page, the view you left peels off by itself instead). The next
// PRESS px press the front-page photo flat: frames 0 to 55 of an 8 x 7 sheet (0-3 still, 4-39 pressed thin,
// 40-47 the die-cut edge, 48-55 slapped on; blender/flat_ideas.py + tools/pack_sticker.js).
const hero = $('#hero'), sp = $('#sp'), cap = $('#cap'), cover = $('#cover'), roofpic = $('#roofpic'), flap = $('#flap');
const still = matchMedia('(prefers-reduced-motion: reduce)'), from3d = document.documentElement.classList.contains('from3d');
const PEEL = from3d ? 0 : 520, PRESS = 560, LAST = 55, LIFT = 64; // LIFT: the corner already curls up a little
const CAPTIONS = [
  [8, 'Shikher Jha, founder of Signal and storeOS, on his roof.'],
  [40, 'Hold on. Pressing out the third dimension.'],
  [Infinity, 'Pressed flat for the no-3D version. Same facts, fewer polygons.'],
];
hero.style.setProperty('--pin', still.matches ? '0px' : PEEL + PRESS + 'px');

/** Peels the roof off by t (0 stuck down, 1 gone): the box is cut along x + y = s, in px so the fold is a true
 * mirror. What is left of the roof stays; what is past the fold flips over it as the cream backing. */
function peel(t) {
  const W = innerWidth, H = innerHeight, s = (W + H - LIFT) * (1 - t);
  cover.classList.toggle('gone', t >= 1);
  if (t >= 1) return;
  const box = [[0, 0], [W, 0], [W, H], [0, H]], keep = [], cut = [];
  for (let k = 0; k < 4; k++) {
    const a = box[k], b = box[(k + 1) % 4], fa = a[0] + a[1] - s, fb = b[0] + b[1] - s;
    (fa <= 0 ? keep : cut).push(a);
    if (fa * fb < 0) {
      const u = fa / (fa - fb), q = [a[0] + u * (b[0] - a[0]), a[1] + u * (b[1] - a[1])];
      keep.push(q);
      cut.push(q);
    }
  }
  const poly = pts => (pts.length < 3 ? 'polygon(0 0,0 0,0 0)' : `polygon(${pts.map(([x, y]) => `${x.toFixed(1)}px ${y.toFixed(1)}px`).join(',')})`);
  roofpic.style.clipPath = poly(keep);
  flap.style.clipPath = poly(cut.map(([x, y]) => [s - y, s - x]));
}

let sheet = null, ready = false, shown = -1, queued = 0, playing = false;
function loadSheet() {
  if (sheet) return;
  sheet = new Image();
  sheet.src = sp.dataset.sheet;
  sheet.decode().then(() => { ready = true; sp.style.backgroundImage = `url("${sheet.src}")`; shown = -1; draw() }, () => {});
}
function press(f) {
  const line = CAPTIONS.find(([until]) => f < until)[1];
  if (cap.textContent !== line) cap.textContent = line;
  if (f === shown) return;
  shown = f;
  if (f > 0 && !still.matches) loadSheet(); // reduced motion: the picture already shows the last frame
  if (!ready) return;
  sp.classList.add('sheet');
  sp.style.backgroundPosition = `${(f % 8) / 7 * 100}% ${Math.floor(f / 8) / 6 * 100}%`;
}
const clamp01 = v => Math.min(1, Math.max(0, v));
function draw() {
  queued = 0;
  if (still.matches) return press(LAST);
  const y = scrollY - hero.offsetTop;
  if (!playing) peel(PEEL ? clamp01(y / PEEL) : 1);
  press(Math.round(clamp01((y - PEEL) / PRESS) * LAST));
}
addEventListener('scroll', () => { if (!queued) queued = requestAnimationFrame(draw) }, {passive: true});
addEventListener('resize', () => { shown = -1; draw() });
still.addEventListener('change', () => location.reload());

/** Runs the peel from one t to another over ms, then calls done. */
function animatePeel(from, to, ms, done) {
  playing = true;
  const start = performance.now(), ease = x => (x < 0.5 ? 2 * x * x : 1 - (-2 * x + 2) ** 2 / 2);
  (function step(now) {
    const x = clamp01((now - start) / ms);
    peel(from + (to - from) * ease(x));
    if (x < 1) return requestAnimationFrame(step);
    playing = false;
    done?.();
  })(start);
}
if (from3d && !still.matches) {
  // the view you left, still on screen: let it sit a beat, then peel it off (scrolling meanwhile waits)
  playing = true;
  peel(0);
  setTimeout(() => animatePeel(0, 1, 1100, draw), 250);
} else draw();

// this browser has no WebGL (the 3D page sent it here): there's no 3D roof to go back to
if (new URLSearchParams(location.search).has('nogl')) for (const a of document.querySelectorAll('a.go[href="./"]')) a.hidden = true;

// back to the 3D roof: the roof sticks itself back down over the paper, then the 3D page loads under it
document.addEventListener('click', e => {
  const a = e.target.closest('a.go[href="./"]');
  if (!a || still.matches || e.metaKey || e.ctrlKey || e.shiftKey || e.button) return;
  e.preventDefault();
  let snap = null;
  try { snap = sessionStorage.getItem('snap') } catch {}
  if (snap) roofpic.style.backgroundImage = `url("${snap}")`;
  document.documentElement.classList.add('leaving');
  animatePeel(1, 0, 700, () => { location.href = a.href });
});
// back here from the 3D page with the back button: the page comes from memory with the roof stuck down
addEventListener('pageshow', e => {
  if (!e.persisted) return;
  document.documentElement.classList.remove('leaving');
  playing = false;
  if (from3d) peel(1);
  draw();
});

// the sheet waits until the page has shown; scrolling earlier asks for it at once
if (!still.matches) {
  const later = () => (window.requestIdleCallback || setTimeout)(loadSheet);
  document.readyState === 'complete' ? later() : addEventListener('load', later, {once: true});
}

// under the paper's name, like any morning paper: today's date
$('#dateline').textContent = new Date().toLocaleDateString('en-GB', {weekday: 'long', day: 'numeric', month: 'long', year: 'numeric'});

// ---- pass
$('#meline').textContent = curly(ME.line);
const me = panel('me'), cv = panel('resume');
const meLink = re => [...me.querySelectorAll('.links a')].find(a => re.test(a.textContent));
$('#passlinks').innerHTML = [
  link(meLink(/mail/i), 'Mail me'),
  link(meLink(/github/i), 'GitHub'),
  link(meLink(/linkedin/i), 'LinkedIn'),
  link(cv.querySelector('.links a[href$=".pdf"]'), 'Résumé (uncle’s copy)'),
  '<button class="go" type="button" data-talk>Call virtual me</button>',
].join('');
$('#passlinks').querySelector('a[href$=".pdf"]')?.setAttribute('target', '_blank');

// ---- Signal
const sig = panel('signal'), sigLinks = [...sig.querySelectorAll('.links a')];
const [pitch, ...aside] = [...sig.querySelectorAll('p:not(.links)')].map(p => curly(text(p)));
$('#leadstory').innerHTML = `${esc(pitch)} <b>${esc(value(sig, /people using/i))} people</b> use it, <b>${esc(value(sig, /paying/i))} pay</b>, ${esc(value(sig, /signups/i).replace('–', ' to '))} sign up every day. <a href="#signal">More on page 3 →</a>`;
$('#signal').innerHTML = `<span class="kick">${esc(PANELS.signal.tag.replace(/\s*·\s*/g, ' · '))}</span>
  <h3>${esc(PANELS.signal.title)}</h3><p>${esc(pitch)}</p>
  <div class="stats">${[[/people using/i, 'people using it'], [/paying/i, 'actually paying'], [/signups/i, 'signups a day'], [/open jobs/i, 'open jobs, India']]
    .map(([re, label]) => `<div><b>${esc(value(sig, re))}</b>${label}</div>`).join('')}</div>
  ${aside.map(p => `<p class="aside">${esc(p)}</p>`).join('')}
  <div class="row-links">${link(sigLinks.find(a => /^https?:/.test(a.getAttribute('href'))), text(sigLinks.find(a => /^https?:/.test(a.getAttribute('href')))))}${link(sigLinks.find(a => /work\//.test(a.getAttribute('href'))), 'How I built it →')}</div>`;

// ---- storeOS, as the bill it is on the roof
const sto = panel('storeos'), stoLinks = [...sto.querySelectorAll('.links a')], notes = sto.querySelectorAll('.rc > .c');
$('#storeline').textContent = `storeOS builds a live store from one line. ${value(sto, /waitlist/i)} brands on the waitlist.`;
$('#storeos').innerHTML = `<span class="kick">${esc(text(notes[0]))}</span><h3>${esc(PANELS.storeos.title)}</h3>
  <div class="rows">${[...sto.querySelectorAll('.r')].map(r => {
    const l = text(r.querySelector('span'));
    return `<div><span>${esc(l[0].toLowerCase() + l.slice(1))}</span><b>${esc(text(r.querySelector('b')))}</b></div>`;
  }).join('')}</div>
  <b class="total">${esc(text(sto.querySelector('.rc > b')))}</b><span class="tagline">${esc(text(notes[notes.length - 1]))}</span>
  <div class="row-links">${link(stoLinks.find(a => /^https?:/.test(a.getAttribute('href'))), text(stoLinks.find(a => /^https?:/.test(a.getAttribute('href')))))}${link(stoLinks.find(a => /work\//.test(a.getAttribute('href'))), 'How I built it →')}</div>`;

// ---- scoreboard rows
$('#scores').innerHTML = [...panel('standings').querySelectorAll('.rw')].map(r => {
  const p = r.querySelector('p'), name = text(p.querySelector('b')), tag = text(p).slice(name.length).trim();
  return `<div class="score"><span>${esc(name)} <small>${esc(tag)}</small></span><b>${esc(r.querySelector('.pl').getAttribute('aria-label'))}</b></div>`;
}).join('');

// ---- songs, each one opens in Spotify
$('#songs').innerHTML = SONGS.map(([song, artist, id]) =>
  `<li><a href="https://open.spotify.com/track/${esc(id)}" target="_blank" rel="noopener" aria-label="${esc(song)} by ${esc(artist)}, on Spotify">${esc(song)} <span>· ${esc(artist)}</span></a></li>`).join('');

// ---- films
$('#films').textContent = [...panel('films').querySelectorAll('ol.films li')].map(li => curly(li.firstChild.textContent.trim())).join('\u00a0· ');

// ---- the call: the same call as on the roof, so a phone that can't run the 3D can still talk to me
const room = $('#callroom'), fab = $('#callfab');
let last = 0, loop = 0, began = 0;
function talking(now) {
  const dt = Math.min(0.1, (now - (last || now)) / 1000), mouth = CALL.mouth(dt);
  last = now;
  room.style.setProperty('--lv', (CALL.step(dt) || 0).toFixed(3));
  room.style.setProperty('--open', (mouth.talk ? mouth.open : 0).toFixed(3));
  if (document.body.classList.contains('calling') || now - began < 3000) loop = requestAnimationFrame(talking);
  else loop = last = 0;
}
document.addEventListener('click', e => {
  if (!e.target.closest('[data-talk]')) return;
  e.preventDefault();
  began = performance.now();
  CALL.start();
  if (!loop) loop = requestAnimationFrame(talking);
});
const showFab = () => fab.classList.toggle('show', scrollY > (still.matches ? 200 : hero.offsetTop + PEEL + PRESS + 120));
addEventListener('scroll', showFab, {passive: true});
showFab();
