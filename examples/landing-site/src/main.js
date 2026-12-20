/* Install tabs + copy button. Nothing else — the page is meant to be quiet. */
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
    codex: {
      note: "Uses the AGENTS.md convention. Not yet run inside Codex — stated plainly, like everything else here.",
      lines: [
        "git clone https://github.com/Kaushal830/3d-interactive-website-skill .skills/3d-interactive-website",
        "echo \"For any 3D website task, read .skills/3d-interactive-website/SKILL.md first and follow its workflow.\" >> AGENTS.md",
        "codex \"Build a 3D landing page for <your brand>\""
      ]
    },
    cursor: {
      note: "Uses the AGENTS.md convention. Not yet run inside Cursor — stated plainly, like everything else here.",
      lines: [
        "git clone https://github.com/Kaushal830/3d-interactive-website-skill .skills/3d-interactive-website",
        "echo \"For any 3D website task, read .skills/3d-interactive-website/SKILL.md first and follow its workflow.\" >> AGENTS.md",
        "# then ask the agent to build your site"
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
      var cls = line.charAt(0) === "#" ? "cm" : "";
      return '<span class="' + cls + '">' + esc(line) + "</span>";
    }).join("");
    noteEl.textContent = INSTALL[key].note;
  }
  tabs.forEach(function (t) {
    t.addEventListener("click", function () { render(t.getAttribute("data-tab")); });
  });
  render("claude");

  function feedback(ok) {
    copyLabel.textContent = ok ? "Copied" : "Copy failed — select the text";
    window.clearTimeout(resetTimer);
    resetTimer = window.setTimeout(function () { copyLabel.textContent = "Copy"; }, 2200);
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
})();
