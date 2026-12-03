#!/usr/bin/env bash
# Optimize a .glb for the web: dedupe, prune, resize textures to webp, meshopt-compress.
# Usage: scripts/optimize-model.sh input.glb [output.glb] [max-texture-size]
# Target: under 3 MB for a hero model. InteractiveMesh decodes meshopt natively.
# Requires: npm i -D @gltf-transform/cli sharp   (in the project)
set -euo pipefail
IN="${1:?usage: optimize-model.sh input.glb [output.glb] [max-texture-size]}"
OUT="${2:-${IN%.glb}.opt.glb}"
TEX="${3:-1024}"
npx gltf-transform optimize "$IN" "$OUT" \
  --compress meshopt --texture-compress webp --texture-size "$TEX"
ls -lh "$IN" "$OUT"
