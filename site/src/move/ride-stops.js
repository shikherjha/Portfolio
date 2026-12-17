// The stops of the ride, in order: where the camera stands, what the caption says, where it points.
import * as THREE from 'three';
import {PLACES} from '../scene/places.js';
import {camera} from '../scene/renderer.js';
import {vec} from '../scene/util.js';
import {visitor} from '../visitor.js';
import {homeShot, lensFov, shotFrom} from './camera.js';

const from = (pos, tgt, lens) => () => ({pos: vec(pos), tgt: vec(tgt), lens});
const coachCamera = name => () => shotFrom(PLACES.metro.meta.cameras[name], null, 6);

/** Straight on to the kite in the lane wire, from the side the roof is on, with some wire either side. */
function kiteShot() {
  const box = new THREE.Box3().setFromObject(PLACES.roofs.scene.getObjectByName('lane_kite'));
  const tgt = box.getCenter(new THREE.Vector3());
  const size = box.getSize(new THREE.Vector3());
  const home = homeShot('roofs').pos;
  const axis = size.x < size.z ? 'x' : 'z';
  const toward = new THREE.Vector3();
  toward[axis] = Math.sign(home[axis] - tgt[axis]) || 1;
  const halfView = Math.tan((lensFov(32) * Math.PI) / 360);
  const fit = Math.max(size.x, size.z) / 2 / halfView / Math.min(1, camera.aspect);
  const distance = fit * 1.6 + 2;
  const pos = tgt.clone().addScaledVector(toward, distance);
  pos.y -= distance * 0.12;
  return {pos, tgt, lens: 32};
}

/** A link made for someone (?for=) gets its own stop: the kite with their name on it. */
const welcomeStop = visitor && {
  place: 'roofs',
  name: 'Welcome',
  shot: kiteShot,
  caption: {kicker: 'Caught in the wire', title: 'Welcome', line: visitor.line},
};

