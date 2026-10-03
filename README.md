# Portfolio

Source for my personal site. Next.js 16 (App Router, React Server Components) · TypeScript · Tailwind v4 · no UI kit, no animation library.

The idea: most of what I build is a **reconciliation loop**: observe, diff, act, repeat. The hero is that loop made playable. Every dot is a resource; the cursor knocks them out of spec; a control loop sweeps across in discrete steps and snaps them back, and with sound on each repair is a note.

## How it's built

| Concern | Choice |
| --- | --- |
| Rendering | Everything content-bearing is a Server Component and is prerendered; the home page is ISR (hourly). JS adds the lattice and the sound, nothing else. |
| Live data | `lib/stats.ts` fetches Codeforces + LeetCode **on the server**, cached for a day, with a dated snapshot fallback per source. The rating chart is plain SVG drawn in `components/RatingChart.tsx`, with no chart library and no client fetch. |
| Single source of truth | `lib/content.ts`, `lib/case-studies.ts`, `lib/resume.ts`. The page, case studies, résumé, JSON-LD, sitemap and share cards all read from these. |
| Hero | `lib/lattice/sim.ts` is a pure simulation (no DOM, no audio). `components/Lattice.tsx` is the only client canvas: it sleeps off-screen and when the tab is hidden, caps DPR at 2, and degrades to a static frame under `prefers-reduced-motion`. The server paints a CSS dot grid first so there's no empty frame. |
| Sound | `lib/audio/engine.ts` is vanilla Web Audio (≈2.6 KB gzip), behind a dynamic import that only fires when the visitor presses play. Notes come from the lattice's repair events, quantised to a shared clock (`lib/transport.ts`) so visuals and audio stay locked. The section you're reading selects the chord (`lib/audio/harmony.ts`). Tab hidden → context suspended. |
| Motion | Scroll reveals are pure CSS (`animation-timeline: view()`), visible without JS and disabled for reduced motion. Only `transform`/`opacity` animate. |
| Theming | Two semantic colours carry the concept, `--ok` (reconciled) and `--drift`, plus ink on paper. Dark/light via `data-theme`, remembered, no flash. |
| Share cards | `app/opengraph-image.tsx` and `app/work/[slug]/opengraph-image.tsx` (`next/og`). |
| Résumé | `/resume` is a print-styled page from the same data. `npm run resume:pdf` renders it to `public/Shikher-Jha-Resume.pdf` with a local Chromium-family browser. |

## Develop

```bash
npm install
npm run dev          # http://localhost:3000
npm run typecheck
npm run build && npm start
```

Regenerate the PDF after editing `lib/resume.ts` (with the production server running):

```bash
npm run resume:pdf
```

## Deploy

Vercel picks this up as-is (`vercel.json` pins the framework to Next.js). Optionally set `NEXT_PUBLIC_SITE_URL` when attaching a custom domain (see `.env.example`).

The previous version (Vite SPA + Python/Postgres stats service on Railway) is replaced: the stats service is no longer needed.
