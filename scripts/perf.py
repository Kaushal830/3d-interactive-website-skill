import os
#!/usr/bin/env python3
"""Performance report: bundle sizes, draw-call budget, load timing, frame pacing.

Usage:  python3 -I scripts/perf.py dist "http://localhost:4173/?debug" [--strict]
Serve the production build first. The URL needs ?debug so the page exposes renderer stats.

Reports (and warns against budgets; --strict makes warnings fail the run):
  BUNDLE   gzip size of JS / CSS / models / images in dist/   (budgets below)
  SCENE    draw calls, triangles, programs, geometries, textures for one frame
  LOAD     first contentful paint, load event, bytes transferred (desktop and mobile)
  FRAMES   average fps and 95th-percentile frame time idle and while scrolling, long tasks

HONEST LIMIT: the browser runs on software GL (swiftshader), so absolute fps is far lower
than a real GPU. Use FRAMES to compare before/after a change, never as a promise for real
devices. Draw calls, triangles, bundle and transfer sizes ARE real and device-independent.
Needs: pip install playwright && playwright install chromium
"""
import gzip
import re
import sys
from pathlib import Path

from playwright.sync_api import sync_playwright

args = [a for a in sys.argv[1:] if not a.startswith("--")]
STRICT = "--strict" in sys.argv
DIST = Path(args[0]) if args else Path("dist")
URL = args[1] if len(args) > 1 else "http://localhost:4173/?debug"
GL = ["--use-gl=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"]
KB = 1024
BUDGET = {"js_gz": 500 * KB, "css_gz": 40 * KB, "glb": 3 * 1024 * KB, "draw_calls": 150, "triangles": 600_000, "transfer": 3 * 1024 * KB}
warn = []


def check(ok, msg):
    if not ok:
        warn.append(msg)
    return "ok  " if ok else "WARN"


def gz(path):
    return len(gzip.compress(path.read_bytes(), 6))


print("BUNDLE")
files = [f for f in DIST.rglob("*") if f.is_file()]
groups = {"js": 0, "css": 0, "glb": 0, "img": 0, "font": 0, "other": 0}
for f in files:
    ext = f.suffix.lower()
    if ext in (".js", ".mjs"):
        groups["js"] += gz(f)
    elif ext == ".css":
        groups["css"] += gz(f)
    elif ext in (".glb", ".gltf"):
        groups["glb"] += f.stat().st_size
    elif ext in (".png", ".jpg", ".jpeg", ".webp", ".avif", ".svg", ".gif"):
        groups["img"] += f.stat().st_size
    elif ext in (".woff", ".woff2", ".ttf", ".otf"):
        groups["font"] += f.stat().st_size
    elif ext not in (".html", ".txt", ".xml", ".map"):
        groups["other"] += f.stat().st_size
# Initial JS = what index.html loads up front. Lazy chunks (dynamic import) load only when used.
html = (DIST / "index.html").read_text() if (DIST / "index.html").exists() else ""
initial = {DIST / m.lstrip("/") for m in re.findall(r'<(?:script|link)[^>]+(?:src|href)="([^"]+\.m?js)"', html)}
initial_js = sum(gz(f) for f in initial if f.exists())
lazy_js = groups["js"] - initial_js
print(f"  {check(initial_js <= BUDGET['js_gz'], 'initial JS over budget')} JS initial   {initial_js // KB:>6} KB gzip  budget {BUDGET['js_gz'] // KB} KB")
print(f"       JS lazy      {lazy_js // KB:>6} KB gzip  (loaded only when a page uses it)")
print(f"  {check(groups['css'] <= BUDGET['css_gz'], 'CSS over budget')} CSS (gzip)  {groups['css'] // KB:>6} KB  budget {BUDGET['css_gz'] // KB} KB")
print(f"  {check(groups['glb'] <= BUDGET['glb'], 'models over budget')} models      {groups['glb'] // KB:>6} KB  budget {BUDGET['glb'] // KB} KB")
print(f"       images      {groups['img'] // KB:>6} KB   fonts {groups['font'] // KB} KB   other {groups['other'] // KB} KB")
big = sorted((f for f in files if f.suffix in (".js", ".mjs")), key=lambda f: -f.stat().st_size)[:1]
if big and len(list(DIST.rglob('*.js'))) == 1:
    print("  note: single JS chunk. Lazy-load the 3D scene (React.lazy) so text paints before three.js arrives.")

