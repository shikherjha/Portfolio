// The Metro line in the corner: which place you are in, and the buttons next to it.
import {$} from '../dom.js';
import {SOUND} from '../sound.js';
import {actions, state} from '../state.js';
import {PLACES} from '../scene/places.js';
import {closePanel} from './panels.js';

/** Moves the little coach to a station. */
export function markStation(key) {
  here = key;
  for (const button of document.querySelectorAll('#tabbar [data-tab]')) {
    const isHere = button.dataset.tab === key;
    button.classList.toggle('on', isHere);
    if (isHere) button.setAttribute('aria-current', 'location');
    else button.removeAttribute('aria-current');
  }
  parkTabCoach();
  let left = 16;
  for (const button of document.querySelectorAll('#nav [data-go]')) {
    const isHere = button.dataset.go === key;
    button.classList.toggle('on', isHere);
    if (isHere) left = button.offsetLeft - 2;
  }
  $('#nav .coach').style.left = left + 'px';
}

let here = 'roofs';

/** Phones: the same little coach rides the line along the top of the tab bar and stops over where you are. */
function parkTabCoach() {
  const tab = document.querySelector(`#tabbar [data-tab="${here}"]`);
  const coach = $('#tabbar .coach');
  if (!tab || !coach || !tab.offsetWidth) return;
  coach.style.transform = `translateX(${tab.offsetLeft + tab.offsetWidth / 2 - coach.offsetWidth / 2}px)`;
}
addEventListener('resize', parkTabCoach);

const speakerIcon = on =>
  `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M4 9h4l5-4v14l-5-4H4z" fill="currentColor"/>${
    on ? '<path d="M16 9a4 4 0 0 1 0 6M18.5 6.5a8 8 0 0 1 0 11"/>' : '<path d="M17 9l5 6M22 9l-5 6"/>'
  }</svg>`;

/** On a phone the card is a sheet: swipe it down to close it (only from the top of its scroll, so a long card still scrolls). */
function swipeDownToClose(panel) {
  let startY = null;
  let pulled = 0;
  panel.addEventListener(
    'touchstart',
    e => {
      startY = panel.scrollTop <= 0 ? e.touches[0].clientY : null;
      pulled = 0;
    },
    {passive: true},
  );
  panel.addEventListener(
    'touchmove',
    e => {
      if (startY == null) return;
      pulled = Math.max(0, e.touches[0].clientY - startY);
      panel.style.transition = 'none';
      panel.style.transform = pulled ? `translateY(${pulled}px)` : '';
    },
    {passive: true},
  );
  panel.addEventListener('touchend', () => {
    if (startY == null) return;
    panel.style.transition = panel.style.transform = '';
    if (pulled > 90) closePanel();
    startY = null;
  });
}

export function setUpNav() {
  for (const button of document.querySelectorAll('#nav [data-go]'))
    button.onclick = () => actions.enterPlace(button.dataset.go);
  $('#back').onclick = () => actions.enterPlace('roofs');
  $('#callme').onclick = () => actions.openPanel('virtual');
  for (const button of document.querySelectorAll('#tabbar [data-tab]'))
    button.onclick = () =>
      button.dataset.tab === 'call' ? actions.openPanel('virtual') : actions.enterPlace(button.dataset.tab);
  swipeDownToClose($('#panel'));
  requestAnimationFrame(parkTabCoach);
  $('#tod').onclick = () => PLACES.roofs.setDay?.(!state.day);

  const speaker = $('#snd');
  speaker.innerHTML = speakerIcon(false);
  speaker.onclick = () => SOUND.set(!SOUND.on);
  SOUND.onchange = on => {
    speaker.innerHTML = speakerIcon(on);
    speaker.setAttribute('aria-label', on ? 'Turn sound off' : 'Turn sound on');
    speaker.classList.toggle('on', on);
  };
  SOUND.arm();
}
