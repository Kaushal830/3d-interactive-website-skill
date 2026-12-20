#!/usr/bin/env node
/**
 * check-demo-sync.mjs — every demo duplicates references/, recipes/ and ui/.
 * This check fails if any duplicated file drifts from its source, so a fix
 * applied in one place can never silently miss the other.
 *
 *   node scripts/check-demo-sync.mjs           # check only (CI)
 *   node scripts/check-demo-sync.mjs --write   # copy sources over the demo
 *
 * One intentional exception: each demo's ScrollStory.jsx carries its own
 * CHAPTERS camera/object poses. Only that block may differ; everything
 * after it must match references/ScrollStory.jsx exactly.
 */
import { cpSync, existsSync, readdirSync, readFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const WRITE = process.argv.includes('--write')
const DEMOS = ['halo-demo', 'ambre-demo', 'pulse-demo'].filter((d) =>
  existsSync(join(ROOT, 'examples', d))
)
const PAIRS = DEMOS.flatMap((d) => [
  ['references', `examples/${d}/src/components/3d`],
  ['recipes', `examples/${d}/src/components/3d/recipes`],
  ['ui', `examples/${d}/src/components/ui`],
])
const CHAPTERS_EXCEPTION = 'ScrollStory.jsx'

function* walk(dir, base = dir) {
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    const p = join(dir, e.name)
    if (e.isDirectory()) yield* walk(p, base)
    else yield p.slice(base.length + 1)
  }
}
const stripChapters = (s) => s.replace(/export const CHAPTERS = \[[\s\S]*?\n\]\n/, 'export const CHAPTERS = [/* per-site poses */]\n')

let drift = 0
for (const [srcRel, dstRel] of PAIRS) {
  const src = join(ROOT, srcRel)
  const dst = join(ROOT, dstRel)
  for (const rel of walk(src)) {
    const a = join(src, rel)
    const b = join(dst, rel)
    if (!existsSync(b)) {
      if (rel.startsWith('optional/')) continue // physics recipe is opt-in (--physics)
      console.error(`MISSING in demo: ${dstRel}/${rel}`)
      drift++
      if (WRITE) cpSync(a, b)
      continue
    }
    let ta = readFileSync(a, 'utf8')
    let tb = readFileSync(b, 'utf8')
    if (rel === CHAPTERS_EXCEPTION) { ta = stripChapters(ta); tb = stripChapters(tb) }
    if (ta !== tb) {
      console.error(`DRIFT: ${srcRel}/${rel} != ${dstRel}/${rel}`)
      drift++
      if (WRITE && rel !== CHAPTERS_EXCEPTION) cpSync(a, b)
      if (WRITE && rel === CHAPTERS_EXCEPTION) {
        // Keep HALO poses, take everything else from the source.
        const demo = readFileSync(b, 'utf8')
        const poses = demo.match(/export const CHAPTERS = \[[\s\S]*?\n\]\n/)[0]
        const merged = readFileSync(a, 'utf8').replace(/export const CHAPTERS = \[[\s\S]*?\n\]\n/, poses)
        cpSync(a, b)
        const { writeFileSync } = await import('node:fs')
        writeFileSync(b, merged)
      }
    }
  }
}
if (drift && !WRITE) {
  console.error(`\n${drift} drifted file(s). Run: node scripts/check-demo-sync.mjs --write`)
  process.exit(1)
}
console.log(drift ? `Synced ${drift} file(s) into the demos.` : `Demo sync OK: no drift (${DEMOS.join(', ')}).`)
