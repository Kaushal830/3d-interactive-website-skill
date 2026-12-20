#!/usr/bin/env node
/**
 * create-site.mjs — one-command scaffolder for the 3d-interactive-website skill.
 *
 *   node scripts/create-site.mjs <target-dir> [--skip-install] [--skip-build]
 *                                               [--physics] [--router] [--product]
 *
 * Creates a Vite + React + Tailwind project with PINNED dependency versions
 * (the exact set this kit was verified against), copies every kit file to its
 * correct destination, and runs the production build. No guessing copy
 * destinations, no unpinned installs drifting under you.
 *
 * Layout produced:
 *   index.html                  (from templates/index.html)
 *   vite.config.js              (react + tailwind plugins wired)
 *   package.json                (pinned versions, exact)
 *   public/favicon.svg          public/poster.svg (starter fallback poster)
 *   public/assets/hero-sculpture.glb   (sample model — replace with yours)
 *   public/fonts/               (typeface for Extruded3DText)
 *   src/main.jsx  src/FullPage.jsx  src/RecipeLab.jsx  src/App.jsx
 *   src/MultiPage.jsx  src/index.css  src/content/{en,es}.json
 *   src/components/3d/          (references/*)
 *   src/components/3d/recipes/  (recipes/*.jsx; optional/ only with --physics)
 *   src/components/ui/          (ui/*)
 */
import { cpSync, existsSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { execFileSync } from 'node:child_process'

const SKILL = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const args = process.argv.slice(2)
const flags = new Set(args.filter((a) => a.startsWith('--')))
const targetArg = args.find((a) => !a.startsWith('--'))
if (!targetArg) {
  console.error('Usage: node scripts/create-site.mjs <target-dir> [--skip-install] [--skip-build] [--physics] [--router] [--product]')
  process.exit(2)
}
const target = resolve(targetArg)
if (existsSync(target) && readdirSync(target).length > 0) {
  console.error(`Refusing to scaffold into non-empty directory: ${target}`)
  process.exit(2)
}

// Pinned exact versions — verified clean-room build, 20 Dec 2026.
// Bump deliberately, then re-run the clean-room test; never float these.
export const PINNED = {
  dependencies: {
    '@react-three/drei': '10.7.9',
    '@react-three/fiber': '9.8.2',
    '@react-three/postprocessing': '3.2.2',
    gsap: '3.15.1',
    lenis: '1.3.32',
    postprocessing: '6.39.6',
    react: '19.3.1',
    'react-dom': '19.3.1',
    three: '0.187.0',
  },
  devDependencies: {
    '@tailwindcss/vite': '4.3.5',
    '@vitejs/plugin-react': '6.3.0',
    tailwindcss: '4.3.5',
    vite: '8.4.4',
  },
  optional: {
    '@react-three/rapier': '2.2.0', // --physics
    'react-router-dom': '7.12.0', // --router (MultiPage template)
  },
}

const pkg = {
  name: 'site',
  private: true,
  version: '0.0.0',
  type: 'module',
  scripts: { dev: 'vite', build: 'vite build', preview: 'vite preview' },
  dependencies: { ...PINNED.dependencies },
  devDependencies: { ...PINNED.devDependencies },
}
if (flags.has('--physics')) pkg.dependencies['@react-three/rapier'] = PINNED.optional['@react-three/rapier']
if (flags.has('--router')) pkg.dependencies['react-router-dom'] = PINNED.optional['react-router-dom']

const copy = (from, to) => {
  mkdirSync(dirname(join(target, to)), { recursive: true })
  cpSync(join(SKILL, from), join(target, to), { recursive: true })
}
const copyDirFiles = (fromDir, toDir, filter = () => true) => {
  mkdirSync(join(target, toDir), { recursive: true })
  for (const name of readdirSync(join(SKILL, fromDir))) {
    if (filter(name)) cpSync(join(SKILL, fromDir, name), join(target, toDir, name), { recursive: true })
  }
}

mkdirSync(target, { recursive: true })
writeFileSync(join(target, 'package.json'), JSON.stringify(pkg, null, 2) + '\n')
writeFileSync(
  join(target, 'vite.config.js'),
  `import react from '@vitejs/plugin-react'\nimport tailwindcss from '@tailwindcss/vite'\nimport { defineConfig } from 'vite'\nimport { fileURLToPath } from 'node:url'\n\nexport default defineConfig({\n  base: process.env.VITE_BASE || '/',\n  plugins: [react(), tailwindcss()],\n  resolve: {\n    alias: [{ find: /^three$/, replacement: fileURLToPath(new URL('./src/components/3d/three-compat.js', import.meta.url)) }],\n  },\n})\n`
)
writeFileSync(join(target, '.gitignore'), 'node_modules\ndist\nverify-out\n')

copy('templates/index.html', 'index.html')
copy('templates/favicon.svg', 'public/favicon.svg')
copy('assets/poster.svg', 'public/poster.svg')
// Optional photographic poster (binary; may be absent in some checkouts).
if (existsSync(join(SKILL, 'assets/poster.webp'))) copy('assets/poster.webp', 'public/poster.webp')
copy('assets/hero-sculpture.glb', 'public/assets/hero-sculpture.glb')
copy('assets/fonts', 'public/fonts')
copy('templates/index.css', 'src/index.css')
copy('templates/main.jsx', 'src/main.jsx')
copy('templates/FullPage.jsx', 'src/FullPage.jsx')
copy('templates/ProductLanding.jsx', 'src/ProductLanding.jsx')
if (flags.has('--product')) {
  // Vertical template: product landing (pricing + specs) as the home page.
  writeFileSync(
    join(target, 'src/main.jsx'),
    `import { StrictMode } from 'react'\nimport { createRoot } from 'react-dom/client'\nimport './index.css'\nimport ProductLanding from './ProductLanding.jsx'\n\ncreateRoot(document.getElementById('root')).render(\n  <StrictMode>\n    <ProductLanding />\n  </StrictMode>\n)\n`
  )
}
copy('templates/RecipeLab.jsx', 'src/RecipeLab.jsx')
copy('templates/App.jsx', 'src/App.jsx')
copy('templates/MultiPage.jsx', 'src/MultiPage.jsx')
copy('templates/content', 'src/content')
copyDirFiles('references', 'src/components/3d')
copyDirFiles('recipes', 'src/components/3d/recipes', (n) => n.endsWith('.jsx'))
if (flags.has('--physics')) copy('recipes/optional', 'src/components/3d/recipes/optional')
copyDirFiles('ui', 'src/components/ui')

console.log(`Scaffolded ${target}`)
const run = (cmd, cmdArgs) => execFileSync(cmd, cmdArgs, { cwd: target, stdio: 'inherit' })
if (!flags.has('--skip-install')) {
  console.log('Installing pinned dependencies...')
  run(process.platform === 'win32' ? 'npm.cmd' : 'npm', ['install', '--no-audit', '--no-fund'])
}
if (!flags.has('--skip-build') && !flags.has('--skip-install')) {
  console.log('Building...')
  run(process.platform === 'win32' ? 'npm.cmd' : 'npm', ['run', 'build'])
}
console.log('Done. Next: replace ALL copy in src/content/*.json, swap public/assets/hero-sculpture.glb for a real model, then verify (SKILL.md step 8).')
