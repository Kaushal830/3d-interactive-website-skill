/* Small floating chrome shards, distributed down the whole page.
   The earlier design had one large liquid sculpture; this replaces it with
   many small faceted pieces that drift quietly in the margins, so the type
   stays the subject. Canvas 2D — no model, no texture, no dependency.
   Shards live in the side gutters (and, on wide screens, a few tiny ones
   further in at low opacity) so they never sit over text. Gentle float,
   slight pointer and scroll parallax. Static under reduced motion. */
(function () {
  "use strict";
  var canvas = document.getElementById("shards");
  if (!canvas || !canvas.getContext) return;
  var ctx = canvas.getContext("2d");
  if (!ctx) return;

  var reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var W = 0, H = 0, DPR = 1;
  var pointerX = 0, pointerY = 0, targetPX = 0, targetPY = 0;
  var scrollY = window.scrollY || 0;

  /* Deterministic pseudo-random so the composition is composed, not noisy. */
  var seed = 20261220;
  function rand() {
    seed = (seed * 1103515245 + 12345) % 2147483648;
    return seed / 2147483648;
  }

  var TINTS = [
    { hi: "#dfeef8", mid: "#5d7d94", lo: "#141d26" },  /* ice chrome */
    { hi: "#f7ead0", mid: "#9a7c46", lo: "#241b0e" },  /* gold */
    { hi: "#dcf4fa", mid: "#4d8296", lo: "#10222a" },  /* cyan */
    { hi: "#f2f3f5", mid: "#7c8087", lo: "#1c1e22" }   /* plain silver */
  ];

  var shards = [];
  function buildShards() {
    seed = 20261220;
    shards = [];
    var mobile = W < 760;
    var count = mobile ? 14 : 28;
    for (var i = 0; i < count; i++) {
      /* x: mostly in the gutters; a few small ones further in on desktop */
      var side = rand() < 0.5 ? 0 : 1;
      var gutter = mobile ? 0.055 : 0.13;
      var inner = false; /* never over text */
      var fx;
      if (inner) fx = 0.22 + rand() * 0.56;
      else fx = side === 0 ? rand() * gutter : 1 - rand() * gutter;
      var size = 6 + rand() * (mobile ? 8 : 15);
      /* irregular convex shard outline, 5-7 points */
      var pts = [], n = 5 + Math.floor(rand() * 3);
      for (var j = 0; j < n; j++) {
        var a = (j / n) * Math.PI * 2;
        var r = 0.55 + rand() * 0.45;
        pts.push([Math.cos(a) * r, Math.sin(a) * r * (0.7 + rand() * 0.5)]);
      }
      shards.push({
        fx: fx,
        fy: rand(),                       /* position in page-height space */
        size: size,
        pts: pts,
        tint: TINTS[Math.floor(rand() * TINTS.length)],
        alpha: 0.6 + rand() * 0.35,
        depth: 0.3 + rand() * 0.7,        /* parallax factor */
        phase: rand() * Math.PI * 2,
        drift: 5 + rand() * 9,            /* float amplitude, px */
        speed: 0.25 + rand() * 0.4,
        rot: rand() * Math.PI * 2,
        rotSpeed: (rand() - 0.5) * 0.12
      });
    }
  }

  function resize() {
    DPR = Math.min(2, window.devicePixelRatio || 1);
    W = window.innerWidth; H = window.innerHeight;
    canvas.width = Math.round(W * DPR);
    canvas.height = Math.round(H * DPR);
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    buildShards();
    if (reduced) draw(0);
  }

  function pageHeight() {
    return Math.max(H, document.documentElement.scrollHeight);
  }

  function drawShard(s, x, y, rot) {
    var g = ctx.createLinearGradient(x - s.size, y - s.size, x + s.size, y + s.size);
    g.addColorStop(0, s.tint.hi);
    g.addColorStop(0.28, s.tint.mid);
    g.addColorStop(0.62, s.tint.lo);
    g.addColorStop(1, "#0a0e13");
    ctx.save();
    ctx.globalAlpha = s.alpha;
    ctx.translate(x, y);
    ctx.rotate(rot);
    ctx.beginPath();
    for (var i = 0; i < s.pts.length; i++) {
      var px = s.pts[i][0] * s.size, py = s.pts[i][1] * s.size;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fillStyle = g;
    ctx.fill();
    /* one bright facet edge — the chrome glint */
    ctx.beginPath();
    ctx.moveTo(s.pts[0][0] * s.size, s.pts[0][1] * s.size);
    ctx.lineTo(s.pts[1][0] * s.size, s.pts[1][1] * s.size);
    ctx.lineTo(0, 0);
    ctx.closePath();
    ctx.globalAlpha = s.alpha * 0.55;
    ctx.fillStyle = "#ffffff";
    ctx.fill();
    ctx.restore();
  }

  function draw(t) {
    ctx.clearRect(0, 0, W, H);
    var ph = pageHeight();
    pointerX += (targetPX - pointerX) * 0.04;
    pointerY += (targetPY - pointerY) * 0.04;
    for (var i = 0; i < shards.length; i++) {
      var s = shards[i];
      /* shard's place on the page, brought into viewport space with a
         depth-scaled scroll offset so pieces drift past at different rates */
      var pageY = s.fy * ph;
      var y = pageY - scrollY * (0.55 + s.depth * 0.45);
      /* wrap into a band around the viewport so every section has pieces */
      var band = H * 1.6;
      y = ((y % band) + band) % band - H * 0.3;
      var floatY = reduced ? 0 : Math.sin(t * 0.001 * s.speed + s.phase) * s.drift;
      var floatX = reduced ? 0 : Math.cos(t * 0.0008 * s.speed + s.phase) * s.drift * 0.6;
      var x = s.fx * W + floatX + pointerX * 14 * s.depth;
      var yy = y + floatY + pointerY * 10 * s.depth;
      var rot = s.rot + (reduced ? 0 : t * 0.001 * s.rotSpeed);
      drawShard(s, x, yy, rot);
    }
  }

  var raf = 0;
  function loop(t) {
    draw(t);
    raf = requestAnimationFrame(loop);
  }

  window.addEventListener("resize", resize);
  window.addEventListener("scroll", function () {
    scrollY = window.scrollY || 0;
    if (reduced) draw(0);
  }, { passive: true });
  if (!reduced && window.matchMedia("(pointer: fine)").matches) {
    window.addEventListener("pointermove", function (e) {
      targetPX = e.clientX / Math.max(1, W) - 0.5;
      targetPY = e.clientY / Math.max(1, H) - 0.5;
    }, { passive: true });
  }
  document.addEventListener("visibilitychange", function () {
    if (reduced) return;
    if (document.hidden) { cancelAnimationFrame(raf); raf = 0; }
    else if (!raf) raf = requestAnimationFrame(loop);
  });

  resize();
  if (reduced) draw(0);
  else raf = requestAnimationFrame(loop);
})();
