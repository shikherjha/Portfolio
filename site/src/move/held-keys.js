// W A S D (or arrows) walk, E goes up, Q goes down. The clay keys on screen hold the same letters.
export const heldKeys = new Set();
/** Set by the phone thumb stick when it is pushed all the way. */
export const stick = {run: false};

const ALIASES = {
  arrowup: 'w',
  arrowdown: 's',
  arrowleft: 'a',
  arrowright: 'd',
  ' ': 'e',
  pageup: 'e',
  pagedown: 'q',
};

/** The walking letter a key stands for, or null. */
export function walkingKey(event) {
  const pressed = event.key.toLowerCase();
  const letter = ALIASES[pressed] || pressed;
  return letter.length === 1 && 'wasdqe'.includes(letter) ? letter : null;
}
