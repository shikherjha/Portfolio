# shikher.me

The roof, the room and the Metro: a three.js page built with Vite and served by Cloudflare Workers as
static files, with one small Worker for link previews. The call back end lives elsewhere; this folder is only the front end.

## Develop

```sh
npm install
npm run sync      # copy models, sounds, articles and MVER from ../prototypes/f-world
npm run dev       # http://localhost:4174, calls go to http://localhost:4180/call
```

`__tour.go(3)`, `__go('room')`, `__cam` and friends are on `window` in `npm run dev` only.

## Sync from the prototype

`prototypes/f-world` is where the world is made. After every Blender export (and MVER bump there):

```sh
npm run sync                  # or: npm run sync -- path/to/f-world
```

It rebuilds `public/m`, `public/snd`, `public/work`, `public/draco` and the résumé from nothing, and copies
the prototype's `MVER` into `src/version.js`.

- Every file in `m/` goes, except Blender's working copies (`*.src.*`, `*.pre-*`, `*.code-*`), so a new
  model such as `m/me.glb` arrives without touching the script. The files the page cannot do without are
  listed in the script; if one is missing nothing is copied.
- `favicon.ico`, `favicon.svg`, `icons/` and `og/` are copied when the prototype has them.
- Models, sounds and article pictures are asked for as `?v=MVER` and cached for a year. If a file changed
  but MVER did not, the sync says so: bump MVER in the prototype and sync again.
- Changes to the prototype's code are ported by hand into `src/`; `src/content.js` is the prototype's
  `content.js` with `asset()` around the picture addresses.

## Build and check

```sh
npm run build     # into dist/
npm run preview   # dist/ on http://localhost:4175 with the real headers (wrangler dev)
npm run check     # build, then a dry run of the deploy
```

## Deploy

```sh
npx wrangler login                                        # once
VITE_CALL_URL=https://call.example.com/call npm run deploy
```

`wrangler.jsonc` names the Worker `shikher-me` and serves `dist/`. `worker.js` runs only for `/`: for `/?for=<slug>` it swaps the
og and twitter tags for that company's picture and title, using `og/for/index.json` and `og/for/<slug>.jpg`
made by `blender/tools/og_for.cjs` (run it in the prototype, then `npm run sync`); every other request is a plain file. Add the domain under the Worker's
Settings, Domains & Routes in the Cloudflare dashboard.

## Environment

| Variable        | Read at    | What it does                                                                     |
| --------------- | ---------- | -------------------------------------------------------------------------------- |
| `VITE_CALL_URL` | build time | Where the page asks for a call. Its origin is added to the security policy.      |

Without `VITE_CALL_URL` a production build says the line is closed. Development uses
`http://localhost:4180/call`. Put it in `.env.production` (see `.env.example`) or in the shell.

## Headers

`public/_headers` sets the security policy (scripts only from the site and the articles' own inline
scripts by hash, fonts from Google, LiveKit on `*.livekit.cloud`, Spotify and Drive in frames) and the
caching: pages are revalidated every visit, `assets/`, `m/`, `snd/` and `work/media/` are immutable for a
year. A LiveKit server elsewhere than `livekit.cloud` needs its `wss://` origin added to `connect-src`.

## Where things are

`src/main.js` connects the parts. `scene/` is what you see, `move/` is how you get around (the ride is
`move/ride.js`, its stops `move/ride-stops.js`), `ui/` is the HTML on top, `call/` is the phone.
`state.js` is the one shared store, `config.js` the address bar and the build settings, `version.js` the
model version, `sound.js` the guitar and the clicks, `visitor.js` the `?for=` banner, `lite.js` the plain
page.

**Address bar.** `?for=demo` greets a visitor, `?skip=1` skips the intro, `?stage=day|night`, `?go=metro`,
`?stop=4`, `?lo` / `?hi` force the light or full models, `?free` starts on foot, `?line=` points the call
at another server.
