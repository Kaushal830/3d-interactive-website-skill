#!/usr/bin/env node
/* Zero-dependency production build for the landing site.
   Output: dist/ — plain static files for GitHub Pages.
   BASE_PATH defaults to the project-site root; override for other hosts
   (e.g. BASE_PATH=/ for a custom domain). All asset URLs are BASE_URL-safe. */
import { readFileSync, writeFileSync, mkdirSync, rmSync, cpSync, statSync } from "node:fs";
import { createHash } from "node:crypto";
import { gzipSync } from "node:zlib";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = dirname(fileURLToPath(import.meta.url));
const base = (process.env.BASE_PATH || "/3d-interactive-website-skill/").replace(/\/?$/, "/");
const dist = join(root, "dist");

const hash = (buf) => createHash("sha256").update(buf).digest("hex").slice(0, 10);
const css = readFileSync(join(root, "src/styles.css"));
const js = Buffer.concat([
  readFileSync(join(root, "src/scene.js")),
  Buffer.from("\n"),
  readFileSync(join(root, "src/main.js")),
]);
const cssName = `assets/styles.${hash(css)}.css`;
const jsName = `assets/app.${hash(js)}.js`;

let html = readFileSync(join(root, "index.html"), "utf8");
html = html
  .replace('href="src/styles.css"', `href="${base}${cssName}"`)
  .replace('href="favicon.svg"', `href="${base}favicon.svg"`)
  .replace(
    '<script src="src/scene.js" defer></script>\n<script src="src/main.js" defer></script>',
    `<script src="${base}${jsName}" defer></script>`
  );
if (html.includes("src/scene.js") || html.includes("src/styles.css")) {
  throw new Error("build: unrewritten asset reference left in index.html");
}

rmSync(dist, { recursive: true, force: true });
mkdirSync(join(dist, "assets"), { recursive: true });
writeFileSync(join(dist, "index.html"), html);
writeFileSync(join(dist, cssName), css);
writeFileSync(join(dist, jsName), js);
cpSync(join(root, "public"), dist, { recursive: true });
writeFileSync(join(dist, ".nojekyll"), "");

const kb = (n) => (n / 1024).toFixed(1) + " KB";
for (const f of ["index.html", cssName, jsName]) {
  const buf = readFileSync(join(dist, f));
  console.log(`${f}  ${kb(statSync(join(dist, f)).size)}  (gzip ${kb(gzipSync(buf).length)})`);
}
console.log(`base: ${base}`);
console.log("build ok -> dist/");
