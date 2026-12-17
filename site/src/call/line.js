// The phone, before anyone picks it up. The call itself (and LiveKit, which is large) is only fetched when
// someone presses "Start talking".
import {CALL_URL, MAIL, params} from '../config.js';

const SILENT = {talk: false, open: 0, wide: 0, round: 0};

/** Shared with the figure in the coach, which moves its mouth by it. call.js replaces step and mouth. */
export const call = {
  on: false,
  level: 0, // how loud he is, 0 to 1
  practice: params.has('practice'),
  voice: params.get('voice') === 'E' ? 'E-autopilot' : 'D-roommate',
  onStart: null,
  onEnd: null,
  step: () => 0,
  mouth: () => SILENT,
  start: startCall,
};

let dial = null;
let audio = null;

export async function startCall() {
  if (call.on) return;
  // made now, inside the click, or the browser won't let it ring
  audio ||= new (window.AudioContext || window.webkitAudioContext)();
  audio.resume();
  dial ||= import('./call.js').then(({setUpCall}) => setUpCall(call, {server: CALL_URL, mail: MAIL, audio}));
  try {
    (await dial)();
  } catch (error) {
    dial = null; // the file didn't load; the next press tries again
    console.error('call', error);
  }
}
