/**
 * presets.js
 * Style presets. A preset is a complete art direction: palette, lighting,
 * hero material per scroll chapter, post-processing and set dressing.
 * Pick ONE per site and pass it to <SceneRig preset>, <ScrollStory preset>,
 * <InteractiveMesh preset> and <ParticleField preset>, and call
 * applyPresetCss(preset) once so the HTML overlay matches.
 *
 *   chrome    dark luxury, liquid metal, ice-blue light (default)
 *   glass     refractive crystal, iridescent edges, cool studio
 *   clay      LIGHT theme, soft matte pastel clay, no bloom, no particles
 *   neon      near-black with magenta/cyan emissive and strong bloom
 *   pedestal  product on a stone plinth, warm gallery spot, satin ceramic
 *
 * `materials[i]` is the hero material at chapter i (4 chapters). To add a
 * preset, copy one and change values; keep every key.
 */

const dark = {
  bg: '#050505', ink: '#e8eaee', muted: 'rgba(232,234,238,0.62)',
  glass: 'rgba(255,255,255,0.04)', line: 'rgba(255,255,255,0.09)', shadow: 'rgba(5,5,5,0.65)',
}

const mat = (o) => ({
  color: '#ffffff', roughness: 0.2, metalness: 0, iridescence: 0,
  emissive: '#000000', emissiveIntensity: 0, transmission: 0, thickness: 0,
  ...o,
})

