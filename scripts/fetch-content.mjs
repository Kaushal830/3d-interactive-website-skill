#!/usr/bin/env node
/**
 * fetch-content.mjs: pull page copy from a CMS (or any JSON URL) into
 * src/content/<lang>.json at build time, and fail if keys the site needs are missing.
 *
 *   node scripts/fetch-content.mjs en https://cms.example.com/api/site?lang=en
 *   node scripts/fetch-content.mjs es $CONTENT_URL_ES src/content/es.json
 *
 * Works with anything that can return JSON in the shape of content/en.json:
 * Sanity/Contentful/Strapi (map in a small endpoint or GROQ projection),
 * a Google Sheet via an Apps Script web app, a Notion proxy, or your own API.
 * Put it before the build: "build": "node scripts/fetch-content.mjs en $URL && vite build".
 * Content is baked into the bundle and the prerendered HTML, so it stays crawlable;
 * trigger a rebuild from the CMS webhook when copy changes.
 * Auth: pass a header with CONTENT_TOKEN (sent as Authorization: Bearer ...).
 */
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs'
import { dirname } from 'node:path'

const [, , lang, url, outArg] = process.argv
if (!lang || !url) {
  console.error('usage: node fetch-content.mjs <lang> <url> [out.json]')
  process.exit(1)
}
const out = outArg || `src/content/${lang}.json`
const schemaPath = process.env.CONTENT_SCHEMA || 'src/content/en.json'

const keys = (v, p = '') =>
  Array.isArray(v)
    ? v.length ? keys(v[0], `${p}[]`) : [p]
    : v && typeof v === 'object'
      ? Object.entries(v).flatMap(([k, x]) => keys(x, p ? `${p}.${k}` : k))
      : [p]

const headers = { Accept: 'application/json' }
if (process.env.CONTENT_TOKEN) headers.Authorization = `Bearer ${process.env.CONTENT_TOKEN}`
const res = await fetch(url, { headers })
if (!res.ok) {
  console.error(`fetch failed: ${res.status} ${res.statusText}`)
  process.exit(1)
}
const data = await res.json()

if (existsSync(schemaPath) && schemaPath !== out) {
  const have = new Set(keys(data))
  const missing = keys(JSON.parse(readFileSync(schemaPath, 'utf8'))).filter((k) => !have.has(k))
  if (missing.length) {
    console.error(`content is missing ${missing.length} key(s) the site reads:\n  ${missing.join('\n  ')}`)
    process.exit(1)
  }
}
mkdirSync(dirname(out), { recursive: true })
writeFileSync(out, JSON.stringify(data, null, 2))
console.log(`wrote ${out}`)
