# Landing site — 3d-interactive-website-skill

The public landing page for the skill: centred install block, three live demos,
honest numbers, premium waitlist, FAQ. Editorial and restrained by design —
serif display type, hairline rules, numbered sections.

## Stack (deliberately boring)

Zero dependencies. Plain HTML (all copy is real DOM, so crawlers and link
previews work without JS), one CSS file, and two small scripts:

- `src/scene.js` — many small floating chrome shards distributed down the
  whole page (Canvas 2D, no model file, no texture, no CDN). They stay in the
  side gutters so they never sit over text, drift gently, and parallax
  slightly with scroll and pointer. Static under `prefers-reduced-motion`;
  the page is complete without canvas.
- `src/main.js` — install tabs (Claude Code / Codex / Cursor) and the copy
  button (Clipboard API with a textarea fallback). Nothing else.
- `build.mjs` — production build: content-hashed CSS/JS, asset URLs rewritten
  for the GitHub Pages project base path, `public/` copied to `dist/`.
- `serve.mjs` — local preview that serves `dist/` under the same base path
  Pages will use, so asset URLs are tested as shipped.

## Build & preview

```bash
node build.mjs     # -> dist/  (BASE_PATH=/ node build.mjs for a custom domain)
node serve.mjs     # http://localhost:4173/3d-interactive-website-skill/
```

## Publishing layout (GitHub Pages, `docs/`)

```text
docs/
├── index.html          <- this landing (dist/ contents)
├── assets/  favicon.svg  poster.svg  robots.txt  sitemap.xml
├── halo/               <- HALO demo build (base /3d-interactive-website-skill/halo/)
├── ambre/              <- AMBRE demo build
└── pulse/              <- PULSE demo build
```

Demo rows link to `…/halo/`, `…/ambre/`, `…/pulse/`; canonical/OG point at
the site root. The OG/Twitter card image points at the existing `poster.webp` at the
Pages root (no separate binary social card is committed).

## Honesty rules for this page

No “zero bugs”, no real-phone or CI claims, no award guarantees. Bundle
numbers (~1.56 MB JS / ~454 KB gzip for the full template), headless-only
verification, sample-model caveat and the not-yet-tested Cursor/Codex lines
are stated on the page itself. Keep it that way when editing copy.
