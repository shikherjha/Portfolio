// Ride or Walk. Changing is a moment of its own: footprints cross the screen, or the train does, and then
// the controls change hands.
import {asset} from '../assets.js';
import {REDUCED_MOTION} from '../config.js';
import {$} from '../dom.js';
import {SOUND} from '../sound.js';
import {state} from '../state.js';
import {ride} from '../move/ride.js';
import {closePanel} from './panels.js';

const STEPS = 9;

function footprints() {
  const prints = Array.from({length: STEPS}, (_, i) => {
    const isLeft = i % 2;
    if (i) setTimeout(() => SOUND.stick(), i * 85);
    const style = `--r:rotate(68deg);left:${4 + i * 10.6}vw;top:${isLeft ? 22 : 34}%;animation-delay:${i * 0.085}s`;
    return `<img class="ft" src="${asset(`m/board/foot${isLeft ? 'l' : 'r'}.webp`)}" alt="" style="${style}">`;
  });
  return prints.join('') + '<p>Walk<small>You have the legs now. Go anywhere, click anything.</small></p>';
}

const train = () =>
  `<img class="tr" src="${asset('m/board/ride.webp')}" alt=""><p>Ride<small>Sit back and scroll.</small></p>`;

export function setUpModeSwitch() {
  const button = $('#free');
  const overlay = $('#mode');
  let clearTimer;

  button.onclick = () => {
    const toWalk = state.riding;
    clearTimeout(clearTimer);
    button.setAttribute('aria-checked', String(toWalk));
    closePanel();
    SOUND.tap();
    const change = () => (toWalk ? ride.stop() : ride.start());
    if (REDUCED_MOTION) return change();
    overlay.innerHTML = toWalk ? footprints() : train();
    overlay.classList.remove('on');
    void overlay.offsetWidth; // restarts the animation
    overlay.classList.add('on');
    setTimeout(change, toWalk ? 900 : 620);
    clearTimer = setTimeout(() => {
      overlay.classList.remove('on');
      overlay.innerHTML = '';
    }, 1950);
  };
  if (ride.off) button.style.display = 'none';
}
