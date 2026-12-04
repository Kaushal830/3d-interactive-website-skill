# HALO One: demo site built with the skill

A fictional product page made with `3d-interactive-website-skill`. It is the reference output: `FullPage` template, `pedestal` preset, a custom hero model, chapter poses placed with `?author`, copy in `src/content/en.json`.

Live: https://kaushal830.github.io/3d-interactive-website-skill/

## Run it

```bash
npm install
npm run dev          # http://localhost:5173
npm run build        # base '/' ; for GitHub Pages: VITE_BASE=/3d-interactive-website-skill/ npm run build
```

## The hero model

`tools/halo-model.html` builds the headphones from three.js primitives (extruded band, lathe-free cups, torus cushions and rings) and exports a GLB with `GLTFExporter`. To regenerate: copy it into a Vite project that has `three`, open it, and call `exportGLB()` in the console (returns base64). Then optimise:

```bash
npm i -D @gltf-transform/cli sharp
bash ../../scripts/optimize-model.sh raw.glb public/assets/halo.glb 1024   # 3.7 MB to 0.5 MB
```

It is a procedural model, not a scan or a sculpt. A modelled GLB from a 3D artist or generator will look better; `InteractiveMesh` takes any GLB (`modelPath`, `keepMaterials`).

## What differs from the stock template

- Preset hard-coded to `pedestal`, `keepMaterials` on, `InstancedShapes` and the contact form removed, replaced by a "build your own" section.
- No testimonial: the template's placeholder quote is attributed to an invented person, so it was dropped rather than faked.
- Asset URLs go through `import.meta.env.BASE_URL` so the site works under a subpath such as GitHub Pages.
