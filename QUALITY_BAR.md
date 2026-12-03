# Quality bar: score the site before you call it done

Open the `scripts/verify.py` screenshots (desktop and mobile, every chapter and section) and score each line 0, 1 or 2. Be harsh; a generous score hides the work still to do. **Ship only at 16 or above. Below 16, fix the lowest-scoring lines and re-run.** Report the final score and the weakest line to the user, honestly.

| # | Criterion | 0 = | 1 = | 2 = |
| - | --- | --- | --- | --- |
| 1 | **Hero object** | placeholder knot, flat or default-looking | decent model, adequate lighting | purpose-made or well-chosen model, lit like a product shot |
| 2 | **Lighting and material** | flat, blown out, or muddy | reads as 3D but generic | highlights, depth and edge definition; material suits the brand |
| 3 | **Composition** | text over the object, clipping, dead space | clean but static | deliberate framing each chapter, object and copy balance, nothing clipped on mobile |
| 4 | **Story** | camera just orbits | object changes a little | each chapter changes pose, material or subject and matches its copy |
| 5 | **Copy** | template or cliche copy | acceptable | specific, short, about this subject, CTA is a verb |
| 6 | **Typography and hierarchy** | default look, weak hierarchy | consistent | confident scale contrast, one clear focal point per screen |
| 7 | **Motion** | none, or bouncy/random | smooth but uniform | purposeful, eased, one signature move per section, reduced-motion path |
| 8 | **Intro and polish** | content pops in | loader works | loader, intro fly-in, hover and cursor feedback, no visual glitches |
| 9 | **Robustness** | blank on failure, console errors | works on desktop only | desktop + mobile pass verify, WebGL-off fallback shows the poster, no console errors, `perf.py` within budget, contact form really delivers |
| 10 | **Accessibility and SEO** | missing basics | most basics | headings, skip link, focus, contrast, meta and OG present on every route, prerendered HTML, sitemap |

Scores: 0 to 7 = amateur, 8 to 11 = decent template, 12 to 15 = good, **16 to 18 = strong**, 19 to 20 = exceptional (needs a custom model and custom art direction the skill alone cannot supply).

## Calibration

- Lines 1, 3 and 5 are where AI-built sites most often lose points. Check them first.
- If `verify.py` passes but a screenshot looks flat, empty or crowded, that is a 0 or 1 on lines 2 or 3. The script cannot see taste.
- A site that scores 20 with the bundled placeholder knot is mis-scored: line 1 caps at 1 until a real model is used.
- Never claim a number you did not earn by looking at the screenshots.