// caption: more = a card to open (moreLabel, else "How I built it"); call and mail add their buttons.
// marker: a point in the scene that pulses. station: where the train should be.
export const STOPS = [
  {place: 'roofs', name: 'The roof', shot: () => homeShot('roofs')},
  ...(welcomeStop ? [welcomeStop] : []),
  {
    place: 'roofs',
    name: 'Me',
    shot: from([-9.5, 16.4, 15.5], [-1.7, 13.5, 2.9], 62),
    marker: [-1.96, 14.7, 2.86],
    caption: {
      kicker: 'Namaste',
      title: "That's me",
      line: "I'm Shikher. I'm the founder of Signal and storeOS. I was also on the founding team at Samora AI (YC W26).",
      more: 'me',
      moreLabel: 'Who is this guy',
      call: true,
    },
  },
  {
    place: 'roofs',
    name: 'Signal',
    shot: from([9.5, 16.2, 15], [12.1, 14.5, -4.8], 50),
    marker: [12.1, 16.1, -4.8],
    caption: {
      kicker: 'Founder · live',
      title: 'Signal',
      line: 'Signal applies to jobs for you. Every day it reads thousands of company career pages, finds the ones you can actually get, and fills the forms. 500+ people use it, 30+ pay for it.',
      more: 'signal',
    },
  },
  {
    place: 'roofs',
    name: 'storeOS',
    shot: from([-6, 17.8, 15], [-3.2, 16, -4.4], 50),
    marker: [-3.2, 17.5, -4.4],
    caption: {
      kicker: 'Founder · private beta',
      title: 'storeOS',
      line: 'To run one online store, a brand needs a developer, an agency and ten tools. With storeOS you just talk to it. Live store in under 2 minutes, and 100 brands are waiting to get in.',
      more: 'storeos',
    },
  },
  {
    place: 'roofs',
    name: 'Samora AI',
    shot: from([-6, 4.4, 16.5], [-0.4, 2.1, 4.6], 55),
    marker: [-0.4, 3.0, 4.9],
    caption: {
      kicker: 'YC W26 · founding team',
      title: 'Samora AI',
      line: 'AI that answers the phone for businesses, and hands the call to a human when it should. I joined as an intern and ended up on the founding team.',
      more: 'samora',
      call: true,
    },
  },
  {
    place: 'roofs',
    name: 'The window',
    shot: from([-3.5, 16, 11.5], [1.5, 14, 0.2], 70),
    marker: [1.5, 14.2, 0.1],
    caption: {
      kicker: 'Second floor',
      title: 'Come inside',
      line: 'Signal and storeOS were both built in this room. Come see.',
    },
  },
  {
    place: 'room',
    name: 'My room',
    shot: () => homeShot('room'),
    caption: {
      kicker: 'My room',
      title: 'This is the room',
      line: 'I sat in that chair sixteen hours a day. Bhavya did sixteen on the bed. Click around.',
    },
  },
  {
    place: 'room',
    name: 'Scoreboard',
    shot: from([2.5, 1.46, -3.97], [3.36, 0.9, -3.9], 20),
    marker: [3.35, 1.165, -3.64],
    caption: {
      kicker: 'Contests',
      title: 'The scoreboard',
      line: "4th of 70,000+ at HackOn with Amazon. I don't like losing. I once left a birthday party because my team lost at cricket.",
      more: 'standings',
      moreLabel: 'Full standings',
    },
  },
  {
    place: 'room',
    name: 'Hacker Cup',
    shot: from([2.0, 1.5, -2.8], [2.46, 0.74, -3.82], 30),
    marker: [2.36, 0.76, -3.64],
    caption: {
      kicker: 'Meta Hacker Cup',
      title: 'They sent a T-shirt',
      line: 'Cleared round 1, finished 1531 in round 2. It lives on the chair, with most of my clothes.',
    },
  },
  {
    place: 'room',
    name: 'Side projects',
    shot: from([3.04, 1.03, -3.95], [3.18, 0.75, -4.44], 24),
    caption: {
      kicker: 'My hobby, honestly',
      title: 'Side projects',
      line: 'Not the startups, just things I wanted to exist. Each one has a sticker on the back of my laptop lid.',
      more: 'projects',
      moreLabel: 'Close the lid',
    },
  },
  {
    place: 'metro',
    name: 'Pink Line',
    shot: () => homeShot('metro'),
    caption: {
      kicker: 'Pink Line',
      title: "Where I've worked",
      line: 'Four stations. Keep scrolling and the train stops at each one.',
    },
  },
  {
    place: 'metro',
    name: 'Tealbox',
    station: 0,
    shot: from([4.3, 2.15, 2.5], [5.55, 2.0, -2], 20),
    caption: {
      kicker: 'May 2025 · first job',
      title: 'Tealbox Digital',
      line: 'My first job. I built the backend, then AI agents in Slack that did the daily reports for the team. 90% less manual work.',
      more: 'tealbox',
    },
  },
  {
    place: 'metro',
    name: 'Auric AI',
    station: 1,
    shot: from([6.25, 2.15, 2.5], [4.95, 2.0, -2], 20),
    caption: {
      kicker: 'May 2026 · SDE intern',
      title: 'Auric AI',
      line: 'An AI model is only as good as its labels. I built the pipeline that takes in satellite images and catches bad labels before they reach training.',
      more: 'auric',
    },
  },
  {
    place: 'metro',
    name: 'Samora AI',
    station: 2,
    shot: from([4.3, 2.2, 2.2], [5.55, 2.05, -2], 22),
    caption: {
      kicker: 'Jun – Nov 2026 · YC W26',
      title: 'Samora AI',
      line: 'Founding team and software engineer. I joined while I was still at Auric, and did both till mid July. Built the first agent harness here, and the part where a human takes over a live call.',
      more: 'samora',
    },
  },
  {
    place: 'metro',
    name: 'Amazon',
    station: 3,
    shot: coachCamera('aisle'),
    caption: {
      kicker: 'Next station',
      title: 'Amazon',
      line: "Incoming SDE. The train hasn't reached there yet. Neither have I.",
    },
  },
  {
    place: 'metro',
    name: 'Say hello',
    station: 3,
    shot: coachCamera('bay'),
    caption: {
      kicker: 'End of the line',
      title: 'Building something?',
      line: "So am I. Tell me what it is and I'll tell you honestly what I think. And get me early. I'm like Bitcoin in 2009.",
      mail: true,
      call: true,
      more: 'resume',
      moreLabel: 'Résumé',
    },
  },
];

export const firstStopOf = place => STOPS.findIndex(stop => stop.place === place);
export const lastStopOf = place => STOPS.map(stop => stop.place).lastIndexOf(place);
