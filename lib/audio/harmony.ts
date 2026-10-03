export type Harmony = {
  /** label shown in the player pill */
  chord: string;
  /** MIDI note of the drone root */
  root: number;
  /** semitone offset of the chord third (3 minor, 4 major) */
  third: 3 | 4;
  /** pentatonic offsets the lattice plays from */
  scale: readonly number[];
};

const minorPent = [0, 3, 5, 7, 10] as const;
const majorPent = [0, 2, 4, 7, 9] as const;

/**
 * The page is a short chord progression — Dm → B♭ → Gm → F → Am → D — and the
 * section you are reading decides which chord the lattice is "in". Everything is
 * diatonic to the next chord, so scrolling never produces a wrong note.
 */
export const HARMONY: Record<string, Harmony> = {
  top: { chord: "Dm", root: 38, third: 3, scale: minorPent },
  now: { chord: "B♭", root: 34, third: 4, scale: majorPent },
  pattern: { chord: "Gm", root: 43, third: 3, scale: minorPent },
  work: { chord: "F", root: 41, third: 4, scale: majorPent },
  log: { chord: "Am", root: 33, third: 3, scale: minorPent },
  proof: { chord: "Dm", root: 38, third: 3, scale: minorPent },
  stack: { chord: "Gm", root: 43, third: 3, scale: minorPent },
  build: { chord: "B♭", root: 34, third: 4, scale: majorPent },
  contact: { chord: "D", root: 38, third: 4, scale: majorPent },
};

export const SECTION_IDS = Object.keys(HARMONY);

export function midiToHz(m: number) {
  return 440 * Math.pow(2, (m - 69) / 12);
}
