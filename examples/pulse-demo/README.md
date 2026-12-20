# PULSE One: demo site built with the skill

A fictional smartwatch page made with `3d-interactive-website-skill`. Cool
graphite + electric cyan/teal art direction: `FullPage` template, the `chrome`
preset recoloured in `src/FullPage.jsx`, chapter poses in `ScrollStory`
CHAPTERS, copy in `src/content/en.json`.

## Run it

```bash
npm install
npm run dev          # http://localhost:5173
npm run build        # base '/' ; for a subpath: VITE_BASE=/pulse/ npm run build
```

## The hero model

There is no model file. `src/PulseWatch.jsx` builds the watch entirely from
code geometry at runtime: a rounded-rectangle case extruded with a bevel, a
canvas-drawn emissive watch face (time, activity ring, heart rate, ECG trace)
under a glass layer, crown and side button, a strap extruded along a curve,
and a glowing sensor back for the final chapter. It is driven by
ScrollStory's `story.object` pose, like `InteractiveMesh`, minus the
continuous spin so the face stays readable.

Provenance: code-generated, no external models, textures or fonts. MIT, same
as this repo. The no-WebGL poster (`public/poster.svg`) and favicon are also
hand-drawn SVG in this folder.

## What differs from the stock template

- Preset hard-coded (chrome recoloured to graphite/cyan), `PulseWatch`
  instead of a GLB, `InstancedShapes`, `ParticleField` and the contact form
  removed, replaced by a "build your own" section.
- No testimonial: the template's placeholder quote is attributed to an
  invented person, so it was dropped rather than faked.
- Asset URLs go through `import.meta.env.BASE_URL` so the site works under a
  subpath such as GitHub Pages.
