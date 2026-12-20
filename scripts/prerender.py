#!/usr/bin/env python3
"""Prerender a built Vite site to static HTML so crawlers and link previews see real content.

Usage:
  npm run build && npx vite preview --port 4173 &
  SITE_URL=https://example.com python3 -I scripts/prerender.py dist http://localhost:4173 / /work /work/orbit /about

For every route it loads the page in headless Chromium, waits for the content, and writes
dist/<route>/index.html (the home page overwrites dist/index.html; the original app shell is
kept as dist/200.html for hosts that use it as the SPA fallback). The JS bundle still boots
and takes over, so the site stays interactive. It also writes sitemap.xml and robots.txt when
SITE_URL is set, and FAILS if a route has no <title>, meta description or exactly one <h1>.

Honest limits: this is a static snapshot at build time (not server rendering), so content that
changes per request is not covered. The canvas is removed from the snapshot; visitors without
JS see the text only, which is the point. Routes must be listed by you.
Needs: pip install playwright && playwright install chromium
"""
import os
import re
import sys
from pathlib import Path

from playwright.sync_api import sync_playwright

if len(sys.argv) < 4:
    sys.exit(__doc__)
DIST, BASE, ROUTES = Path(sys.argv[1]), sys.argv[2].rstrip("/"), sys.argv[3:]
SITE = os.environ.get("SITE_URL", "").rstrip("/")
GL = ["--use-gl=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"]
NOSCRIPT = "<noscript><style>[data-loader]{display:none!important}[data-reveal]{opacity:1!important;transform:none!important}</style></noscript>"

if not (DIST / "index.html").exists():
    sys.exit(f"{DIST}/index.html not found: build first")
shell = DIST / "200.html"
if not shell.exists():
    shell.write_text((DIST / "index.html").read_text())  # keep the untouched SPA shell

CLEAN = """(site) => {
  const abs = (v) => { try { const u = new URL(v, location.href); return (site || '') ? site + u.pathname + u.search : v } catch { return v } };
  if (site) {
    document.querySelectorAll('link[rel=canonical]').forEach(e => e.setAttribute('href', abs(e.getAttribute('href'))));
    document.querySelectorAll('meta[property="og:url"], meta[property="og:image"], meta[name="twitter:image"]').forEach(e => e.setAttribute('content', abs(e.getAttribute('content'))));
  }
  document.querySelectorAll('canvas, [data-camera-author], .curtain, .toggle, .cursor, [data-cursor-dot]').forEach(e => e.remove());
  document.querySelectorAll('[data-reveal]').forEach(e => e.removeAttribute('style'));
  document.documentElement.className = '';
  document.documentElement.removeAttribute('style');
  document.body.removeAttribute('style');
}"""

problems, written = [], []
with sync_playwright() as p:
    exe = os.environ.get("PLAYWRIGHT_CHROMIUM_EXECUTABLE") or None
    browser = p.chromium.launch(args=GL, executable_path=exe) if exe else p.chromium.launch(args=GL)
    page = browser.new_page(viewport={"width": 1280, "height": 800})
    for route in ROUTES:
        page.goto(BASE + route, wait_until="networkidle")
        page.wait_for_selector("h1", timeout=60000, state="attached")  # h1 sits behind loader/reveal; visibility is not the prerender test
        try:  # let the loader finish so the snapshot is the real page
            page.wait_for_function("!document.querySelector('[data-loader]')", timeout=12000)
        except Exception:
            pass
        page.wait_for_timeout(600)
        page.evaluate(CLEAN, SITE)
        info = page.evaluate("""() => ({
          title: document.title,
          desc: document.querySelector('meta[name=description]')?.content || '',
          h1: document.querySelectorAll('h1').length,
          canonical: document.querySelector('link[rel=canonical]')?.getAttribute('href') || '',
          words: (document.body.innerText || '').trim().split(/\\s+/).length,
        })""")
        html = "<!DOCTYPE html>\n" + page.evaluate("document.documentElement.outerHTML")
        html = html.replace("</head>", NOSCRIPT + "</head>", 1)
        target = DIST / "index.html" if route == "/" else DIST / route.strip("/") / "index.html"
        target.parent.mkdir(parents=True, exist_ok=True)
        target.write_text(html)
        written.append((route, info, target))
        for bad, msg in ((not info["title"], "no <title>"), (not info["desc"], "no meta description"),
                         (info["h1"] != 1, f"{info['h1']} <h1> (need exactly 1)"), (info["words"] < 30, "almost no text"),
                         (not info["canonical"], "no canonical link (add <Seo path=...>)"),
                         (bool(SITE) and not info["canonical"].startswith(SITE), "canonical is not on SITE_URL")):
            if bad:
                problems.append(f"{route}: {msg}")
        print(f"  {route:<14} h1={info['h1']} words={info['words']:<4} title={info['title'][:48]!r}")
    browser.close()

if SITE:
    urls = [r for r, _, _ in written if r != "/404"]
    xml = ['<?xml version="1.0" encoding="UTF-8"?>', '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">']
    xml += [f"  <url><loc>{SITE}{'' if r == '/' else r}</loc></url>" for r in urls]
    (DIST / "sitemap.xml").write_text("\n".join(xml + ["</urlset>", ""]))
    (DIST / "robots.txt").write_text(f"User-agent: *\nAllow: /\n\nSitemap: {SITE}/sitemap.xml\n")
    print(f"  sitemap.xml + robots.txt written for {SITE}")
else:
    print("  SITE_URL not set: skipped sitemap.xml/robots.txt (and canonical/og:url are relative)")

if problems:
    print("PRERENDER PROBLEMS:\n  " + "\n  ".join(problems))
    sys.exit(1)
print(f"PRERENDER OK: {len(written)} route(s)")
