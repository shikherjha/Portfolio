// The call with the AI version of Shikher. Nothing here asks for a microphone until someone presses the button.
import {makeMouth} from './mouth.js';
import {makeRinger} from './ringer.js';

const PICK_UP_MS = 20000;
const MAX_LINE = 190; // characters of a long answer kept on screen

const post = (server, body, options) =>
  fetch(server, {
    method: 'POST',
    headers: {'content-type': 'application/json'},
    body: JSON.stringify(body),
    ...options,
  });

/** Builds the call screen and returns the function that dials. */
export function setUpCall(call, {server, mail, audio}) {
  const screen = document.createElement('section');
  screen.id = 'call';
  screen.setAttribute('aria-label', 'Talking to virtual Shikher');
  screen.innerHTML =
    `<p class="st" role="status"><i></i><span></span></p><p class="me"></p><p class="say"></p>` +
    `<div class="row"><button class="end">Hang up</button><button class="mute" aria-pressed="false">Mute</button><a href="${mail}">Mail the real me</a></div>` +
    `<p class="how" aria-hidden="true"></p><p class="note">You're talking to an AI with my cloned voice. The call isn't recorded.</p>`;
  document.body.appendChild(screen);
  const find = selector => screen.querySelector(selector);
  const status = find('.st span');
  const dot = find('.st i');
  const hisLine = find('.say');
  const myLine = find('.me');
  const endButton = find('.end');
  const muteButton = find('.mute');
  const timing = find('.how');

  const ring = makeRinger(audio);
  let room = null;
  let roomName = null; // to tell the server when the call ends
  let hisVoice = null; // loudness of his track
  let myVoice = null; // loudness of the microphone
  let attempt = 0; // a newer number means an older start() must give up
  let connectedAt = 0;
  let clockTimer = 0;

  const showClock = () => {
    const seconds = Math.floor((performance.now() - connectedAt) / 1000);
    status.textContent = `On the call · ${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
  };

  const closeScreen = () => {
    screen.classList.remove('on');
    document.body.classList.remove('calling');
    call.on = false;
    call.onEnd?.();
  };

  /** Ends the call. With a reason the screen stays to show it; without one it closes. */
  const endCall = reason => {
    attempt++;
    ring(false);
    clearInterval(clockTimer);
    hisVoice = myVoice = null;
    call.level = 0;
    const leaving = room;
    room = null;
    leaving?.disconnect();
    document.querySelectorAll('audio[data-call]').forEach(element => element.remove());
    if (roomName) {
      post(server, {end: roomName}, {keepalive: true}).catch(() => {});
      roomName = null;
    }
    if (!call.on) return;
    if (!reason) return closeScreen();
    status.textContent = 'Call over';
    myLine.textContent = '';
    hisLine.textContent = reason;
    endButton.textContent = 'Close';
    muteButton.style.display = 'none';
  };

  // What the caller really waits: their last word to his first sound, timed here in the page.
  const waits = (call.waits = []);
  let serverTiming = null;
  let lastHeardMe = 0;
  let lastHeardHim = 0;
  const showTiming = () => {
    if (!waits.length) return;
    const seconds = (ms, digits) => (ms / 1000).toFixed(digits) + ' s';
    const parts = serverTiming
      ? `<span>first words thought up in ${seconds(serverTiming.first_ms, 2)} · voice in ${seconds(serverTiming.tts_node_ttfb || 0, 2)}</span>`
      : '';
    timing.innerHTML = `<b>Answered in ${seconds(waits[waits.length - 1], 1)}</b>${parts}`;
  };
  const measureWait = hisLevel => {
    const now = performance.now();
    const heSpeaks = hisLevel > 0.06;
    const heWasQuiet = now - lastHeardHim > 300;
    if (heSpeaks) {
      const wait = now - lastHeardMe;
      if (lastHeardMe && wait > 150 && heWasQuiet && wait < 8000) {
        waits.push(wait);
        serverTiming = null;
        showTiming();
      }
      lastHeardMe = 0;
      lastHeardHim = now;
    } else if (heWasQuiet && myVoice.calculateVolume() > 0.05) lastHeardMe = now;
  };

  const answered = () => {
    if (connectedAt || !room) return;
    connectedAt = performance.now();
    ring(false);
    showClock();
    clockTimer = setInterval(showClock, 1000);
  };

  const resetScreen = () => {
    call.on = true;
    document.body.classList.add('calling');
    screen.classList.add('on');
    if (call.practice) find('.note').textContent = 'Practice call. What you both say is saved on this Mac.';
    status.textContent = 'Ringing…';
    hisLine.textContent = myLine.textContent = timing.textContent = '';
    waits.length = 0;
    serverTiming = null;
    lastHeardMe = lastHeardHim = connectedAt = 0;
    endButton.textContent = 'Hang up';
    muteButton.style.display = '';
    muteButton.textContent = 'Mute';
    muteButton.setAttribute('aria-pressed', 'false');
    endButton.focus({preventScroll: true});
  };

  async function start() {
    if (call.on) return;
    const mine = ++attempt;
    const cancelled = () => mine !== attempt;
    const fail = reason => cancelled() || endCall(reason);
    resetScreen();
    if (!server) return endCall('The line is closed right now. Mail me instead.');
    call.onStart?.();
    ring(true);
    try {
      const livekit = await import('livekit-client');
      let mic;
      try {
        mic = await livekit.createLocalAudioTrack({
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        });
      } catch {
        return fail(
          "I can't hear you without a microphone. Allow it in the browser and call again, or just mail me.",
        );
      }
      if (cancelled()) return mic.stop();
      const response = await post(server, {voice: call.voice, practice: call.practice});
      if (!response.ok) {
        mic.stop();
        return fail(
          response.status === 429
            ? "Line's busy. Too many people calling today. Mail me instead."
            : "The line didn't connect. Mail me instead.",
        );
      }
      const ticket = await response.json();
      if (cancelled()) return mic.stop();
      roomName = ticket.room;
      await connect(livekit, mic, ticket);
    } catch (error) {
      console.error('call', error);
      fail("The line didn't connect. Mail me instead.");
    }
  }

  async function connect(livekit, mic, {url, token}) {
    const {Room, RoomEvent, Track, createAudioAnalyser} = livekit;
    const line = (room = new Room({adaptiveStream: false, dynacast: false}));
    const isOver = () => room !== line;

    line.registerTextStreamHandler('lk.transcription', async (reader, sender) => {
      const isHim = sender.identity !== line.localParticipant.identity;
      let text = '';
      try {
        for await (const piece of reader) {
          text += piece;
          if (isOver()) return;
          if (isHim) hisLine.textContent = lastSentences(text);
          else myLine.textContent = 'You: ' + lastSentences(text);
        }
      } catch {
        // a sentence cut off by an interruption; the next one has its own stream
      }
    });
    line.on(RoomEvent.TrackSubscribed, track => {
      if (track.kind !== 'audio') return;
      const element = track.attach();
      element.dataset.call = 1;
      element.style.display = 'none';
      document.body.appendChild(element);
      hisVoice = createAudioAnalyser(track, {fftSize: 256, smoothingTimeConstant: 0.5});
    });
    line.on(RoomEvent.DataReceived, (data, _sender, _kind, topic) => {
      if (topic !== 'timing') return;
      try {
        serverTiming = JSON.parse(new TextDecoder().decode(data));
        showTiming();
      } catch {
        // only a detail under the caption; the call goes on
      }
    });
    myVoice = createAudioAnalyser(mic, {cloneTrack: true, fftSize: 256, smoothingTimeConstant: 0.2});
    line.on(RoomEvent.ActiveSpeakersChanged, speakers => {
      if (!isOver() && speakers.some(speaker => speaker !== line.localParticipant)) answered();
    });
    line.on(RoomEvent.Disconnected, () => {
      if (!isOver()) endCall("That's it. If you're building something, mail me.");
    });

    await line.connect(url, token);
    await line.startAudio().catch(() => {});
    if (isOver()) return mic.stop();
    await line.localParticipant.publishTrack(mic, {source: Track.Source.Microphone});
    setTimeout(() => {
      if (!isOver() && !connectedAt) endCall('Nobody picked up. Mail me instead.');
    }, PICK_UP_MS);
  }

  endButton.onclick = () => (endButton.textContent === 'Close' ? closeScreen() : endCall());
  muteButton.onclick = async () => {
    if (!room) return;
    const mute = muteButton.getAttribute('aria-pressed') !== 'true';
    await room.localParticipant.setMicrophoneEnabled(!mute);
    muteButton.setAttribute('aria-pressed', mute);
    muteButton.textContent = mute ? 'Unmute' : 'Mute';
  };
  addEventListener('keydown', e => {
    if (call.on && e.key === 'Escape') endButton.click();
  });
  addEventListener('pagehide', () => call.on && endCall());

  /** Every frame. Returns how loud he is, 0 to 1. */
  call.step = dt => {
    if (!call.on) return 0;
    const level = hisVoice ? Math.min(1, hisVoice.calculateVolume() * 2.6) : 0;
    if (myVoice && connectedAt) measureWait(level);
    if (level > 0.06) answered();
    call.level += (level - call.level) * Math.min(1, dt * (level > call.level ? 22 : 9));
    dot.style.transform = `scale(${1 + call.level * 0.7})`;
    return call.level;
  };
  // call.src can be any analyser, for trying a recording without a call
  call.mouth = makeMouth(() => call.src || hisVoice?.analyser);
  call.stop = () => (endButton.textContent === 'Hang up' ? endCall() : closeScreen());
  return start;
}

/** The end of a long answer, cut at a sentence. */
function lastSentences(text) {
  text = text.trim();
  if (text.length < MAX_LINE) return text;
  const sentences = text.split(/(?<=[.?!])\s+/);
  let kept = sentences.pop();
  while (sentences.length && (sentences.at(-1) + ' ' + kept).length < MAX_LINE)
    kept = sentences.pop() + ' ' + kept;
  return kept;
}
