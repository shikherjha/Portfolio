// What he says about a thing, as a chat bubble. Secrets come as a voice note.
import {$} from '../dom.js';

const SHOWN_MS = 4800;
let hideTimer;

const bars = Array.from({length: 26}, (_, i) => `<i style="animation-delay:${(i % 7) * 0.11}s"></i>`).join(
  '',
);
const VOICE_NOTE = `<div class="vn"><span class="pl"><svg width="12" height="12" viewBox="0 0 14 14" aria-hidden="true"><path d="M3 1l10 6-10 6z" fill="#fff"/></svg></span><span class="wv">${bars}</span></div>`;

export function toast(text, extra, asVoiceNote) {
  const bubble = $('#toast');
  const now = new Date();
  const time = `${now.getHours()}:${String(now.getMinutes()).padStart(2, '0')}`;
  bubble.innerHTML =
    `<div class="who">Shikher${extra ? ' · ' + extra : ''}</div>` +
    `<div class="msg">${asVoiceNote ? VOICE_NOTE : ''}${text}<small>${time} <b>✓✓</b></small></div>`;
  bubble.classList.add('on');
  clearTimeout(hideTimer);
  hideTimer = setTimeout(() => bubble.classList.remove('on'), SHOWN_MS);
}
