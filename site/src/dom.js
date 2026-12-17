export const $ = selector => document.querySelector(selector);

/** True while the visitor is typing, when keys must not move the camera. */
export const isTyping = event => !!event.target.closest?.('input,textarea');
