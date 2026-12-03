# 3D-Interactive — Award-Winning 3D Website Skill

A Claude Code skill (that also works in any AI coding agent) which forces the agent to build cinema-grade 3D interactive websites — studio lighting, liquid chrome, scroll-driven cameras and GLSL particles — instead of generic low-poly demos.

**Stack enforced:** Vite + React + Tailwind CSS + `@react-three/fiber` + `@react-three/drei` + `@react-three/postprocessing` + `gsap` + `lenis`

## Install in 3 steps

### 1. Clone it into your skills folder

```bash
git clone <this-repo-url> ~/.claude/skills/3d-interactive-website
```

No build step. The folder must contain `SKILL.md` at its root.

### 2. Open your project in Claude Code

```bash
cd your-project
claude
```

### 3. Trigger it with one prompt

```text
Use the 3d-interactive skill. Build a dark luxury landing page for a
premium watch brand with the chrome hero sculpture, scroll camera and
particle field.
```

Claude Code copies the reference components from `references/`, drops `assets/hero-sculpture.glb` into `public/assets/`, and builds on the `SceneRig` lighting setup instead of inventing a scene from scratch.

## Use it in other coding agents

This skill is plain markdown plus copy-pasteable JSX, so it works anywhere:

- **Codex / Gemini CLI:** copy the folder into your project and point `AGENTS.md` at `SKILL.md` ("Follow ./3d-interactive/SKILL.md for all 3D work").
- **Cursor / Windsurf:** add `SKILL.md` as a project rule, and keep `references/` in the repo so the agent can copy from it.
- **Copilot / any chat agent:** paste `SKILL.md` as instructions and attach the `references/` files it asks for.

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
