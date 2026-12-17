import {createHash} from 'node:crypto';
import {existsSync, readFileSync, readdirSync, writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {defineConfig, loadEnv} from 'vite';

const root = import.meta.dirname;

function filesIn(folder) {
  if (!existsSync(folder)) return [];
  return readdirSync(folder, {recursive: true, withFileTypes: true})
    .filter(entry => entry.isFile())
    .map(entry => join(entry.parentPath, entry.name));
}

/** MVER, read fresh each time: `npm run sync` may change it while the dev server runs. */
const readVersion = () => /MVER = '([^']+)'/.exec(readFileSync(join(root, 'src/version.js'), 'utf8'))[1];

/**
 * Files in public/ are asked for as /m/roofs.glb?v=<MVER>. JavaScript adds it through src/assets.js;
 * this adds it to the addresses written in HTML and CSS, and in the articles, which are copied as they are.
 */
function assetVersions() {
  const stamp = text => text.replace(/(["'(])\/((?:m|snd|lite)\/[\w./-]+\.\w+)/g, `$1/$2?v=${readVersion()}`);
  return {
    name: 'asset-versions',
    config: () => ({
      css: {
        postcss: {
          plugins: [
            {
              postcssPlugin: 'asset-versions',
              Once: css => css.walkDecls(/background|mask/, d => void (d.value = stamp(d.value))),
            },
          ],
        },
      },
    }),
    transformIndexHtml: {order: 'pre', handler: stamp},
    closeBundle() {
      const version = readVersion();
      for (const page of filesIn(join(root, 'dist/work')).filter(file => file.endsWith('.html'))) {
        const html = readFileSync(page, 'utf8').replace(
          /(["'(])((?:media|\.\.\/m)\/[\w./-]+\.\w+)/g,
          `$1$2?v=${version}`,
        );
        writeFileSync(page, html);
      }
    },
  };
}

/**
 * Fills the two gaps in public/_headers: where calls are asked for, and the hashes of the articles' inline
 * scripts, so the policy needs no 'unsafe-inline' for scripts.
 */
function contentPolicy(callUrl) {
  return {
    name: 'content-policy',
    apply: 'build',
    closeBundle() {
      const file = join(root, 'dist/_headers');
      if (!existsSync(file)) return;
      const hashes = new Set();
      for (const page of filesIn(join(root, 'dist')).filter(name => name.endsWith('.html')))
        for (const [, script] of readFileSync(page, 'utf8').matchAll(/<script>([\s\S]*?)<\/script>/g))
          hashes.add(`'sha256-${createHash('sha256').update(script).digest('base64')}'`);
      if (!callUrl) this.error('VITE_CALL_URL is not set: the live site would say the line is closed. Put it in .env.production.');
      const headers = readFileSync(file, 'utf8')
        .replaceAll('__INLINE_SCRIPTS__', [...hashes].join(' '))
        .replaceAll('__CALL_ORIGIN__ ', callUrl ? new URL(callUrl).origin + ' ' : '');
      writeFileSync(file, headers);
      const longest = Math.max(...headers.split('\n').map(line => line.length));
      if (longest > 2000) this.error(`_headers has a line of ${longest} characters; Cloudflare allows 2000`);
    },
  };
}

export default defineConfig(({mode}) => ({
  appType: 'mpa', // an unknown address is a 404, not the roof
  plugins: [assetVersions(), contentPolicy(loadEnv(mode, root).VITE_CALL_URL)],
  server: {port: 4174, strictPort: true},
  build: {
    target: 'es2022',
    assetsInlineLimit: 0,
    chunkSizeWarningLimit: 800, // three on its own
    rolldownOptions: {
      input: {main: join(root, 'index.html'), lite: join(root, 'lite.html')},
      // three changes far less often than the site, so it is cached on its own
      output: {codeSplitting: {groups: [{name: 'three', test: /node_modules\/three/}]}},
    },
  },
}));
