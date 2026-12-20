# Site features: how each one works and how to wire it

Everything here ships in the kit and was exercised in a real build (see the test status at the end of each section). Turn on only what the brief needs: every feature costs bytes, complexity or attention.

## 1. Mobile and touch interaction (`references/input.js`, `ui/TiltToggle.jsx`)

Phones have no hover, so pointer effects used to do nothing there. `input.js` is the single input source:

- `input.x`, `input.y` (-1..1, damped): mouse position on desktop; on touch, a horizontal swipe spins the scene and eases back, vertical scroll stays native. Tilt adds to it when enabled.
- `input.pulse` (0..1): spikes on tap or mouse press and decays. Use it for scale kicks, glow and bursts.
- `input.touch`: true on coarse-pointer devices.
- Rule: scene components read `input`, never `state.pointer`. `SceneRig` mounts `<InputBridge />` for you.
- Tilt: `<TiltToggle />` shows a button on touch devices with motion sensors. iOS needs a tap for permission, so tilt is never started silently. Android works without a prompt.
- Add `?debug` to expose `window.__input` for testing.
- Tested: swipe moves input, input eases back, tap and press set the pulse. Not tested: real finger gestures, real tilt sensors, iOS permission prompt.

## 2. Contact form that actually sends (`ui/Sections.jsx` ContactForm, `templates/server/contact-handler.js`)

Three delivery modes, chosen by props or env (`VITE_CONTACT_ENDPOINT`, `VITE_CONTACT_MAILTO`):

- `endpoint`: POSTs JSON `{ name, email, message, company, t }`. Works with Formspree/Web3Forms (pass `extra={{ access_key }}`) or your own function.
- Your own function: copy `templates/server/contact-handler.js` (Web-standard Request/Response; Cloudflare Workers, Vercel/Netlify Edge, Deno, Bun, Node 18+). It validates, drops bots, checks `ALLOWED_ORIGIN`, escapes HTML and emails you via Resend (`RESEND_API_KEY`, `CONTACT_TO`, `CONTACT_FROM` as host secrets).
- `mailto`: no backend; opens the visitor's mail app prefilled.
- No endpoint and no mailto: the form says "not connected yet" instead of pretending. Never ship it in that state.
- Guards: honeypot field `company`, 800 ms minimum fill time, client validation with `aria-invalid`, `role=status` messages, disabled button while sending.
- Not included: rate limiting or CAPTCHA. Add the host's rate limit or Turnstile if you see abuse.
- Tested: invalid, not-connected and honeypot states in a browser; the server handler with 12 unit checks (valid send, escaping, bot drop, bad input, wrong origin, wrong method, CORS preflight, missing config, upstream failure, oversize). Not tested: a real Resend send, or the endpoint success/error UI against a live endpoint.

## 3. Sound (`references/Sound.js`, `ui/SoundToggle.jsx`)

Synthesized with WebAudio: no audio files, nothing to license or load.

- Ambient pad per preset mood, UI tick on hover, click on press, whoosh on chapter and page changes.
- OFF by default; starts only from the visitor's click on the toggle. The choice is remembered but still needs one gesture. Suspends when the tab is hidden.
- `<SoundToggle preset={preset} />` once, outside the Canvas. It also wires hover, click and chapter events.
- Tested: context runs, level is audible when on, whoosh raises the level, off silences and persists. Not tested: how it sounds on real speakers (judge by ear; adjust gains in `Sound.js`).

## 4. Multi-page with a persistent canvas and page transitions (`templates/MultiPage.jsx`, `ui/Transition.jsx`)

- `npm i react-router-dom`, then render `MultiPage` instead of `FullPage` in `main.jsx`.
- One 3D canvas lives in the layout and survives route changes; `ScrollStory fixedChapter={n}` holds a pose on inner pages and the object glides there. `ScrollStory` accepts `fixedChapter` (number) and `author` (boolean).
- `TransitionProvider` plays a curtain, navigates at the midpoint, resets scroll, handles hash links. `TLink` is a drop-in `<a>`; pass `as={TLink}` to `Nav` and `Footer`. `usePageReveal(ref)` reveals `[data-reveal]` after the curtain opens.
- Reduced motion: instant navigation. Back/forward: navigates without the curtain (pages still reveal).
- Add a page: route, `chapterFor()` entry, content block, and its path in the prerender list. Choose poses with room for copy (object left = copy right).
- Tested: nav click, card click, back button, footer link, hash CTA, deep link, 404, canvas persistence (same DOM node), one H1 per page, titles and canonicals update, no console errors; also works on prerendered HTML.

## 5. Extra techniques

| File | What | Notes |
| --- | --- | --- |
| `ui/HorizontalScroll.jsx` | pinned section that slides sideways | native snap scroller on phones and reduced motion |
| `recipes/optional/PhysicsPlayground.jsx` | rigid-body shapes, pointer scatter, tap burst | `npm i @react-three/rapier`; adds about 830 KB gzip, so lazy-load it (RecipeLab does) and use it once |
| `recipes/VideoPlane.jsx` | video texture that leans with the pointer | muted, playsInline, gradient fallback if the file fails |
| `recipes/Extruded3DText.jsx` | bevelled 3D type in the preset material | needs `public/fonts/` from `assets/fonts/` (Inter Bold, OFL, ASCII); brand font via `scripts/font-to-typeface.mjs` |
| `recipes/CameraAuthor.jsx` | orbit the camera by eye, copy JSON into `CHAPTERS` | dev only; open any page with `?author` |

Tested: all rendered in a build; physics piles and scatters, video plays real WebM and H.264 MP4 textures (ffmpeg test pattern, frame-checked), text extrudes with bevels, camera author reports JSON and updates on drag. Not tested: touch on the physics recipe, video on a real phone (autoplay policies vary).

## 6. Content, languages and a CMS (`ui/i18n.jsx`, `templates/content/*.json`, `scripts/fetch-content.mjs`)

- All copy lives in `src/content/<lang>.json`; components read `useContent()`. Switch language with `<LangSwitch />` or `?lang=es`. Sets `<html lang>`.
- Limit: it swaps text on one URL, which search engines index as one language. For ranking in several languages use real `/es/...` routes and prerender each.
- CMS: `node scripts/fetch-content.mjs es $URL` pulls JSON from any source (Sanity/Contentful/Strapi through a small endpoint, a Sheet, your API) into `src/content/es.json` and FAILS if keys the site reads are missing. Run it before `vite build`; trigger a rebuild from the CMS webhook.
- Tested: language switch in a browser; fetcher against a local server (valid, missing keys fail loudly, 404, bearer token sent). Not tested: a real CMS account (Sanity/Contentful/Strapi need your own endpoint mapping).

## 7. SEO (`ui/Seo.jsx`, `scripts/prerender.py`, `SEO.md`)

See `SEO.md`.

## 8. Performance budget (`scripts/perf.py`)

`python3 -I scripts/perf.py dist "http://localhost:4173/?debug"` reports initial JS (gzip), lazy JS, CSS, models, draw calls, triangles, programs, load timing and transfer size, plus fps and long tasks for desktop and phone viewports. Budgets: initial JS 500 KB gzip, CSS 40 KB, models 3 MB, 150 draw calls, 600k triangles, 3 MB transferred. Warnings do not fail unless `--strict`.

Honest limit: fps is measured on software GL, so it is only useful for before/after comparison. Draw calls, triangles and byte sizes are real.
