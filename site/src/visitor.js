// Personal links: /?for=<slug> greets one person by name.
import {params} from './config.js';
import {VISITORS} from './content.js';

const slug = (params.get('for') || '').trim();

export const visitor = slug
  ? VISITORS[slug.toLowerCase()] || {name: slug, line: `You even got a banner. Make yourself at home.`}
  : null;

/** The name comes straight from the address bar, so it must never be read as HTML. */
export const escapeHtml = text => text.replace(/[&<>"']/g, char => `&#${char.charCodeAt(0)};`);
