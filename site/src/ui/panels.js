// The card that slides in from the right. Its words live in content.js, its looks in cards-*.css.
import {$} from '../dom.js';
import {PANELS} from '../content.js';
import {SOUND} from '../sound.js';
import {state} from '../state.js';
import {startCall} from '../call/line.js';
import {LID} from '../scene/laptop-lid.js';
import {hasMoment, playMoment} from '../scene/moments.js';
import {loadVirtualMe} from '../scene/virtual-me.js';
import {openWork} from './reader.js';

const panel = $('#panel');

/** On the roof a startup first plays its moment, in the room Side projects shuts the laptop lid; `full` goes straight to the card. */
export function openPanel(key, full) {
  if (!full && hasMoment(key)) return void playMoment(key);
  if (!full && key === 'projects' && state.place === 'room') return void LID.show();
  SOUND.paper();
  closePanel();
  if (key === 'virtual') loadVirtualMe(); // a head start, so he is there when the call begins
  const {style, title, tag, body} = PANELS[key];
  const card = panel.querySelector('.card');
  card.className = 'card ' + style;
  card.innerHTML = `<h2>${title}</h2><div class="tag">${tag || ''}</div>${body}`;
  panel.classList.add('open');
}

export function closePanel() {
  panel.classList.remove('open');
  const player = panel.querySelector('.deck iframe');
  if (!player) return;
  player.remove();
  SOUND.hush(false);
}

/** A song plays in Spotify's own player inside the card; our guitar stops while it's there. */
export function playSong(id) {
  const deck = panel.querySelector('.deck');
  if (!deck) return;
  for (const row of panel.querySelectorAll('.songs li'))
    row.classList.toggle('on', row.querySelector('button').dataset.song === id);
  SOUND.hush(true);
  deck.innerHTML = `<iframe src="https://open.spotify.com/embed/track/${id}?theme=0" title="Spotify player" allow="autoplay; clipboard-write; encrypted-media; fullscreen" loading="lazy"></iframe>`;
}

panel.querySelector('.x').onclick = closePanel;
panel.addEventListener('click', e => {
  const song = e.target.closest('[data-song]');
  if (song) playSong(song.dataset.song);
  if (e.target.closest('[data-talk]')) {
    e.preventDefault();
    closePanel();
    startCall();
  }
  const article = e.target.closest('a[data-work]');
  if (article) {
    e.preventDefault();
    openWork(article.dataset.work);
    closePanel();
  }
});
addEventListener('keydown', e => {
  if (e.key === 'Escape') closePanel();
});
// the form on storeOS's card prints what you typed on the bill
document.addEventListener('submit', e => {
  if (e.target.id !== 'sellf') return;
  e.preventDefault();
  const product = e.target.querySelector('input').value.trim();
  const line = $('#sellrow b');
  if (product && line) line.textContent = '"' + product.slice(0, 18) + '"';
});
