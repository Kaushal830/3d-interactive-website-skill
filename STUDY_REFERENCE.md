# Studying a reference site (when the user gives a URL or "make it like X")

Goal: learn the TECHNIQUES and structure that make it work, then build your own original design with them. Never copy a site's layout, copy, branding, assets or code. If the user wants an exact clone, decline that part and offer the technique-level equivalent.

## Procedure

1. **Open it.** Use the browser tools (built-in browser or Claude in Chrome; load the matching skill first). Let the loader finish. Screenshot the hero.
2. **Walk the scroll.** Scroll in steps and screenshot each beat. Note, per beat: what the 3D object does, what the camera does, what the copy does, what changes in color/material.
3. **Read the tech.** In the page, check what it is built with, without copying anything:
   - `javascript_tool`: `[...document.querySelectorAll('script[src]')].map(s => s.src)` and look for three, gsap, lenis, spline, theatre, r3f chunks.
   - Network panel names: model files (.glb, .gltf, .splinecode), texture formats (.ktx2, .webp), fonts.
   - Is it a single fixed canvas with DOM scrolling over it? (Usually yes.)
4. **Write a technique sheet** (10 lines max):
   - Concept (what the scene is about)
   - Beats (4 to 6, one line each)
   - Camera behavior (orbit, push-in, cut)
   - Object behavior (rotate, explode, morph)
   - Materials and light mood
   - Typography pattern
   - Signature motion (one)
   - Intro/loader pattern
   - Performance tricks seen (low-poly, baked light, reduced dpr)
   - What to avoid (anything that made it feel slow, confusing, or inaccessible)
5. **Map to this skill.** For each technique, name the preset, recipe or `CHAPTERS` setting that gives the same effect (see SKILL.md tables). Where the skill has no equivalent, say so and either build a small new recipe or drop it.
6. **Build original.** New concept, new copy, new model, new palette. The technique sheet is the only thing carried across.

## Notes

- If the site blocks automated browsing or WebFetch declines it, say so and ask for screenshots or a screen recording instead; do not work around the block.
- Do not download or reuse the site's models, textures, fonts or images.
- If the reference is a Spline/Theatre/Unicorn export, you cannot extract its scene; describe its look and rebuild with R3F.
- Record the technique sheet in your plan so the user can correct the interpretation before you build.
