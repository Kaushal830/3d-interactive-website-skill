#!/usr/bin/env node
/* Local preview: serves dist/ under the Pages base path so asset URLs
   behave exactly as they will on GitHub Pages. */
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { dirname, extname, join, normalize } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "dist");
const base = (process.env.BASE_PATH || "/3d-interactive-website-skill/").replace(/\/?$/, "/");
const port = Number(process.env.PORT || 4173);
const types = {
  ".html": "text/html; charset=utf-8", ".css": "text/css", ".js": "text/javascript",
  ".svg": "image/svg+xml", ".png": "image/png", ".xml": "application/xml",
  ".txt": "text/plain; charset=utf-8", ".webp": "image/webp",
};
createServer(async (req, res) => {
  let path = decodeURIComponent(new URL(req.url, "http://x").pathname);
  if (path === base.slice(0, -1)) path = base;
  if (!path.startsWith(base)) { res.writeHead(404).end("outside base path"); return; }
  path = path.slice(base.length) || "index.html";
  if (path.endsWith("/")) path += "index.html";
  const file = normalize(join(root, path));
  if (!file.startsWith(root)) { res.writeHead(403).end(); return; }
  try {
    const body = await readFile(file);
    res.writeHead(200, { "content-type": types[extname(file)] || "application/octet-stream" });
    res.end(body);
  } catch { res.writeHead(404).end("not found"); }
}).listen(port, () => console.log(`preview: http://localhost:${port}${base}`));
