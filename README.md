# 3d-interactive-website-skill

[![CI](https://github.com/Kaushal830/3d-interactive-website-skill/actions/workflows/ci.yml/badge.svg)](https://github.com/Kaushal830/3d-interactive-website-skill/actions/workflows/ci.yml)

An agent skill that makes your coding agent build **cinema-grade 3D websites**: React Three Fiber, scroll-driven camera, studio lighting, particles, sound, page transitions, a working contact form, prerendered SEO, and a performance check. Not a prompt alone: it ships tested components, templates and scripts the agent copies and runs.

<p align="center">
  <a href="https://kaushal830.github.io/3d-interactive-website-skill/halo/"><img src="media/halo-demo.gif" alt="HALO One demo site built with this skill: desktop and phone scroll-through" width="760"></a>
</p>

<p align="center">
  <b><a href="https://kaushal830.github.io/3d-interactive-website-skill/">Website</a></b> ·
  <a href="https://kaushal830.github.io/3d-interactive-website-skill/halo/">Live demo</a> ·
  <a href="media/halo-demo.mp4">Full-quality video</a> ·
  <a href="examples/halo-demo">Demo source</a>
</p>

> **The demo above is the skill's output.** HALO is a fictional product. The headphone model was generated in code (see [`examples/halo-demo/tools`](examples/halo-demo/tools)) and optimised to 0.5 MB with the skill's own script. Verified with the skill's `verify.py` and `perf.py`: 50 draw calls, 298k triangles, 967 KB transferred, 0 console errors (headless software GL).

**Three demos, three art directions, zero third-party assets** (all hero models are code-generated, MIT like the repo):

| Demo | Product | Direction | Source |
|---|---|---|---|
| HALO One | Headphones | Black/gold, pedestal | [`examples/halo-demo`](examples/halo-demo) · [live](https://kaushal830.github.io/3d-interactive-website-skill/halo/) |
| AMBRE | Perfume | Warm ivory/amber editorial, serif | [`examples/ambre-demo`](examples/ambre-demo) · [live](https://kaushal830.github.io/3d-interactive-website-skill/ambre/) |
| PULSE | Smartwatch | Graphite + electric cyan tech | [`examples/pulse-demo`](examples/pulse-demo) · [live](https://kaushal830.github.io/3d-interactive-website-skill/pulse/) |

The [landing site](https://kaushal830.github.io/3d-interactive-website-skill/) (source: [`examples/landing-site`](examples/landing-site)) and all three demos are live on GitHub Pages from `docs/`: landing at the root, HALO at `docs/halo/`, AMBRE at `docs/ambre/`, PULSE at `docs/pulse/`. Each demo passes `verify.py` desktop + mobile + reduced-motion + no-WebGL with zero console errors and warnings.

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

Tested end to end with Claude Code's skill loader. The Codex install path above (clone into `.skills/3d-interactive-website`, `AGENTS.md` pointer) was verified on 25 Dec 2026 with Codex CLI 0.164.0-alpha.9 installed: the documented scaffold command run from that exact layout (`node .skills/3d-interactive-website/scripts/create-site.mjs smoke-site`) installed pinned deps, built cleanly, and passed `verify.py`. Note plainly: that verification ran the documented commands directly, because the test machine's Codex CLI was not signed in to an OpenAI account (`codex exec` returned 401), so a signed-in Codex agent session has not yet driven the skill end to end. The Cursor line uses the same `AGENTS.md` convention and has not been run in Cursor. Any agent that can read files works the same way (Windsurf, Gemini CLI, Copilot: point it at `SKILL.md`).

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
- The bundled chrome knot is a sample model — replace with yours. A real hero model decides how good the site looks. `ASSETS.md` explains how to get one.
- Bundle weight, plainly: the full template builds to about 1.56 MB main JS (about 454 KB gzip) plus your hero model. Premium hero-site stack, not a lightweight landing page. The physics recipe adds about 850 KB gzip, lazy-loaded, only when used.
- Contact handler, CMS fetch, sound and WebM + H.264 video playback are tested headless (mocked Resend / local CMS server; no real email or real CMS account was used). The Next.js path is documented, not built — treat it as untested.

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
├── PREMIUM.md            # free (MIT) vs premium pack plan
├── DEVICE_TEST.md        # real-phone test checklist (headless cannot prove this)
├── references/           # SceneShell, SceneRig, presets.js, ScrollStory, ScrollCamera,
│                         # InteractiveMesh, ParticleField, Loader, input.js, Sound.js (ScrollCamera = hook only)
├── recipes/              # ParticleMorph, ExplodeGroup, LiquidImage, GalleryRing, BackdropText,
│                         # AuroraBackdrop, InstancedShapes, optional/PhysicsPlayground, VideoPlane,
│                         # Extruded3DText, CameraAuthor, Cursor
├── ui/                   # Nav, SplitText, Marquee, Sections, Chapters, HorizontalScroll, Seo,
│                         # Transition, i18n, SoundToggle, TiltToggle
├── templates/            # FullPage, MultiPage, ProductLanding, App, RecipeLab, main.jsx, index.css, index.html,
│   │                     # favicon.svg
│   ├── content/          # en.json, es.json, product.json (all page copy)
│   └── server/           # contact-handler.js (Resend; Workers/Vercel/Netlify/Deno/Bun)
├── scripts/              # create-site.mjs, check-demo-sync.mjs, optimize-model.sh, verify.py,
│                         # fetch-content.mjs, font-to-typeface.mjs
└── assets/               # hero-sculpture.glb (sample model — replace with yours), poster.svg, fonts/
```

## Dependencies the skill installs in your project

One command scaffolds a site with pinned versions and builds it:

```bash
node scripts/create-site.mjs my-site            # add --physics / --router / --product if needed
```

Manual installs must use the exact pinned versions (floating three/fiber/drei breaks):

```bash
npm install three@0.187.0 @react-three/fiber@9.8.2 @react-three/drei@10.7.9 @react-three/postprocessing@3.2.2 postprocessing@6.39.6 gsap@3.15.1 lenis@1.3.32 react@19.3.1 react-dom@19.3.1
npm install -D vite@8.4.4 @vitejs/plugin-react@6.3.0 tailwindcss@4.3.5 @tailwindcss/vite@4.3.5
npm install react-router-dom@7.12.0     # only for multi-page sites
npm install @react-three/rapier@2.2.0   # only for the physics recipe
npm install -D opentype.js              # only to convert a brand font for 3D text
pip install playwright pillow && playwright install chromium   # for scripts/verify.py
```

CI (`.github/workflows/ci.yml`, pending the GitHub App *workflows* permission — see the PR) scaffolds clean-room + product sites, builds all three demos, runs the claim tests, and render-checks everything headless — console errors and warnings fail.
