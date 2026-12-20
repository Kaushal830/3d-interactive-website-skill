#!/usr/bin/env python3
"""Render-check and lint a built 3D site in headless Chromium. Fails loudly.

Usage:  python3 -I scripts/verify.py "http://localhost:4173/?preset=glass" [out_dir] [chapters]
        VERIFY_FAST=1  desktop only, shorter waits (for sweeping presets/recipes)

Serve the production build first (npm run build && npx vite preview --port 4173).

Runs, and fails on problems in:
  desktop 1280x800 and mobile 390x844
    - no page errors / console errors / console warnings (known software-GL noise ignored)
    - loader curtain gone after the intro
    - every [data-chapter] then every [data-section] is scrolled to and
      screenshotted; frames must not be blank/black/white, and consecutive
      chapters must differ (the story must actually move)
    - page lint: html lang, <title>, meta description, exactly one <h1>,
      no horizontal overflow, images have alt, form fields have labels
  reduced-motion run: page renders, h1 visible, no errors
  WebGL-off run: the fallback poster shows, loader lifts, no errors
Also writes <out_dir>/poster.webp (the bare 3D hero frame, no text) for the WebGL-off fallback; for the OG card, screenshot the hero with its text yourself.

LOOK AT THE SCREENSHOTS. This catches blank, crashed and broken pages, not
mediocre ones: score them with QUALITY_BAR.md.

Needs: pip install playwright pillow && playwright install chromium
Software GL (swiftshader) is used so it runs without a GPU; speeds are not
representative, visuals are.
"""
import os
import sys

from PIL import Image, ImageChops, ImageStat
from playwright.sync_api import sync_playwright

URL = sys.argv[1] if len(sys.argv) > 1 else "http://localhost:4173"
OUT = sys.argv[2] if len(sys.argv) > 2 else "verify-out"
CHAPTERS = int(sys.argv[3]) if len(sys.argv) > 3 else 4
FAST = os.environ.get("VERIFY_FAST") == "1"
SETTLE = 2200 if FAST else 3200
INTRO = 6500 if FAST else 9000
os.makedirs(OUT, exist_ok=True)

IGNORE = (
    "GL Driver Message", "GPU stall",
    "Download the React DevTools", "scene crashed",  # fallback run logs this on purpose
    "Failed to create WebGL", "WebGL context", "Error creating WebGL",
)
# Console warnings fail the run too (deprecations included): a warning today
# is a breaking change at the next three.js release.
GL_ARGS = ["--use-gl=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"]
# Optional: point at an existing Chromium instead of Playwright's download.
EXE = os.environ.get("PLAYWRIGHT_CHROMIUM_EXECUTABLE") or None
LAUNCH = {"executable_path": EXE} if EXE else {}
problems = []


def stats(path):
    st = ImageStat.Stat(Image.open(path).convert("L"))
    return st.mean[0], st.stddev[0]


def collect(page):
    logs = []
    page.on("console", lambda m: logs.append((m.type, m.text)))
    page.on("pageerror", lambda e: logs.append(("pageerror", str(e))))
    return logs


def report_logs(name, logs, strict=True):
    for kind, text in logs:
        if kind in ("error", "pageerror", "warning") and not any(s in text for s in IGNORE):
            problems.append(f"{name} {kind}: {text[:200]}")


def lint(page, name):
    info = page.evaluate(
        """() => ({
          lang: document.documentElement.lang,
          title: document.title,
          desc: document.querySelector('meta[name=description]')?.content || '',
          h1: document.querySelectorAll('h1').length,
          overflow: document.documentElement.scrollWidth - window.innerWidth,
          noAlt: [...document.images].filter(i => !i.hasAttribute('alt')).length,
          unlabeled: [...document.querySelectorAll('input,textarea,select')].filter(e => e.type !== 'hidden' && e.getAttribute('aria-hidden') !== 'true' && (!e.labels || !e.labels.length) && !e.getAttribute('aria-label') && !e.getAttribute('aria-labelledby')).length,
        })"""
    )
    if not info["lang"]:
        problems.append(f"{name} lint: <html> has no lang")
    if not info["title"] or "Vite" in info["title"] or "React" in info["title"]:
        problems.append(f"{name} lint: missing or default <title> ({info['title']!r})")
    if len(info["desc"]) < 40:
        problems.append(f"{name} lint: meta description missing or too short")
    if info["h1"] != 1:
        problems.append(f"{name} lint: expected exactly one <h1>, found {info['h1']}")
    if info["overflow"] > 1:
        problems.append(f"{name} lint: horizontal overflow of {info['overflow']}px")
    if info["noAlt"]:
        problems.append(f"{name} lint: {info['noAlt']} image(s) without alt")
    if info["unlabeled"]:
        problems.append(f"{name} lint: {info['unlabeled']} form field(s) without a label")


