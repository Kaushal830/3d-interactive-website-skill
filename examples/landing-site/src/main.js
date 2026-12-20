/* Install tabs + copy button + scroll progress for the scene. */
(function () {
  "use strict";

  var INSTALL = {
    claude: {
      note: "Then paste this prompt to your agent: “Use the 3d-interactive-website skill. Build a site for <your brand>.”",
      lines: [
        "git clone https://github.com/Kaushal830/3d-interactive-website-skill ~/.claude/skills/3d-interactive-website",
        "cd my-project && claude",
        "# then: \"Use the 3d-interactive-website skill. Build a site for <your brand>.\""
      ]
    },
    cursor: {
      note: "Uses the AGENTS.md convention. Not yet run inside Cursor — stated plainly, like everything else here.",
      lines: [
        "git clone https://github.com/Kaushal830/3d-interactive-website-skill .skills/3d-interactive-website",
        "echo \"For any 3D website task, read .skills/3d-interactive-website/SKILL.md first and follow its workflow.\" >> AGENTS.md",
        "# then ask the agent to build your site"
      ]
    },
    codex: {
      note: "Uses the AGENTS.md convention. Not yet run inside Codex — stated plainly, like everything else here.",
      lines: [
        "git clone https://github.com/Kaushal830/3d-interactive-website-skill .skills/3d-interactive-website",
        "echo \"For any 3D website task, read .skills/3d-interactive-website/SKILL.md first and follow its workflow.\" >> AGENTS.md",
        "codex \"Build a 3D landing page for <your brand>\""
      ]
    }
  };

  var codeEl = document.getElementById("installCode");
  var noteEl = document.getElementById("installNote");
  var copyBtn = document.getElementById("copyBtn");
  var copyLabel = document.getElementById("copyLabel");
  var tabs = Array.prototype.slice.call(document.querySelectorAll(".tabs [role=tab]"));
  var current = "claude";
  var resetTimer = 0;

  function esc(s) {
    return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  }
  function render(key) {
    current = key;
    tabs.forEach(function (t) {
      t.setAttribute("aria-selected", t.getAttribute("data-tab") === key ? "true" : "false");
    });
    codeEl.innerHTML = INSTALL[key].lines.map(function (line, i) {
      var cls = line.charAt(0) === "#" ? "dline cm" : "dline";
      return '<span class="' + cls + '" style="--d:' + (i * 90) + 'ms">' + esc(line) + "</span>";
    }).join("");
    noteEl.textContent = INSTALL[key].note;
  }
  tabs.forEach(function (t) {
    t.addEventListener("click", function () { render(t.getAttribute("data-tab")); });
  });
  render("claude");

  function feedback(ok) {
    copyLabel.textContent = ok ? "Copied ✓" : "Copy failed — select the text";
    copyBtn.classList.toggle("copied", ok);
    window.clearTimeout(resetTimer);
    resetTimer = window.setTimeout(function () {
      copyLabel.textContent = "Copy";
      copyBtn.classList.remove("copied");
    }, 2200);
  }
  function fallbackCopy(text) {
    var ta = document.createElement("textarea");
    ta.value = text;
    ta.setAttribute("readonly", "");
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    var ok = false;
    try { ok = document.execCommand("copy"); } catch (e) { ok = false; }
    document.body.removeChild(ta);
    return ok;
  }
  copyBtn.addEventListener("click", function () {
    var text = INSTALL[current].lines.join("\n");
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(
        function () { feedback(true); },
        function () { feedback(fallbackCopy(text)); }
      );
    } else {
      feedback(fallbackCopy(text));
    }
  });

  /* Scroll progress + chapter pose: the sculpture travels, rescales and
     re-tints as each section takes the viewport (hero -> demos -> ... -> CTA). */
  var POSES_DESKTOP = [
    { x: 0.92, y: 0.08, s: 0.92, tint: 0.0, alpha: 1.0 },   // hero
    { x: -1.18, y: 0.38, s: 0.60, tint: 0.45, alpha: 0.72 }, // demos (gold)
    { x: 1.28, y: -0.34, s: 0.56, tint: 0.12, alpha: 0.68 },  // why
    { x: -1.24, y: -0.24, s: 0.54, tint: 0.85, alpha: 0.62 },// inside (cyan)
    { x: 1.18, y: 0.34, s: 0.58, tint: 0.0, alpha: 0.68 },    // honest
    { x: -1.08, y: 0.12, s: 0.68, tint: 0.5, alpha: 0.75 },   // premium (gold)
    { x: 1.3, y: -0.38, s: 0.5, tint: 0.2, alpha: 0.55 },     // faq
    { x: 0.0, y: 0.62, s: 1.02, tint: 0.15, alpha: 0.75 }    // cta, centred behind type
  ];
  var POSES_MOBILE = [
    { x: 0.6, y: 1.38, s: 0.5, tint: 0.0, alpha: 0.85 },
    { x: -0.85, y: 1.35, s: 0.42, tint: 0.45, alpha: 0.4 },
    { x: 0.9, y: -1.4, s: 0.4, tint: 0.12, alpha: 0.35 },
    { x: -0.9, y: 1.3, s: 0.4, tint: 0.85, alpha: 0.35 },
    { x: 0.9, y: 1.35, s: 0.42, tint: 0.0, alpha: 0.35 },
    { x: -0.85, y: 1.3, s: 0.46, tint: 0.5, alpha: 0.45 },
    { x: 0.9, y: -1.45, s: 0.38, tint: 0.2, alpha: 0.3 },
    { x: 0.0, y: 1.15, s: 0.6, tint: 0.15, alpha: 0.6 }
  ];
  var chapters = Array.prototype.slice.call(document.querySelectorAll("[data-chapter]"));
  var progressBar = document.querySelector(".scroll-progress");
  var nav = document.querySelector(".nav");
  var ghost = document.querySelector(".cta-ghost");
  function lerpPose(a, b, f) {
    return {
      x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f,
      s: a.s + (b.s - a.s) * f, tint: a.tint + (b.tint - a.tint) * f,
      alpha: a.alpha + (b.alpha - a.alpha) * f
    };
  }
  function onScroll() {
    var max = document.documentElement.scrollHeight - window.innerHeight;
    var prog = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
    window.__scrollProgress = prog;
    if (progressBar) progressBar.style.transform = "scaleX(" + prog + ")";
    if (nav) nav.classList.toggle("scrolled", window.scrollY > 40);
    if (ghost) ghost.style.transform = "translateX(" + ((prog - 0.82) * -160) + "px)";
    var poses = window.innerWidth < 900 ? POSES_MOBILE : POSES_DESKTOP;
    var mid = window.scrollY + window.innerHeight * 0.55;
    var idx = 0, frac = 0;
    for (var i = 0; i < chapters.length; i++) {
      var top = chapters[i].offsetTop, h = chapters[i].offsetHeight;
      if (mid >= top && mid < top + h) {
        idx = i;
        frac = Math.min(1, Math.max(0, (mid - top) / Math.max(1, h)));
        break;
      }
      if (mid >= top + h) { idx = i; frac = 1; }
    }
    var next = Math.min(poses.length - 1, idx + 1);
    /* Hold each chapter pose; only travel in the last stretch of a section,
       so the sculpture never drifts across the text mid-section. */
    var travel = Math.min(1, Math.max(0, (frac - 0.7) / 0.3));
    var eased = travel * travel * (3 - 2 * travel);
    window.__pose = lerpPose(poses[idx], poses[next], idx === next ? 0 : eased);
  }
  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", onScroll);
  onScroll();
})();

