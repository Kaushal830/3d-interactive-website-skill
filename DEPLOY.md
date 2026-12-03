# Shipping

## Before you deploy

1. `npm run build` with no errors, then `python3 -I scripts/perf.py dist "http://localhost:4173/?debug"` and fix what it warns about (initial JS over 500 KB gzip, draw calls, model size). If the entry bundle is large, lazy-load the 3D scene (`const Scene = lazy(() => import('./Scene'))`) and render the hero copy first. Heavy optional recipes (physics) must be lazy-loaded.
2. Run `scripts/verify.py` (desktop + mobile) and score against `QUALITY_BAR.md`. Copy `verify-out/poster.webp` to `public/poster.webp` (used by the no-WebGL fallback and the Open Graph card).
3. Model under 3 MB, optimized (`scripts/optimize-model.sh`). Textures webp, at most 1024 px unless the hero is a close-up.
4. Replace every placeholder: copy, title, meta description, favicon (`public/favicon.svg`), brand name.
5. Hard-code the preset (`PRESETS.glass`, not `presetFromUrl()`), and remove `?recipe` lab routing from `main.jsx`.
6. Test with the keyboard only, and with the OS "reduce motion" setting on.
7. Contact form: set `VITE_CONTACT_ENDPOINT` (and deploy `templates/server/contact-handler.js` with its secrets) or `VITE_CONTACT_MAILTO`. Send a real test message. A form that says "not connected" must not ship.
8. Prerender every route and write the sitemap (`SEO.md`), with `VITE_SITE_URL` set at build time. Add an `og.webp`.
9. Sound stays opt-in; open the page with sound on and set gains by ear in `Sound.js`.
10. Remove dev tools from the shipped route: `?author` (CameraAuthor) and `?debug` are harmless but unneeded, and the RecipeLab is lazy so it is not in the main bundle.

## Hosting

Any static host works (Vercel, Netlify, Cloudflare Pages, GitHub Pages): the build output is plain static files. Settings:

- Build command `npm run build`, output directory `dist`.
- Cache headers: long-lived immutable cache for hashed `/assets/*.js|css` and for the `.glb`/`.webp` files; short cache for `index.html`.
- Serve `.glb` with `model/gltf-binary` and enable gzip or brotli for js/css (most hosts do by default).
- Add the domain to the Open Graph URL if your host does not set it (`VITE_SITE_URL`).
- Multi-page sites need either every route prerendered or an SPA rewrite (all paths to `/index.html`). Netlify: `/* /index.html 200` in `public/_redirects`. Vercel: `{ "rewrites": [{ "source": "/(.*)", "destination": "/index.html" }] }` in `vercel.json`. Cloudflare Pages: serves `index.html` for unknown paths by default (add `/* /index.html 200` if not). Prerendered folders (`dist/work/index.html`) are served first on all of them.
- Serverless contact function: `templates/server/contact-handler.js` on Cloudflare Workers, Vercel or Netlify Edge (adapters are in the file header). Set `ALLOWED_ORIGIN` to your domain.

## After you deploy

- Open the live URL on a real phone and a real laptop. The headless check uses software rendering, so real frame rate and touch behavior are only proven here.
- If frames drop on mid-range phones: lower particle count, drop `ChromaticAberration` (`fx.chroma: 0` in the preset), reduce `fitSize` texture size, or disable `InstancedShapes` below 768 px.
- Check Lighthouse accessibility and SEO (aim for 95+). Performance will score below a normal site because of WebGL; that is expected, but keep Total Blocking Time reasonable by lazy-loading the scene.
- Tell the user honestly what was tested (headless) and what was not (real GPU, touch).