def stops(page):
    """Y offsets to visit: each chapter, then each regular section. Falls back to fractions."""
    ys = page.evaluate(
        """() => [...document.querySelectorAll('[data-chapter],[data-section]')]
             .map(e => Math.max(0, Math.round(e.getBoundingClientRect().top + window.scrollY - (e.hasAttribute('data-chapter') ? 0 : 40))))"""
    )
    if ys:
        return ys
    height = page.evaluate("document.documentElement.scrollHeight - innerHeight")
    return [int(height * i / max(1, CHAPTERS - 1)) for i in range(CHAPTERS)]


def run_main(browser, name, viewport):
    page = browser.new_page(viewport=viewport)
    logs = collect(page)
    page.goto(URL)
    page.wait_for_timeout(1500)
    page.screenshot(path=f"{OUT}/{name}-0-loader.png")
    page.wait_for_timeout(INTRO)

    if page.query_selector("[data-loader]"):
        problems.append(f"{name}: loader still on screen after the intro")
    lint(page, name)

    prev = None
    n_chapters = page.evaluate("document.querySelectorAll('[data-chapter]').length") or CHAPTERS
    for i, y in enumerate(stops(page)):
        page.evaluate(f"window.scrollTo(0, {y})")
        page.wait_for_timeout(SETTLE)
        kind = "chapter" if i < n_chapters else "section"
        path = f"{OUT}/{name}-{i + 1}-{kind}.png"
        page.screenshot(path=path)
        mean, std = stats(path)
        if std < 3:
            problems.append(f"{name} {kind} {i + 1}: frame looks blank (mean={mean:.0f}, std={std:.1f})")
        if mean > 240:
            problems.append(f"{name} {kind} {i + 1}: frame is nearly white (mean={mean:.0f})")
        if prev is not None and kind == "chapter":
            diff = ImageChops.difference(Image.open(prev).convert("L"), Image.open(path).convert("L"))
            if ImageStat.Stat(diff).mean[0] < 1.0:
                problems.append(f"{name} chapter {i + 1}: identical to the previous chapter (story not moving)")
        prev = path

    if name == "desktop":
        # Poster = the bare 3D scene at the hero pose (no text, nav or toggles baked in:
        # the real text sits on top of it in the fallback and the OG card gets its own overlay).
        page.evaluate("window.scrollTo(0, 0)")
        page.wait_for_timeout(SETTLE)
        page.add_style_tag(content="body{visibility:hidden!important} .stage,.stage *{visibility:visible!important}")
        page.wait_for_timeout(700)
        page.screenshot(path=f"{OUT}/poster-raw.png")
        Image.open(f"{OUT}/poster-raw.png").convert("RGB").save(f"{OUT}/poster.webp", "WEBP", quality=82)
        os.remove(f"{OUT}/poster-raw.png")

    report_logs(name, logs)
    page.close()


def run_reduced_motion(browser):
    ctx = browser.new_context(viewport={"width": 1280, "height": 800}, reduced_motion="reduce")
    page = ctx.new_page()
    logs = collect(page)
    page.goto(URL)
    # Reduced motion must skip the loader entirely: content in ~2s, no curtain.
    page.wait_for_timeout(2500)
    if page.query_selector("[data-loader]"):
        problems.append("reduced-motion: loader still on screen (must be skipped)")
    if not page.is_visible("h1"):
        problems.append("reduced-motion: <h1> not visible")
    page.screenshot(path=f"{OUT}/reduced-motion.png")
    report_logs("reduced-motion", logs)
    ctx.close()


def run_no_webgl(p):
    b = p.chromium.launch(args=["--disable-gpu", "--disable-webgl", "--disable-3d-apis", "--disable-software-rasterizer"], **LAUNCH)
    page = b.new_page(viewport={"width": 1280, "height": 800})
    logs = collect(page)
    page.goto(URL)
    page.wait_for_timeout(3000)
    off = page.evaluate("document.documentElement.dataset.webgl")
    page.screenshot(path=f"{OUT}/no-webgl.png")
    if off != "off":
        # WebGL may still have worked in this browser build; that is not a site bug.
        print("note: browser still exposed WebGL, fallback path not exercised")
    else:
        if page.query_selector("[data-loader]"):
            problems.append("no-webgl: loader did not lift when WebGL was unavailable")
        if not page.is_visible("h1"):
            problems.append("no-webgl: <h1> not visible in fallback")
        poster_bg = page.evaluate(
            "() => [...document.querySelectorAll('div')].some(d => getComputedStyle(d).backgroundImage.includes('poster'))"
        )
        if not poster_bg:
            problems.append("no-webgl: fallback poster image not shown")
    report_logs("no-webgl", logs)
    b.close()


with sync_playwright() as p:
    b = p.chromium.launch(args=GL_ARGS, **LAUNCH)
    run_main(b, "desktop", {"width": 1280, "height": 800})
    if not FAST:
        run_main(b, "mobile", {"width": 390, "height": 844})
        run_reduced_motion(b)
    b.close()
    if not FAST:
        run_no_webgl(p)

if problems:
    print("VERIFY FAILED")
    for x in problems:
        print(" -", x)
    sys.exit(1)
print(f"VERIFY OK. Now open the screenshots in {OUT}/, judge the look, and score with QUALITY_BAR.md.")
print(f"Hero poster written to {OUT}/poster.webp (copy to public/poster.webp).")
