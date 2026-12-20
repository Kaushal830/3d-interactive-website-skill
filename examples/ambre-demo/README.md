# AMBRE: demo site built with the skill

A fictional luxury perfume page made with `3d-interactive-website-skill`.
It is the second reference output, deliberately a different art direction
from HALO: warm ivory/amber editorial, serif display type, soft golden
light, and a hero with **no model file at all** — the bottle is code.

## Run it

```bash
npm install
npm run dev          # http://localhost:5173
npm run build        # base '/' ; for GitHub Pages: VITE_BASE=/3d-interactive-website-skill/ npm run build
```

## The hero model

`src/AmbreBottle.jsx` builds the perfume bottle from three.js primitives
at runtime: a rounded-box glass shell, an opaque amber liquid volume
inside it, a lathe-profile shoulder and neck, a brushed-gold cap and
collar, a dip tube, and a label drawn on a canvas (system serif, no
webfont). It reads the scroll story the same way `InteractiveMesh` does,
so `ScrollStory` CHAPTERS poses drive it; the liquid glows warmer per
chapter and the cap lifts in the third chapter.

Provenance: entirely code-generated for this demo — no external model,
texture or font. Licence: MIT, same as this repo.

Two deliberate choices worth copying:

- **Fake glass, not transmission.** A `transmission: 1` pass re-renders
  the scene and stalls software-GL (headless verify never finished a
  frame). A clearcoat transparent shell over the opaque liquid reads as
  polished glass in a bright scene and costs almost nothing.
- **No AuroraBackdrop on a light theme.** Its fullscreen quad lands in
  the ContactShadows depth pass and shows up as a grey slab on ivory
  (invisible on the dark presets), and its fbm shader is heavy in
  software GL. The ivory background, vignette and gold-dust particles
  carry the atmosphere instead.

## What differs from the stock template

- Custom preset hard-coded in `src/FullPage.jsx` (not one of the stock
  five): ivory palette, golden key light, no bloom, gold-dust particles
  at `size={8}` (the default 16-wide field puts points beside the camera,
  where point sizing explodes into fullscreen overdraw).
- Chapter poses in `ScrollStory.jsx` CHAPTERS: label to camera, shoulder
  turn, close push-in as the cap lifts, full turn home.
- Serif editorial type via a system serif stack in `src/index.css` — no
  font download, no font licence to clear.
- No testimonial and no contact form: the template's placeholder quote is
  attributed to an invented person, so it was dropped rather than faked,
  replaced by a "build your own" section like HALO.
- Asset URLs go through `import.meta.env.BASE_URL` so the site works
  under a subpath such as GitHub Pages. The no-WebGL poster is a real
  hero frame written by `scripts/verify.py`.
