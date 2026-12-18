// The prototype's MVER. Every model, sound and picture under m/, snd/, lite/ and work/media/ is asked for with
// ?v=MVER, so browsers may keep them for a year and still fetch a new export the moment this changes.
// `npm run sync` copies the value from prototypes/f-world/index.html; vite.config.js reads it too.
export const MVER = 'frames1';
