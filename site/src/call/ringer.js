// The ring while we wait: two short bursts of two tones, then a pause, as on an Indian landline.
export function makeRinger(audio) {
  let timer = 0;
  const burst = (frequency, start) => {
    const tone = audio.createOscillator();
    const volume = audio.createGain();
    tone.frequency.value = frequency;
    volume.gain.setValueAtTime(0, start);
    volume.gain.linearRampToValueAtTime(0.035, start + 0.02);
    volume.gain.setValueAtTime(0.035, start + 0.28);
    volume.gain.linearRampToValueAtTime(0, start + 0.32);
    tone.connect(volume).connect(audio.destination);
    tone.start(start);
    tone.stop(start + 0.34);
  };
  const ringOnce = () => {
    for (const delay of [0, 0.42]) for (const hz of [430, 480]) burst(hz, audio.currentTime + delay);
  };
  return on => {
    clearInterval(timer);
    if (!on) return;
    ringOnce();
    timer = setInterval(ringOnce, 2200);
  };
}
