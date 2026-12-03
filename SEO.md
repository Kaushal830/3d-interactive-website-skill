# SEO for a WebGL site

A canvas has no text for crawlers. These steps make sure the page does.

## Do, in order

1. **Real HTML outside the canvas.** Every headline, paragraph, link and form is DOM (the kit does this). One `<h1>` per page, headings in order, `alt` on images, descriptive link text. `verify.py` lints these.
2. **Per-page meta.** `<Seo title description path image jsonLd />` on every page (title under about 60 chars, description 120 to 155). Set `VITE_SITE_URL=https://yourdomain.com` at build time so canonical and Open Graph URLs are absolute.
3. **Prerender.** Link-preview bots and some crawlers do not run JavaScript, and even Googlebot indexes faster from static HTML.
   ```bash
   npm run build
   npx vite preview --port 4173 &
   SITE_URL=https://yourdomain.com python3 -I scripts/prerender.py dist http://localhost:4173 / /work /about
   ```
   It writes `dist/<route>/index.html`, `sitemap.xml`, `robots.txt`, rewrites canonical/OG URLs to `SITE_URL`, and fails if a page lacks a title, description, canonical or exactly one `<h1>`. The app shell is kept as `dist/200.html`. The bundle still boots and takes over.
4. **Social card.** Put a 1200x630 `public/og.webp` (the hero poster from `verify.py` is a good start).
5. **Structured data.** `organizationLd({ name, url, logo, sameAs })` for the home page; add `Product`, `Article` or `LocalBusiness` JSON-LD through `jsonLd` where it is true.
6. **Fast first paint.** Lazy-load the 3D scene so text paints before three.js (see `DEPLOY.md`), keep the model under 3 MB.
7. **Accessibility is SEO.** Skip link, focus states, contrast, `lang` attribute, reduced-motion path.

## Limits, stated plainly

- Prerender is a build-time snapshot, not server rendering. Per-request content is not covered, and you must list the routes.
- Client-side language switching is one URL. For multi-language ranking use `/es/...` routes.
- This does not make a slow or thin page rank. It removes the technical blockers.

## Next.js instead of Vite (not tested here)

If the project must be Next.js (App Router), the kit's components work as client components, but this path was NOT built or tested in this skill:

- Put the scene in a client component and load it with `next/dynamic(() => import('./Scene'), { ssr: false })`; it needs `window`, WebGL and `matchMedia`.
- Add `'use client'` to every file in `references/`, `recipes/` and `ui/` that uses hooks.
- Use the Metadata API instead of `<Seo>` for titles and OG tags; the text content then server-renders without `prerender.py`.
- Replace `import.meta.env.VITE_*` with `process.env.NEXT_PUBLIC_*`, move `MultiPage` routes to the `app/` folder, and swap `react-router-dom` links for `next/link` (keep `TransitionProvider` logic with `useRouter`).
- Keep the canvas in `app/layout.tsx` so it persists across routes.
Verify it yourself with `verify.py` before relying on it.
