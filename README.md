# 3d-interactive-website-skill

An agent skill that makes your coding agent build **cinema-grade 3D websites**: React Three Fiber, scroll-driven camera, studio lighting, particles, sound, page transitions, a working contact form, prerendered SEO, and a performance check. Not a prompt alone: it ships tested components, templates and scripts the agent copies and runs.

<p align="center">
  <a href="https://kaushal830.github.io/3d-interactive-website-skill/"><img src="media/halo-demo.gif" alt="HALO One demo site built with this skill: desktop and phone scroll-through" width="760"></a>
</p>

<p align="center">
  <b><a href="https://kaushal830.github.io/3d-interactive-website-skill/">Live demo</a></b> ·
  <a href="media/halo-demo.mp4">Full-quality video</a> ·
  <a href="examples/halo-demo">Demo source</a>
</p>

> **The demo above is the skill's output.** HALO is a fictional product. The headphone model was generated in code (see [`examples/halo-demo/tools`](examples/halo-demo/tools)) and optimised to 0.5 MB with the skill's own script. Verified with the skill's `verify.py` and `perf.py`: 50 draw calls, 298k triangles, 967 KB transferred, 0 console errors (headless software GL).

## Install

**Claude Code**

```bash
git clone https://github.com/Kaushal830/3d-interactive-website-skill ~/.claude/skills/3d-interactive-website
cd my-project && claude
# then: "Use the 3d-interactive-website skill. Build a site for <your brand>."
```

**Cursor**

```bash
git clone https://github.com/Kaushal830/3d-interactive-website-skill .skills/3d-interactive-website
echo "For any 3D website task, read .skills/3d-interactive-website/SKILL.md first and follow its workflow." >> AGENTS.md
# then ask the agent to build your site
```

**Codex**

```bash
git clone https://github.com/Kaushal830/3d-interactive-website-skill .skills/3d-interactive-website
echo "For any 3D website task, read .skills/3d-interactive-website/SKILL.md first and follow its workflow." >> AGENTS.md
codex "Build a 3D landing page for <your brand>"
```

Tested end to end with Claude Code's skill loader. The Cursor and Codex lines use the `AGENTS.md` convention and have not been run in those tools. Any agent that can read files works the same way (Windsurf, Gemini CLI, Copilot: point it at `SKILL.md`).

## What you get

| | |
|---|---|
| **Scene** | 5 style presets, offline studio lighting, scroll-driven camera and object story, GLSL particles, bloom |
| **Phones** | swipe-to-spin, tap pulse, optional device tilt, native snap scroller instead of pinned scroll |
| **Site features** | multi-page with curtain transitions, sound (off by default), i18n, contact form (endpoint, mailto or honest "not connected"), prerendered SEO + sitemap |
| **Recipes** | morph, explode, liquid image, gallery ring, 3D text, video plane, physics (optional), camera authoring panel |
| **Checks** | `verify.py` (desktop, mobile, reduced motion, no-WebGL), `perf.py` (draw calls, triangles, transfer budget), `QUALITY_BAR.md` score |

## Limits, stated plainly

- Verified in headless Chromium with software WebGL: no real GPU, finger touch, tilt sensor or speakers. Check on a real phone before shipping.
- The bundled chrome knot is a placeholder. A real hero model decides how good the site looks. `ASSETS.md` explains how to get one.
- No real contact-form send, CMS or H.264 video playback was tested. The Next.js path is documented, not built.

## What is inside

```text
3d-interactive-website/
├── SKILL.md              # 9-step workflow, presets, recipes, site features, rules, limits
├── DIRECTION.md          # brief + story templates, copy/motion/type/a11y rules
├── QUALITY_BAR.md        # 10-criterion 0-2 rubric, ship at 16/20+
├── STUDY_REFERENCE.md    # technique-only reference-site study
├── ASSETS.md             # source and optimize a hero model
├── SITE_FEATURES.md      # touch, form, sound, multi-page, extras, content/i18n/CMS, perf
├── SEO.md                # meta, JSON-LD, prerender, sitemap, Next.js notes (untested)
├── DEPLOY.md             # shipping checklist, hosting, SPA rewrites, caching
├── references/           # SceneShell, SceneRig, presets.js, ScrollStory, ScrollCamera,
│                         # InteractiveMesh, ParticleField, Loader, input.js, Sound.js
├── recipes/              # ParticleMorph, ExplodeGroup, LiquidImage, GalleryRing, BackdropText,
│                         # AuroraBackdrop, InstancedShapes, optional/PhysicsPlayground, VideoPlane,
│                         # Extruded3DText, CameraAuthor, Cursor
├── ui/                   # Nav, SplitText, Marquee, Sections, Chapters, HorizontalScroll, Seo,
│                         # Transition, i18n, SoundToggle, TiltToggle
├── templates/            # FullPage, MultiPage, App, RecipeLab, main.jsx, index.css, index.html,
│   │                     # favicon.svg
│   ├── content/          # en.json, es.json (all page copy)
│   └── server/           # contact-handler.js (Resend; Workers/Vercel/Netlify/Deno/Bun)
├── scripts/              # optimize-model.sh, verify.py, perf.py, prerender.py,
│                         # fetch-content.mjs, font-to-typeface.mjs
└── assets/               # hero-sculpture.glb (placeholder), fonts/inter-bold.typeface.json
```

## Dependencies the skill installs in your project

```bash
npm install three @react-three/fiber @react-three/drei @react-three/postprocessing postprocessing gsap lenis
npm install react-router-dom            # only for multi-page sites
npm install @react-three/rapier         # only for the physics recipe
npm install -D opentype.js              # only to convert a brand font for 3D text
npm install -D tailwindcss @tailwindcss/vite   # if Tailwind is not set up yet
pip install playwright pillow && playwright install chromium   # for scripts/verify.py
```
