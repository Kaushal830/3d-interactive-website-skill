# Getting a hero model

The bundled `assets/hero-sculpture.glb` is a sample model — replace with yours. Every site that keeps it looks the same, so replace it unless the user wants the chrome knot. A custom model is the biggest quality lever in this skill.

## Pick a source, in this order

1. **The user's own file** (.glb, or .gltf/.fbx/.obj to convert). Always preferred. Ask once if the brief implies a product, character or logo.
2. **A connected 3D generator.** If a tool such as Higgsfield `generate_3d` is available (load it with ToolSearch), generate from a text or image prompt, download the .glb, then optimize. Expect organic or stylized objects to work, precise product geometry (text, logos, thin parts) to need cleanup. Tell the user it is AI-generated.
3. **Procedural fallback.** `InteractiveMesh` already renders a torus-knot in the same material if no file loads. Use it only as a stand-in, never as the final hero.

## Optimize every model before shipping

```bash
npm i -D @gltf-transform/cli sharp
bash scripts/optimize-model.sh raw.glb public/assets/hero.glb 1024
```

Meshopt compression, webp textures, deduped and pruned. The bundled knot goes from 744 KB to 109 KB. Target under 3 MB for a hero. `InteractiveMesh` decodes meshopt natively, so no decoder files are needed. Do not use Draco: its decoder normally loads from a CDN.

## Wire it in

```jsx
// Original textures and PBR (product, character, scanned objects):
<InteractiveMesh modelPath="/assets/hero.glb" keepMaterials />

// Liquid-chrome override (abstract sculptures, logos, shapes):
<InteractiveMesh modelPath="/assets/hero.glb" />
```

`InteractiveMesh` centers the model on the origin and scales its largest dimension to `fitSize` (default 3.3), so no per-model tuning is needed. It computes normals if the file has none. With `keepMaterials`, the per-chapter material changes in `CHAPTERS` are skipped (position, rotation and scale still animate), so give those chapters different rotations and positions to carry the story.

## Check after swapping

Run `scripts/verify.py` and open the screenshots. Look for: the model facing the camera in chapter 1, nothing clipped at the viewport edge, the object not covering the headline.