/* Motion layer: masked/staggered reveals, tilt + glare cards, magnetic
   buttons, cursor glow. Everything here is off under prefers-reduced-motion,
   and pointer effects only run on fine pointers. */
(function () {
  "use strict";
  var reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var fine = window.matchMedia("(pointer: fine)").matches;
  if (reduced) { document.body.classList.add("reduced"); return; }
  document.body.classList.add("motion");

  /* --- Section reveals: headings masked, cards/tiles staggered --- */
  var revealSel = ".panel .eyebrow, .panel h2, .panel .section-lede, .card, .tile, " +
                  ".stat, .faq details, .premium .btn, .cta h2, .cta-row .btn";
  var items = Array.prototype.slice.call(document.querySelectorAll(revealSel));
  items.forEach(function (el) {
    el.classList.add("rv");
    var sibs = el.parentElement ? Array.prototype.slice.call(el.parentElement.children) : [];
    var idx = Math.max(0, sibs.indexOf(el));
    el.style.setProperty("--d", Math.min(idx, 6) * 85 + "ms");
    if (el.tagName === "H2") el.classList.add("rv-mask");
  });
  if ("IntersectionObserver" in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add("in"); io.unobserve(en.target); }
      });
    }, { threshold: 0.01, rootMargin: "0px 0px -6% 0px" });
    items.forEach(function (el) { io.observe(el); });
  } else {
    items.forEach(function (el) { el.classList.add("in"); });
  }

  if (!fine) return;

  /* --- Cursor glow follower (lerped, stops when settled) --- */
  var glow = document.querySelector(".cursor-glow");
  var gx = innerWidth / 2, gy = innerHeight / 2, tx = gx, ty = gy, glowRaf = 0;
  function glowStep() {
    gx += (tx - gx) * 0.08; gy += (ty - gy) * 0.08;
    if (glow) glow.style.transform = "translate(" + gx + "px," + gy + "px)";
    if (Math.abs(tx - gx) > 0.5 || Math.abs(ty - gy) > 0.5) glowRaf = requestAnimationFrame(glowStep);
    else glowRaf = 0;
  }
  window.addEventListener("pointermove", function (e) {
    tx = e.clientX; ty = e.clientY;
    if (glow) glow.classList.add("on");
    if (!glowRaf) glowRaf = requestAnimationFrame(glowStep);
  }, { passive: true });

  /* --- Tilt + glare on demo cards; cursor glow on tiles --- */
  function track(el, tilt) {
    el.addEventListener("pointermove", function (e) {
      var r = el.getBoundingClientRect();
      var px = (e.clientX - r.left) / r.width, py = (e.clientY - r.top) / r.height;
      el.style.setProperty("--mx", (px * 100) + "%");
      el.style.setProperty("--my", (py * 100) + "%");
      if (tilt) {
        el.style.transform = "perspective(900px) rotateX(" + ((0.5 - py) * 9) +
          "deg) rotateY(" + ((px - 0.5) * 11) + "deg) translateY(-6px)";
      }
    });
    el.addEventListener("pointerleave", function () {
      if (tilt) el.style.transform = "";
    });
  }
  document.querySelectorAll(".card").forEach(function (el) { track(el, true); });
  document.querySelectorAll(".tile, .install").forEach(function (el) { track(el, false); });

  /* --- Magnetic buttons --- */
  document.querySelectorAll(".btn, .nav-cta").forEach(function (el) {
    el.addEventListener("pointermove", function (e) {
      var r = el.getBoundingClientRect();
      var dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2);
      el.style.transform = "translate(" + dx * 0.22 + "px," + dy * 0.32 + "px)";
    });
    el.addEventListener("pointerleave", function () { el.style.transform = ""; });
  });
})();
