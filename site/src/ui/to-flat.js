// Leaving for the flat page: the frame you are looking at goes with you, so on the flat page that exact view
// peels off like a sticker and the Roof Times is underneath (lite.html reads it before its first paint).
// The loader screen's link has no world on screen yet, so it goes as a plain link and the flat page uses its
// own roof picture.
import {state} from '../state.js';
import {canvas, render} from '../scene/renderer.js';

const LONGEST = 1100; // px; plenty for a full-screen picture that only stays a second

/** The current frame as a small JPEG data URL, or null if the canvas can't be read. */
export function snapshot() {
  try {
    render(); // the drawing buffer is only readable in the same task as the draw
    const scale = Math.min(1, LONGEST / Math.max(canvas.width, canvas.height));
    const out = document.createElement('canvas');
    out.width = Math.round(canvas.width * scale);
    out.height = Math.round(canvas.height * scale);
    out.getContext('2d').drawImage(canvas, 0, 0, out.width, out.height);
    return out.toDataURL('image/jpeg', 0.8);
  } catch {
    return null;
  }
}

export function setUpToFlat() {
  document.addEventListener('click', e => {
    const link = e.target.closest('a[href="/lite"]');
    if (!link || link.id === 'litelink' || !state.place || e.metaKey || e.ctrlKey || e.shiftKey) return;
    const src = snapshot();
    if (!src) return;
    try {
      sessionStorage.setItem('peel', JSON.stringify({src, at: Date.now()}));
    } catch {
      // storage full or off: the flat page peels its own roof picture instead
    }
  });
}
