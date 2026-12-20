# Creative direction: do this BEFORE writing code

Most weak 3D sites fail on direction, not technique. Spend the first few minutes here. Ask the user at most 3 short questions (use AskUserQuestion if available), take defaults for the rest, and write the answers into a 10-line brief at the top of your plan.

## 1. The brief (fill every line)

- **Subject:** what is the site for, in one sentence?
- **Audience and feeling:** who is looking, and what should they feel in the first 3 seconds (calm, awe, speed, trust, play)?
- **The one thing:** the single object or idea the 3D scene is about. If you cannot name it, the scene will be decoration.
- **Preset:** pick from the table in SKILL.md. Match the feeling, not your habit.
- **Hero model:** user file, generated, or the bundled sample model (see ASSETS.md). Say which.
- **Story:** 4 chapters, one line each (below).
- **Action:** the one thing a visitor should do (buy, book, contact, scroll to work).
- **Proof:** what makes them believe (numbers, a quote, logos, a demo).
- **Constraints:** brand colors, fonts, copy provided, deadlines.

## 2. Story templates (pick one, adapt the words)

Each chapter is one full-screen beat: one headline, one line, at most one action. The object changes pose and material on every beat; if a beat does not move the object, merge it.

**Product launch**
1. Hero: name + one-line promise, object centered-right, calm.
2. How it feels: close detail, material shift.
3. How it works: exploded view or rotation to the "inside".
4. Get it: object pulled back, price or CTA.

**Portfolio / studio**
1. Hero: name + discipline.
2. Approach: one belief, object turns.
3. Selected work: gallery ring or liquid image.
4. Work with me: contact CTA.

**SaaS / fintech**
1. Hero: the outcome, not the feature.
2. The problem, object looks "unresolved" (rougher material).
3. The fix, object resolves (cleaner, brighter).
4. Proof + CTA.

**Event / launch teaser**
1. Hero: date + name.
2. Atmosphere (neon/glass preset, particles up).
3. The lineup / agenda (marquee).
4. Tickets.

## 3. Copy rules

- Headlines: 2 to 5 words, concrete nouns, no "Welcome to", no "Revolutionizing", no "Unleash", no "seamless". Read each aloud; if it could be on any site, rewrite it.
- Body line: one sentence, max 14 words, says something checkable.
- CTA: a verb the visitor does ("Book a demo", "See the work"), never "Learn more" or "Submit".
- Placeholder copy must be obviously about the real subject. Never ship "Lorem ipsum" or the starter template's "Liquid Chrome" text.

## 4. Motion principles

- One easing family: `power3.out` for entrances, `power2.in` for exits, `power4.inOut` for big transitions. No bounce or elastic on text.
- Durations: UI 0.3 to 0.5 s, text reveals 0.8 to 1.1 s, camera moves are scroll-driven (no fixed time).
- Stagger 0.05 to 0.1 s between lines. Nothing animates that does not carry meaning.
- Exactly one signature move per section (split text, marquee, count-up, exploded view). Not three.
- Every motion has a reduced-motion path (the starter components already do this; keep it when you add new motion).

## 5. Typography

- Display: a light or regular grotesk (Inter, Manrope, Geist) at `clamp(3.5rem, 11vw, 10rem)`, leading 0.9 to 1.0, tight tracking. Optional serif accent for one word.
- Labels: 12 to 13 px, uppercase, tracking 0.2 to 0.3em.
- Self-host fonts so there is no CDN dependency: `npm i @fontsource-variable/inter`, then `import '@fontsource-variable/inter'` in `main.jsx`, and set `font-family: 'Inter Variable', ...` in `index.css`.
- Max two families. Body at 16 to 18 px, line-height 1.5, contrast 4.5:1 or better.

## 6. Layout

- Keep text and object on opposite sides of the screen; flip sides each chapter. On portrait, object on top, copy below (the starter already does this).
- Generous space: sections 100vh, panels with `clamp(5rem, 14vh, 10rem)` padding.
- Page order after the story: marquee, features, stats, proof, contact, footer. Cut anything the brief does not need.

## 7. Accessibility and SEO (non-negotiable)

- One `<h1>`, real headings in order, a skip link, visible focus styles, keyboard-reachable everything.
- `prefers-reduced-motion`: no smooth-scroll, no intro fly, static reveals.
- Meaningful `<title>`, meta description, Open Graph image (the poster), `lang`, theme-color (see `templates/index.html`).
- The 3D scene is decoration for assistive tech: `aria-hidden` on the stage, all information also exists as real text.
- Never put essential text only inside the canvas.

## 8. Choosing recipes

Pick the recipe that serves the story beat, not the one that looks coolest:
exploded view = "how it works", particle morph = "transformation / brand mark", gallery ring = "selected work", liquid image = "image-led story", backdrop text = "one-word brand statement", aurora + floating shapes = "atmosphere for sparse scenes", cursor/magnetic = every desktop site.
One or two per site. If the page needs more than two, the story is not focused yet.