export const PRESETS = {
  chrome: {
    name: 'chrome',
    css: { ...dark, accent: '#8ab4ff' },
    fog: '#050505', exposure: 1.1, envIntensity: 1,
    lights: {
      ambient: 0.15,
      key: { color: '#ffffff', intensity: 1.4, position: [6, 8, 4] },
      points: [{ color: '#8ab4ff', intensity: 0.6, position: [-6, -2, -4] }],
    },
    bloom: { enabled: true, intensity: 0.55, threshold: 1 },
    fx: { grain: 0.04, chroma: 0 },
    particles: { deep: '#4d73f2', crest: '#a6d9ff', hot: '#fffaeb' },
    stage: 'floor',
    object: { scale: 1, y: 0 },
    base: { clearcoat: 1, clearcoatRoughness: 0.08, iridescenceIOR: 1.3, envMapIntensity: 1.4 },
    materials: [
      mat({ color: '#e8eaee', roughness: 0.12, metalness: 1, iridescence: 0.35 }),
      mat({ color: '#cfd6e6', roughness: 0.1, metalness: 1, iridescence: 0.9 }),
      mat({ color: '#b8c6e0', roughness: 0.04, metalness: 1, iridescence: 1, emissive: '#6f93ff', emissiveIntensity: 0.12 }),
      mat({ color: '#f1e4d3', roughness: 0.14, metalness: 1, iridescence: 0.5, emissive: '#ffb27a', emissiveIntensity: 0.06 }),
    ],
  },

  glass: {
    name: 'glass',
    css: { ...dark, bg: '#06080c', accent: '#9fd0ff' },
    fog: '#06080c', exposure: 1.3, envIntensity: 2.4,
    lights: {
      ambient: 0.1,
      key: { color: '#ffffff', intensity: 1.8, position: [5, 8, 5] },
      points: [
        { color: '#7aa8ff', intensity: 8, position: [-6, 1, -3] },
        { color: '#ffd9b8', intensity: 6, position: [4, -3, -5] },
      ],
    },
    bloom: { enabled: true, intensity: 0.5, threshold: 0.9 },
    fx: { grain: 0.035, chroma: 0.0007 },
    particles: { deep: '#3d5fc4', crest: '#9cc9ff', hot: '#ffffff' },
    stage: 'floor',
    object: { scale: 1, y: 0 },
    base: { clearcoat: 1, clearcoatRoughness: 0.03, iridescenceIOR: 1.4, envMapIntensity: 1.6, ior: 1.5, attenuationColor: '#dbe8ff', attenuationDistance: 4 },
    materials: [
      mat({ color: '#ffffff', roughness: 0.03, iridescence: 0.6, transmission: 1, thickness: 0.9 }),
      mat({ color: '#e6f0ff', roughness: 0.02, iridescence: 1, transmission: 1, thickness: 1.3 }),
      mat({ color: '#d8e8ff', roughness: 0.02, iridescence: 1, transmission: 1, thickness: 1.6, emissive: '#4d7bff', emissiveIntensity: 0.12 }),
      mat({ color: '#fff1e0', roughness: 0.04, iridescence: 0.5, transmission: 1, thickness: 1.4 }),
    ],
  },

  clay: {
    name: 'clay',
    css: {
      bg: '#e9e3da', ink: '#1b1814', muted: 'rgba(27,24,20,0.62)',
      glass: 'rgba(27,24,20,0.04)', line: 'rgba(27,24,20,0.14)', shadow: 'rgba(233,227,218,0.7)', accent: '#c4694a',
    },
    fog: '#e9e3da', exposure: 0.9, envIntensity: 0.6,
    lights: {
      ambient: 0.3,
      key: { color: '#fff4e6', intensity: 1.5, position: [5, 8, 6] },
      points: [{ color: '#cfdcff', intensity: 0.5, position: [-6, 2, 4] }],
    },
    bloom: { enabled: false, intensity: 0, threshold: 1 },
    fx: { grain: 0.06, chroma: 0 },
    particles: null,
    stage: 'floor',
    object: { scale: 1, y: 0 },
    base: { clearcoat: 0, clearcoatRoughness: 0.5, envMapIntensity: 0.9, sheen: 0.7, sheenRoughness: 0.8, sheenColor: '#ffffff' },
    materials: [
      mat({ color: '#d8b9a4', roughness: 0.88 }),
      mat({ color: '#b9c9b4', roughness: 0.88 }),
      mat({ color: '#c7b8d6', roughness: 0.88 }),
      mat({ color: '#e8c9a0', roughness: 0.88 }),
    ],
  },

  neon: {
    name: 'neon',
    css: { ...dark, bg: '#04050a', accent: '#ff2e93' },
    fog: '#04050a', exposure: 1.0, envIntensity: 0.35,
    lights: {
      ambient: 0.05,
      key: { color: '#ffffff', intensity: 0.5, position: [5, 8, 4] },
      points: [
        { color: '#ff2e93', intensity: 40, position: [-4, 1, 2] },
        { color: '#19d3ff', intensity: 40, position: [4, -1, 2] },
      ],
    },
    bloom: { enabled: true, intensity: 1.15, threshold: 0.55 },
    fx: { grain: 0.05, chroma: 0.0012 },
    particles: { deep: '#ff2e93', crest: '#8a5bff', hot: '#19d3ff' },
    stage: 'floor',
    object: { scale: 1, y: 0 },
    base: { clearcoat: 0.6, clearcoatRoughness: 0.15, envMapIntensity: 0.6 },
    materials: [
      mat({ color: '#0a0c12', roughness: 0.22, metalness: 0.9, emissive: '#ff2e93', emissiveIntensity: 0.5 }),
      mat({ color: '#0a0c12', roughness: 0.2, metalness: 0.9, emissive: '#19d3ff', emissiveIntensity: 0.45 }),
      mat({ color: '#0a0c12', roughness: 0.18, metalness: 0.9, emissive: '#8a5bff', emissiveIntensity: 0.4 }),
      mat({ color: '#0a0c12', roughness: 0.22, metalness: 0.9, emissive: '#ff2e93', emissiveIntensity: 0.55 }),
    ],
  },

  pedestal: {
    name: 'pedestal',
    css: { ...dark, bg: '#0d0b0a', ink: '#efe8df', muted: 'rgba(239,232,223,0.6)', accent: '#e0b98a', shadow: 'rgba(13,11,10,0.7)' },
    fog: '#0d0b0a', exposure: 1.05, envIntensity: 0.7,
    lights: {
      ambient: 0.12,
      key: { color: '#ffe3c2', intensity: 2.2, position: [3, 9, 4] },
      points: [{ color: '#9db8ff', intensity: 0.5, position: [-6, 0, -3] }],
    },
    bloom: { enabled: true, intensity: 0.35, threshold: 1 },
    fx: { grain: 0.05, chroma: 0 },
    particles: null,
    stage: 'pedestal',
    object: { scale: 0.62, y: -0.02 },
    base: { clearcoat: 0.8, clearcoatRoughness: 0.12, envMapIntensity: 1.0 },
    materials: [
      mat({ color: '#f2ece4', roughness: 0.32, metalness: 0.05 }),
      mat({ color: '#e8d5c0', roughness: 0.3, metalness: 0.05 }),
      mat({ color: '#d9c0a5', roughness: 0.28, metalness: 0.05 }),
      mat({ color: '#f2ece4', roughness: 0.32, metalness: 0.05 }),
    ],
  },
}

export const DEFAULT_PRESET = PRESETS.chrome

/** Write the preset's palette to CSS variables so the HTML overlay matches the scene. */
export function applyPresetCss(preset = DEFAULT_PRESET) {
  const root = document.documentElement
  root.style.setProperty('--grain', String(preset.fx.grain))
  Object.entries(preset.css).forEach(([k, v]) => root.style.setProperty(`--${k}`, v))
  document.body.style.background = preset.css.bg
  root.style.background = preset.css.bg
}

/** Dev convenience: ?preset=glass in the URL picks a preset. Remove for production. */
export function presetFromUrl() {
  const name = new URLSearchParams(window.location.search).get('preset')
  return PRESETS[name] || DEFAULT_PRESET
}
