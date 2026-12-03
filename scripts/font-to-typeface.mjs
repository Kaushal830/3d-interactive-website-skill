#!/usr/bin/env node
/**
 * font-to-typeface.mjs: turn a .ttf / .otf / .woff into the three.js "typeface"
 * JSON that <Text3D> (recipes/Extruded3DText.jsx) needs. Use your brand font.
 *
 *   npm i -D opentype.js
 *   node scripts/font-to-typeface.mjs path/to/Brand-Bold.ttf public/fonts/brand-bold.typeface.json [chars]
 *
 * `chars` defaults to printable ASCII (32-126). Add any extra characters you
 * need as a string. woff2 is not supported by opentype.js: convert to woff/ttf first.
 * Check the font's license allows embedding and conversion before you ship it.
 */
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { dirname } from 'node:path'
import opentype from 'opentype.js'

const [, , src, out, extra = ''] = process.argv
if (!src || !out) {
  console.error('usage: node font-to-typeface.mjs <font> <out.json> [extra chars]')
  process.exit(1)
}

const buf = readFileSync(src)
const font = opentype.parse(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength))
const scale = 1000 / font.unitsPerEm
const r = (n) => Math.round(n * scale)

let chars = ''
for (let c = 32; c <= 126; c++) chars += String.fromCharCode(c)
chars += extra

const glyphs = {}
for (const ch of new Set(chars)) {
  const g = font.charToGlyph(ch)
  if (!g || g.index === 0) continue
  const o = []
  for (const c of g.path.commands) {
    // three's FontLoader reads: end point first, then control point(s)
    if (c.type === 'M') o.push('m', r(c.x), r(c.y))
    else if (c.type === 'L') o.push('l', r(c.x), r(c.y))
    else if (c.type === 'Q') o.push('q', r(c.x), r(c.y), r(c.x1), r(c.y1))
    else if (c.type === 'C') o.push('b', r(c.x), r(c.y), r(c.x1), r(c.y1), r(c.x2), r(c.y2))
    else if (c.type === 'Z') o.push('z')
  }
  glyphs[ch] = { ha: r(g.advanceWidth), x_min: r(g.xMin ?? 0), x_max: r(g.xMax ?? 0), o: o.join(' ') }
}

const name = font.names.fontFamily?.en || 'font'
const json = {
  glyphs,
  familyName: name,
  ascender: r(font.ascender),
  descender: r(font.descender),
  underlinePosition: r(font.tables.post?.underlinePosition ?? -100),
  underlineThickness: r(font.tables.post?.underlineThickness ?? 50),
  boundingBox: { yMin: r(font.tables.head.yMin), xMin: r(font.tables.head.xMin), yMax: r(font.tables.head.yMax), xMax: r(font.tables.head.xMax) },
  resolution: 1000,
  original_font_information: {},
}
mkdirSync(dirname(out), { recursive: true })
writeFileSync(out, JSON.stringify(json))
console.log(`${Object.keys(glyphs).length} glyphs from "${name}" -> ${out} (${Math.round(JSON.stringify(json).length / 1024)} KB)`)
