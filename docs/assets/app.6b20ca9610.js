/* Code-generated chrome sculpture: a raymarched torus + orbiting sphere,
   blended with a smooth-minimum. No model file, no texture, no CDN.
   Falls back to the CSS poster when WebGL is unavailable, and renders a
   single static frame under prefers-reduced-motion. */
(function () {
  "use strict";
  var canvas = document.getElementById("scene");
  var gl = null;
  try {
    gl = canvas.getContext("webgl", { alpha: true, antialias: false, depth: false }) ||
         canvas.getContext("experimental-webgl", { alpha: true });
  } catch (e) { gl = null; }
  if (!gl) { document.body.classList.add("no-webgl"); return; }

  var VERT = "attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}";
  var FRAG = [
    "precision highp float;",
    "uniform vec2 uRes; uniform float uTime; uniform float uProg;",
    "uniform vec2 uPtr; uniform vec2 uOff; uniform float uScale;",
    "mat3 rotY(float a){float c=cos(a),s=sin(a);return mat3(c,0.,-s,0.,1.,0.,s,0.,c);}",
    "mat3 rotX(float a){float c=cos(a),s=sin(a);return mat3(1.,0.,0.,0.,c,s,0.,-s,c);}",
    "float smin(float a,float b,float k){float h=clamp(.5+.5*(b-a)/k,0.,1.);",
    "  return mix(b,a,h)-k*h*(1.-h);}",
    "float map(vec3 p){",
    "  float tw = uProg*2.4;",
    "  vec3 q = rotY(uTime*.22 + tw) * rotX(.55 + sin(uTime*.13)*.18 + uProg*.9) * p;",
    "  float ang = atan(q.y, q.x);",
    "  float tube = .34 + .085*sin(ang*3. + uTime*.4);",
    "  vec2 t = vec2(length(q.xy) - .86, q.z);",
    "  float torus = length(t) - tube;",
    "  vec3 sp = q - vec3(cos(uTime*.5)*1.25, sin(uTime*.5)*.8, .35*sin(uTime*.33));",
    "  float orb = length(sp) - .30;",
    "  float core = length(q) - (.30 + .05*sin(uTime*.8));",
    "  return smin(smin(torus, orb, .42), core, .30);",
    "}",
    "vec3 normal(vec3 p){",
    "  vec2 e = vec2(.0016, -.0016);",
    "  return normalize(e.xyy*map(p+e.xyy) + e.yyx*map(p+e.yyx) +",
    "                   e.yxy*map(p+e.yxy) + e.xxx*map(p+e.xxx));",
    "}",
    "vec3 env(vec3 d){",
    "  float h = d.y*.5 + .5;",
    "  vec3 col = mix(vec3(.015,.02,.03), vec3(.34,.46,.58), pow(h,1.6));",
    "  col += vec3(.95,.98,1.) * pow(max(0., 1.-abs(d.y-.42)*3.2), 6.) * .9;",
    "  col += vec3(.55,.75,.95) * pow(max(0., dot(d, normalize(vec3(-.6,.25,.75)))), 8.) * .8;",
    "  col += vec3(.98,.82,.55) * pow(max(0., dot(d, normalize(vec3(.75,-.35,.5)))), 10.) * .55;",
    "  float stripes = smoothstep(.92,1., sin(d.x*14. + d.y*4.)*.5+.5);",
    "  col += vec3(.8,.9,1.) * stripes * .18;",
    "  return col;",
    "}",
    "void main(){",
    "  vec2 uv = (gl_FragCoord.xy*2. - uRes) / min(uRes.x, uRes.y);",
    "  vec2 suv = (uv - uOff) / uScale;",
    "  float glow = exp(-dot(suv,suv)*1.15);",
    "  vec3 ro = vec3(uPtr.x*.35, uPtr.y*.25, 4.4);",
    "  vec3 rd = normalize(vec3(suv, -2.1));",
    "  float t = 0.; float hit = 0.;",
    "  if(dot(suv,suv) < 3.4) for(int i=0;i<56;i++){",
    "    vec3 p = ro + rd*t;",
    "    float d = map(p);",
    "    if(d < .0012){ hit = 1.; break; }",
    "    t += d*.82;",
    "    if(t > 9.) break;",
    "  }",
    "  vec3 col = vec3(.35,.55,.75) * glow * .16;",
    "  float alpha = glow * .5;",
    "  if(hit > .5){",
    "    vec3 p = ro + rd*t;",
    "    vec3 n = normal(p);",
    "    vec3 r = reflect(rd, n);",
    "    float fres = pow(1. - max(0., dot(-rd, n)), 3.);",
    "    vec3 tint = mix(vec3(1.), vec3(.82,.93,1.05), clamp(uProg,0.,1.));",
    "    col = env(r) * tint * 1.25;",
    "    col += vec3(.65,.85,1.) * fres * .85;",
    "    vec3 ld = normalize(vec3(-.55,.8,.65));",
    "    col += vec3(1.) * pow(max(0., dot(r, ld)), 90.) * 1.4;",
    "    col = col / (col + .72) * 1.55;",
    "    alpha = 1.;",
    "  }",
    "  gl_FragColor = vec4(col, alpha);",
    "}"
  ].join("\n");

  function shader(type, src) {
    var s = gl.createShader(type);
    gl.shaderSource(s, src); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) return null;
    return s;
  }
  var vs = shader(gl.VERTEX_SHADER, VERT), fs = shader(gl.FRAGMENT_SHADER, FRAG);
  if (!vs || !fs) { document.body.classList.add("no-webgl"); return; }
  var prog = gl.createProgram();
  gl.attachShader(prog, vs); gl.attachShader(prog, fs); gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
    document.body.classList.add("no-webgl"); return;
  }
  gl.useProgram(prog);
  var buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1, 3,-1, -1,3]), gl.STATIC_DRAW);
  var loc = gl.getAttribLocation(prog, "p");
  gl.enableVertexAttribArray(loc);
  gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  var U = {};
  ["uRes","uTime","uProg","uPtr","uOff","uScale"].forEach(function (n) {
    U[n] = gl.getUniformLocation(prog, n);
  });

  var reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var ptr = { x: 0, y: 0 }, ptrT = { x: 0, y: 0 };
  var progCur = 0, start = performance.now(), raf = 0, running = false;

  function resize() {
    var dpr = Math.min(window.devicePixelRatio || 1, 1) * (window.innerWidth < 760 ? 0.8 : 0.85);
    canvas.width = Math.round(window.innerWidth * dpr);
    canvas.height = Math.round(window.innerHeight * dpr);
    gl.viewport(0, 0, canvas.width, canvas.height);
    if (reduced) frame(performance.now());
  }
  function frame(now) {
    var t = reduced ? 2.4 : (now - start) / 1000;
    ptr.x += (ptrT.x - ptr.x) * 0.045;
    ptr.y += (ptrT.y - ptr.y) * 0.045;
    var target = window.__scrollProgress || 0;
    progCur += (target - progCur) * 0.06;
    var aspect = window.innerWidth / Math.max(1, window.innerHeight);
    var mobile = window.innerWidth < 900;
    gl.uniform2f(U.uRes, canvas.width, canvas.height);
    gl.uniform1f(U.uTime, t);
    gl.uniform1f(U.uProg, progCur);
    gl.uniform2f(U.uPtr, ptr.x, ptr.y);
    if (mobile) gl.uniform2f(U.uOff, 0.78, 1.52);
    else gl.uniform2f(U.uOff, 0.92, 0.08);
    gl.uniform1f(U.uScale, mobile ? 0.52 : 0.92);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    if (running && !reduced) raf = requestAnimationFrame(frame);
  }
  window.addEventListener("resize", resize);
  window.addEventListener("pointermove", function (e) {
    ptrT.x = (e.clientX / window.innerWidth) * 2 - 1;
    ptrT.y = -((e.clientY / window.innerHeight) * 2 - 1);
  }, { passive: true });
  document.addEventListener("visibilitychange", function () {
    if (document.hidden) { running = false; cancelAnimationFrame(raf); }
    else if (!reduced && !running) { running = true; raf = requestAnimationFrame(frame); }
  });
  resize();
  if (reduced) { frame(performance.now()); }
  else { running = true; raf = requestAnimationFrame(frame); }
})();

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
    codeEl.innerHTML = INSTALL[key].lines.map(function (line) {
      return line.charAt(0) === "#" ? '<span class="cm">' + esc(line) + "</span>" : esc(line);
    }).join("\n");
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

  /* Scroll progress (0..1) drives the sculpture's chapter pose. */
  function onScroll() {
    var max = document.documentElement.scrollHeight - window.innerHeight;
    window.__scrollProgress = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
  }
  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", onScroll);
  onScroll();
})();
