// Everything that depends on the address bar, the device or the build.
export const params = new URLSearchParams(location.search);

/** A number from the address bar, for tuning a value without a rebuild (?sun=5). */
export const num = (key, fallback) => (params.has(key) ? +params.get(key) : fallback);

// __tour, __go and friends on window, for poking at the scene from the console. Never in a production build.
export const DEBUG = import.meta.env.DEV;
export const REDUCED_MOTION = matchMedia('(prefers-reduced-motion:reduce)').matches;

const connection = navigator.connection || {};
export const PHONE = matchMedia('(pointer: coarse)').matches && Math.min(screen.width, screen.height) < 820;

// Phones, data-saver and low-memory devices get the light models (?lo / ?hi to force).
export const LOW =
  params.has('lo') ||
  (!params.has('hi') &&
    (PHONE ||
      connection.saveData ||
      /2g/.test(connection.effectiveType || '') ||
      (navigator.deviceMemory || 8) <= 4));

/** True once this tab has opened the roof: the flat page and back, or a reload, shouldn't replay the opening. */
const SEEN_KEY = 'roof-opened';
const seenThisTab = () => {
  try {
    return sessionStorage.getItem(SEEN_KEY) === '1';
  } catch {
    return false; // storage blocked: the opening plays each time, as before
  }
};
export function markOpened() {
  try {
    sessionStorage.setItem(SEEN_KEY, '1');
  } catch {
    // nothing to remember it in
  }
}

// ?skip, or coming back in the same tab: no waiting for the clay face, no Enter, no growing block
export const SKIP_INTRO = params.has('skip') || seenThisTab();

// The roof is shown as a model on a plinth; ?world shows the raw block instead.
export const STAGE = params.has('world') ? null : params.get('stage') || 'auto';

export const MAIL = 'mailto:jhashikher@gmail.com';

// Where the page asks for a call. Without it in production the line is simply closed.
export const CALL_URL =
  params.get('line') ||
  import.meta.env.VITE_CALL_URL ||
  (import.meta.env.DEV ? 'http://localhost:4180/call' : '');
