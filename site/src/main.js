// Boot: connect the parts, load the roof, open the door. Everything else lives in its own module.
import './styles/index.css';
import {DEBUG, LOW, markOpened, params} from './config.js';
import {ME} from './content.js';
import {$} from './dom.js';
import {SOUND} from './sound.js';
import {actions, state} from './state.js';
import {call} from './call/line.js';
import {startLoop, stats} from './loop.js';
import {setUpGoToPoint} from './move/go-to-point.js';
import {setUpRideInput} from './move/ride-input.js';
import {ride} from './move/ride.js';
import {enterPlace} from './move/travel.js';
import {setUpWalking} from './move/walk.js';
import {watchWorldEdge} from './move/world-edge.js';
import {arrive} from './scene/arrive.js';
import {build, buildInTurn, prefetch} from './scene/build.js';
import {PLACES} from './scene/places.js';
import {camera, controls} from './scene/renderer.js';
import * as virtualMe from './scene/virtual-me.js';
import {LID, setUpLid} from './scene/laptop-lid.js';
import {hideHint} from './ui/hint.js';
import {setUpLoaderScreen} from './ui/loader-screen.js';
import {setUpModeSwitch} from './ui/mode-switch.js';
import {setUpNav} from './ui/nav.js';
import {closePanel, openPanel} from './ui/panels.js';
import {objectAt, setUpPicking} from './ui/pick.js';
import {openWork} from './ui/reader.js';
import {loadTitles} from './ui/titles.js';
import {setUpToFlat} from './ui/to-flat.js';

Object.assign(actions, {
  openPanel,
  closePanel,
  openWork,
  enterPlace,
  startRide: ride.start,
  stopRide: ride.stop,
});
call.onStart = () => {
  SOUND.duck(true);
  ride.setCalling(true);
};
call.onEnd = () => {
  SOUND.duck(false);
  ride.setCalling(false);
};

// one sentence per line
$('#line').innerHTML = ME.line
  .split(/(?<=\.)\s+/)
  .map(sentence => `<span>${sentence}</span>`)
  .join('');

setUpNav();
setUpModeSwitch();
setUpToFlat();
setUpPicking();
setUpLid();
setUpWalking();
setUpGoToPoint();
setUpRideInput();
watchWorldEdge();
controls.addEventListener('start', hideHint);
startLoop();
loadTitles();

const loaderScreen = setUpLoaderScreen({onEnter: openTheDoor});

async function openTheDoor(hideLoader) {
  await enterPlace('roofs');
  hideLoader();
  markOpened();
  // ?go=metro and ?stop=4 jump ahead
  const place = params.get('go');
  arrive().then(() => {
    ride.start();
    if (place) ride.goToPlace(place);
    if (params.has('stop')) ride.go(+params.get('stop'));
  });
  if (place) setTimeout(() => enterPlace(place), 300);
}

async function boot() {
  try {
    await build('roofs', loaderScreen.setProgress);
    loaderScreen.finish();
  } catch (error) {
    loaderScreen.fail(error);
    console.error(error);
    return;
  }
  // the other two come while the visitor looks around. Phones only download them (no memory used yet)
  // and build each when the visitor heads there. Laptops build them, one at a time, once the clay face on the
  // loading screen is finished: building them under it made the face stutter.
  if (LOW) setTimeout(() => prefetch(['room', 'metro']), 3000);
  else loaderScreen.ready.then(() => buildInTurn(['room', 'metro']));
}
boot();

if (DEBUG) {
  Object.assign(window, {
    __P: PLACES,
    __cam: camera,
    __ctl: controls,
    __tour: ride,
    __go: enterPlace,
    __stats: () => ({fps: stats.fps, place: state.place, low: LOW, paused: state.paused}),
    __call: call,
    __openWork: openWork,
    __pick: {at: objectAt},
    __virtual: virtualMe,
    __lid: LID,
  });
}
