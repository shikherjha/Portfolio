// Copies what the site uses out of the prototype into public/, and the prototype's MVER into src/version.js.
// Run it again after every export. The folders it owns are rebuilt from nothing each time, so old files
// don't pile up. Usage: npm run sync [-- path/to/f-world]
import {cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync} from 'node:fs';
import {dirname, join, relative} from 'node:path';
import {fileURLToPath} from 'node:url';

const site = join(dirname(fileURLToPath(import.meta.url)), '..');
const source = join(site, process.argv[2] || '../prototypes/f-world');
const target = join(site, 'public');
const decoder = join(site, 'node_modules/three/examples/jsm/libs/draco/gltf');
const versionFile = join(site, 'src/version.js');
const MAX_BYTES = 25 * 1024 * 1024; // Cloudflare's limit for one file

// The page breaks without these, so a half-finished export stops the sync instead of shipping.
const range = (letters, name) => [...letters].map(name);
const required = [
  ...['roofs', 'room', 'metro'].flatMap(name => ['.glb', '.lo.glb', '.json'].map(ending => `m/${name}${ending}`)),
  'm/talk.glb',
  'm/me.glb',
  'm/letters.glb',
  'm/letters.json',
  'm/reel.mp4',
  'm/resume.webp',
  ...['big4', 'face', 'footl', 'footr', 'planks', 'ride', 'walk'].map(name => `m/board/${name}.webp`),
  ...range('0123456789', digit => `m/board/n${digit}.webp`),
  ...range('wasdqem', key => [`m/keys/${key}_0.webp`, `m/keys/${key}_1.webp`]).flat(),
  ...['loops.json', 'roofs.mp3', 'room.mp3', 'metro.mp3'].map(name => `snd/${name}`),
  'Shikher-Jha-Resume.pdf',
  // the flat page (/lite): the belan sheet, its first frame and the paper me
  ...['flat.webp', 'flat0.webp', 'flat55.webp'].map(name => `lite/${name}`),
];
// Blender keeps its working copies next to the exports: sources (*.src.glb), backups (*.pre-*) and old
// experiments (*.code-*). Those never go to the site; everything else in m/ does, so a new model just arrives.
const NOT_SHIPPED = /\.(src|pre-[\w-]+|code-[\w-]+|v\d+)\./;
// Icons and share pictures, copied when the prototype has them
const EXTRAS = ['favicon.ico', 'favicon.svg', 'icons', 'og'];
// public/ folders and files this script owns; _headers lives there too and is left alone
const OWNED = ['m', 'snd', 'work', 'lite', 'draco', ...EXTRAS, 'Shikher-Jha-Resume.pdf'];

/** Every file under a folder of the prototype, as paths relative to it ('m/board/face.webp'). */
function listFiles(folder) {
  const full = join(source, folder);
  if (!existsSync(full)) return [];
  if (statSync(full).isFile()) return [folder];
  return readdirSync(full, {recursive: true, withFileTypes: true})
    .filter(entry => entry.isFile() && !entry.name.startsWith('.'))
    .map(entry => relative(source, join(entry.parentPath, entry.name)));
}

/** The articles, and only the media they show. */
function articleFiles() {
  const pages = readdirSync(join(source, 'work')).filter(name => /^[a-z0-9-]+\.html$/.test(name));
  const media = pages.flatMap(
    page => readFileSync(join(source, 'work', page), 'utf8').match(/media\/[\w.-]+\.\w+/g) || [],
  );
  return [...new Set([...pages, ...media])].map(name => `work/${name}`);
}

/** Versioned files (see public/_headers) whose bytes differ from the copy already in public/. */
function changedVersioned(files) {
  return files.filter(file => {
    if (!/^(m|snd|lite|work\/media)\//.test(file)) return false;
    const old = join(target, file);
    return !existsSync(old) || !readFileSync(old).equals(readFileSync(join(source, file)));
  });
}

/** Copies the prototype's MVER into src/version.js, so the site asks for the same model versions. */
function syncVersion(changed) {
  const found = /const MVER = '([^']+)'/.exec(readFileSync(join(source, 'index.html'), 'utf8'));
  if (!found) return console.warn('No MVER in the prototype, src/version.js left as it is.');
  const text = readFileSync(versionFile, 'utf8');
  const current = /MVER = '([^']+)'/.exec(text)[1];
  if (current === found[1]) {
    console.log(`MVER ${current}, unchanged`);
    // browsers keep these for a year, so a returning visitor would never see the new ones
    if (changed.length)
      console.warn(`  but these changed, so bump MVER in the prototype and sync again:\n    ${changed.join('\n    ')}`);
    return;
  }
  writeFileSync(versionFile, text.replace(`MVER = '${current}'`, `MVER = '${found[1]}'`));
  console.log(`MVER ${current} -> ${found[1]}`);
}

if (!existsSync(source)) {
  console.error(`Nothing to copy from: ${source}`);
  process.exit(1);
}
const models = listFiles('m').filter(file => !NOT_SHIPPED.test(file));
const extras = EXTRAS.flatMap(listFiles);
// lite/ also holds the page's own CSS and JS, which the site has in src/; only its pictures are copied
const lite = listFiles('lite').filter(file => /\.(webp|png|jpe?g|avif)$/.test(file));
const files = [...new Set([...required, ...models, ...listFiles('snd'), ...articleFiles(), ...lite, ...extras])];
const missing = files.filter(file => !existsSync(join(source, file)));
if (missing.length) {
  console.error('Missing, so nothing was copied:\n  ' + missing.join('\n  ')); // keep the last good set
  process.exit(1);
}

const changed = changedVersioned(files);
for (const name of OWNED) rmSync(join(target, name), {recursive: true, force: true});

let total = 0;
function copy(from, name) {
  const to = join(target, name);
  mkdirSync(dirname(to), {recursive: true});
  cpSync(from, to);
  const {size} = statSync(to);
  total += size;
  if (size > MAX_BYTES) {
    console.error(`${name} is over 25 MiB; Cloudflare will refuse it.`);
    process.exitCode = 1;
  }
}
for (const file of files) copy(join(source, file), file);
// three's own Draco decoder; loader.js asks for these (the .js one only without WebAssembly)
for (const file of ['draco_wasm_wrapper.js', 'draco_decoder.wasm', 'draco_decoder.js'])
  copy(join(decoder, file), `draco/${file}`);

syncVersion(changed);
console.log(`${files.length + 3} files, ${(total / 1024 / 1024).toFixed(1)} MB in public/`);
const notRequired = models.filter(file => !required.includes(file));
if (notRequired.length) console.log('  also in m/: ' + notRequired.join(', '));
for (const name of EXTRAS) if (!extras.some(file => file === name || file.startsWith(name + '/')))
  console.log(`  not there yet: ${name}`);
