// His mouth, read off his voice. Loudness is judged against his own last second or two, so every syllable
// opens and shuts it; low sounds round it (oo), sharp ones pull it wide (ee).
const SIZE = 1024;
const SILENT = {talk: false, open: 0, wide: 0, round: 0};
const unit = value => Math.max(0, Math.min(1, value));
const toward = (a, b, k) => a + (b - a) * Math.min(1, k);

/** @param getSource returns the audio node to listen to, or nothing yet */
export function makeMouth(getSource) {
  const wave = new Float32Array(SIZE);
  const spectrum = new Float32Array(SIZE / 2);
  let source = null;
  let analyser = null;
  let loudness; // now
  let usual; // his usual level, over seconds
  let peak; // the loudest lately
  let justBefore; // a little behind loudness, to catch the start of a syllable
  let usualSharp; // his voice's own balance, so only departures from it count
  let usualLow;

  const listenTo = next => {
    source = next;
    analyser = source.context.createAnalyser();
    analyser.fftSize = SIZE;
    analyser.smoothingTimeConstant = 0;
    source.connect(analyser);
    peak = 0.05;
    loudness = usual = justBefore = usualSharp = usualLow = 0;
  };

  /** Average power between two frequencies. */
  const power = (from, to) => {
    const hzPerBin = analyser.context.sampleRate / SIZE;
    let sum = 0;
    let count = 0;
    for (let i = Math.ceil(from / hzPerBin); i * hzPerBin < to; i++) {
      sum += 10 ** (spectrum[i] / 10);
      count++;
    }
    return sum / count + 1e-12;
  };

  return dt => {
    const current = getSource();
    if (!current) return SILENT;
    if (current !== source) listenTo(current);

    analyser.getFloatTimeDomainData(wave);
    let energy = 0;
    for (const sample of wave) energy += sample * sample;
    const before = loudness;
    loudness = toward(loudness, Math.sqrt(energy / SIZE), dt * 60);
    peak = Math.max(loudness, toward(peak, Math.max(0.02, usual * 1.6), dt * 0.5));
    if (loudness > 0.006) usual = toward(usual, loudness, dt * 1.2);
    justBefore = toward(justBefore, before, dt * 7);
    if (loudness < Math.max(0.006, peak * 0.06)) return SILENT;

    analyser.getFloatFrequencyData(spectrum);
    const sharp = Math.log10(power(1900, 3200) / power(600, 1300));
    const low = Math.log10(power(200, 520) / power(700, 1500));
    usualSharp = toward(usualSharp, sharp, dt * 0.4);
    usualLow = toward(usualLow, low, dt * 0.4);
    const wide = unit(sharp - usualSharp);
    const open = unit((loudness / peak - 0.16) / 0.62) ** 0.8;
    const attack = ((loudness - justBefore) / peak) * 1.5;
    return {
      talk: true,
      open: unit(open + attack),
      wide,
      round: wide < 0.3 ? unit(low - usualLow - 0.1) : 0,
    };
  };
}
