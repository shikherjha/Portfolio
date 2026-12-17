// "How I built it" articles open over the world, so closing one drops you back where you were.
import {$} from '../dom.js';
import {state} from '../state.js';

const reader = $('#reader');
const isOpen = () => reader.classList.contains('open');
let pauseTimer;

export function openWork(article) {
  reader.innerHTML = `<iframe src="/work/${article}.html" title="How I built it"></iframe>`;
  requestAnimationFrame(() => reader.classList.add('open'));
  clearTimeout(pauseTimer);
  pauseTimer = setTimeout(() => (state.paused = true), 700); // once the page covers the scene
}

function closeWork() {
  clearTimeout(pauseTimer);
  state.paused = false;
  reader.classList.remove('open');
  setTimeout(() => {
    if (!isOpen()) reader.innerHTML = '';
  }, 650);
}

// the article's own back button and links talk to us
addEventListener('message', e => {
  if (e.origin !== location.origin || !e.data?.work) return;
  if (e.data.work === 'close') closeWork();
  else openWork(e.data.work);
});
addEventListener('keydown', e => {
  if (e.key === 'Escape' && isOpen()) closeWork();
});