JS_STATS = """() => {
  const g = window.__gl; if (!g) return null;
  const i = g.info;
  return { calls: i.render.calls, triangles: i.render.triangles, programs: (i.programs || []).length,
           geometries: i.memory.geometries, textures: i.memory.textures };
}"""
FRAMES = """(ms) => new Promise(res => {
  const t = []; let last = performance.now(); const end = last + ms;
  const lt = []; try { new PerformanceObserver(l => l.getEntries().forEach(e => lt.push(e.duration))).observe({ entryTypes: ['longtask'] }) } catch {}
  const tick = now => { t.push(now - last); last = now; now < end ? requestAnimationFrame(tick) : res({ t, long: lt.length }) };
  requestAnimationFrame(tick);
})"""


def summarize(t):
    t = sorted(t[2:] or [16])
    avg = sum(t) / len(t)
    return 1000 / avg, t[int(len(t) * 0.95) - 1] if len(t) > 1 else t[0]


with sync_playwright() as p:
    exe = os.environ.get("PLAYWRIGHT_CHROMIUM_EXECUTABLE") or None
    browser = p.chromium.launch(args=GL, executable_path=exe) if exe else p.chromium.launch(args=GL)
    for label, ctx_args in (("desktop 1280x800", dict(viewport={"width": 1280, "height": 800})),
                            ("mobile 390x844", dict(viewport={"width": 390, "height": 844}, device_scale_factor=2, is_mobile=True, has_touch=True))):
        ctx = browser.new_context(**ctx_args)
        page = ctx.new_page()
        errors = []
        page.on("pageerror", lambda e: errors.append(str(e)))
        page.on("console", lambda m: m.type == "error" and "GL" not in m.text and errors.append(m.text))
        page.goto(URL, wait_until="load")
        page.wait_for_timeout(7000)
        print(f"\n{label}")
        s = page.evaluate(JS_STATS)
        if s:
            print(f"  SCENE  {check(s['calls'] <= BUDGET['draw_calls'], 'draw calls over budget')} draw calls {s['calls']} (budget {BUDGET['draw_calls']})   "
                  f"{check(s['triangles'] <= BUDGET['triangles'], 'triangles over budget')} triangles {s['triangles']:,} (budget {BUDGET['triangles']:,})")
            print(f"         programs {s['programs']}  geometries {s['geometries']}  textures {s['textures']}")
        else:
            print("  SCENE  no renderer stats: open the URL with ?debug (SceneRig exposes window.__gl)")
        nav = page.evaluate("""() => { const n = performance.getEntriesByType('navigation')[0];
          const fcp = performance.getEntriesByName('first-contentful-paint')[0];
          const bytes = performance.getEntriesByType('resource').reduce((a, r) => a + (r.transferSize || r.encodedBodySize || 0), 0);
          return { fcp: fcp ? fcp.startTime : null, load: n.loadEventEnd, bytes } }""")
        print(f"  LOAD   FCP {nav['fcp'] and round(nav['fcp'])} ms   load event {round(nav['load'])} ms   "
              f"{check(nav['bytes'] <= BUDGET['transfer'], 'transfer over budget')} transferred {nav['bytes'] // KB} KB (budget {BUDGET['transfer'] // KB} KB)")
        idle = page.evaluate(FRAMES, 3000)
        fps, p95 = summarize(idle["t"])
        print(f"  FRAMES idle      {fps:5.1f} fps   p95 frame {p95:5.0f} ms   long tasks {idle['long']}   (software GL: compare, do not trust absolute)")
        page.mouse.move(600, 400)
        page.evaluate("window.__scrollTest = setInterval(() => window.scrollBy(0, 40), 16)")
        sc = page.evaluate(FRAMES, 3000)
        page.evaluate("clearInterval(window.__scrollTest)")
        fps, p95 = summarize(sc["t"])
        print(f"         scrolling {fps:5.1f} fps   p95 frame {p95:5.0f} ms   long tasks {sc['long']}")
        print(f"  errors {len(errors)}" + ("".join(f"\n    {e[:140]}" for e in errors[:3])))
        if errors:
            warn.append(f"{label}: {len(errors)} console/page error(s)")
        ctx.close()
    browser.close()

print()
if warn:
    print("PERF WARNINGS:\n  " + "\n  ".join(warn))
    sys.exit(1 if STRICT else 0)
print("PERF OK")
