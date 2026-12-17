// The one line at the bottom that says what to do next.
import {$} from '../dom.js';

export const hideHint = () => ($('#hint').style.opacity = 0);

export function showHint(text, visible = true) {
  $('#hint').textContent = text;
  $('#hint').style.opacity = visible ? 1 : 0;
}
