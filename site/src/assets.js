// Files in public/ keep their names, so each one is asked for with the model version.
// That lets the browser keep it forever and still fetch a new export once MVER changes.
import {MVER} from './version.js';

export const asset = path => `/${path}?v=${MVER}`;
