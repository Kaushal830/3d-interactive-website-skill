/**
 * Sound.js
 * Synthesized sound design with WebAudio: no audio files, nothing to load,
 * nothing to license. Ambient pad per preset mood, UI tick/click, and a
 * whoosh for chapter and page changes.
 *
 * Rules baked in:
 *  - OFF by default. Browsers block autoplay anyway and visitors hate surprise
 *    audio. Sound starts only from a user gesture (ui/SoundToggle.jsx).
 *  - The choice is remembered (localStorage) but still needs one gesture to start.
 *  - Suspends when the tab is hidden.
 *
 *   sound.enable() / sound.disable() / sound.toggle()
 *   sound.setMood('neon')      pad character, from the preset name
 *   sound.setChapter(2)        opens the pad filter as the story advances
 *   sound.tick() sound.click() sound.whoosh()
 *   sound.level()              0..1 RMS of what is playing (for tests/visuals)
 *   sound.subscribe(fn)        for useSyncExternalStore
 */

const MOODS = {
  chrome: { root: 55, notes: [1, 1.5, 2.01], type: 'sine', cutoff: 520 },
  glass: { root: 65.41, notes: [1, 1.25, 1.5], type: 'sine', cutoff: 700 },
  clay: { root: 98, notes: [1, 1.25, 1.5], type: 'triangle', cutoff: 900 },
  neon: { root: 49, notes: [1, 1.5, 2], type: 'sawtooth', cutoff: 420 },
  pedestal: { root: 73.42, notes: [1, 1.2, 1.5], type: 'triangle', cutoff: 600 },
}

let ctx = null
let master = null
let analyser = null
let noise = null
let pad = null
let mood = MOODS.chrome
let chapter = 0
let enabled = false
const listeners = new Set()
const emit = () => listeners.forEach((l) => l())
const store = {
  get: () => {
    try { return localStorage.getItem('sound') === 'on' } catch { return false }
  },
  set: (on) => {
    try { localStorage.setItem('sound', on ? 'on' : 'off') } catch { /* private mode */ }
  },
}

function init() {
  if (ctx) return
  const AC = window.AudioContext || window.webkitAudioContext
  ctx = new AC()
  master = ctx.createGain()
  master.gain.value = 0
  analyser = ctx.createAnalyser()
  analyser.fftSize = 16384 // ~0.37 s window: stable RMS even when the main thread is busy
  master.connect(analyser)
  analyser.connect(ctx.destination)
  const len = ctx.sampleRate
  noise = ctx.createBuffer(1, len, ctx.sampleRate)
  const d = noise.getChannelData(0)
  for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1
}

function startPad() {
  stopPad()
  const out = ctx.createGain()
  out.gain.value = 0
  const filter = ctx.createBiquadFilter()
  filter.type = 'lowpass'
  filter.frequency.value = mood.cutoff * (1 + chapter * 0.25)
  filter.Q.value = 0.8
  const lfo = ctx.createOscillator()
  const lfoGain = ctx.createGain()
  lfo.frequency.value = 0.07
  lfoGain.gain.value = mood.cutoff * 0.35
  lfo.connect(lfoGain).connect(filter.frequency)
  const oscs = mood.notes.map((n, i) => {
    const o = ctx.createOscillator()
    o.type = mood.type
    o.frequency.value = mood.root * n
    o.detune.value = (i - 1) * 6
    const g = ctx.createGain()
    g.gain.value = 0.11
    o.connect(g).connect(filter)
    o.start()
    return o
  })
  lfo.start()
  filter.connect(out).connect(master)
  out.gain.setTargetAtTime(0.55, ctx.currentTime, 1.2)
  pad = { out, filter, oscs, lfo }
}

function stopPad() {
  if (!pad) return
  const p = pad
  pad = null
  p.out.gain.setTargetAtTime(0, ctx.currentTime, 0.2)
  setTimeout(() => {
    p.oscs.forEach((o) => o.stop())
    p.lfo.stop()
    p.out.disconnect()
  }, 900)
}

function blip(freqA, freqB, dur, gain, type = 'sine') {
  if (!enabled) return
  const t = ctx.currentTime
  const o = ctx.createOscillator()
  const g = ctx.createGain()
  o.type = type
  o.frequency.setValueAtTime(freqA, t)
  o.frequency.exponentialRampToValueAtTime(freqB, t + dur)
  g.gain.setValueAtTime(0.0001, t)
  g.gain.exponentialRampToValueAtTime(gain, t + 0.008)
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur)
  o.connect(g).connect(master)
  o.start(t)
  o.stop(t + dur + 0.02)
}

export const sound = {
  get enabled() {
    return enabled
  },
  get context() {
    return ctx
  },
  async enable() {
    init()
    await ctx.resume()
    enabled = true
    startPad()
    master.gain.setTargetAtTime(0.9, ctx.currentTime, 0.3)
    store.set(true)
    emit()
  },
  disable() {
    enabled = false
    if (ctx) {
      master.gain.setTargetAtTime(0, ctx.currentTime, 0.15)
      stopPad()
    }
    store.set(false)
    emit()
  },
  toggle() {
    return enabled ? this.disable() : this.enable()
  },
  wantsOn: () => store.get(),
  setMood(name) {
    mood = MOODS[name] || MOODS.chrome
    if (enabled) startPad()
  },
  setChapter(i) {
    chapter = i
    if (enabled && pad) pad.filter.frequency.setTargetAtTime(mood.cutoff * (1 + i * 0.25), ctx.currentTime, 0.8)
  },
  tick: () => blip(2200, 1500, 0.045, 0.04),
  click() {
    blip(520, 250, 0.09, 0.1, 'triangle')
    blip(2000, 1200, 0.04, 0.03)
  },
  whoosh() {
    if (!enabled) return
    const t = ctx.currentTime
    const src = ctx.createBufferSource()
    src.buffer = noise
    const bp = ctx.createBiquadFilter()
    bp.type = 'bandpass'
    bp.Q.value = 0.7
    bp.frequency.setValueAtTime(250, t)
    bp.frequency.exponentialRampToValueAtTime(2200, t + 0.7)
    const g = ctx.createGain()
    g.gain.setValueAtTime(0.0001, t)
    g.gain.exponentialRampToValueAtTime(0.5, t + 0.25)
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.8)
    src.connect(bp).connect(g).connect(master)
    src.start(t)
    src.stop(t + 0.9)
  },
  suspend: () => ctx && ctx.state === 'running' && ctx.suspend(),
  resume: () => ctx && enabled && ctx.state === 'suspended' && ctx.resume(),
  level() {
    if (!analyser) return 0
    const buf = new Float32Array(analyser.fftSize)
    analyser.getFloatTimeDomainData(buf)
    let s = 0
    for (let i = 0; i < buf.length; i++) s += buf[i] * buf[i]
    return Math.sqrt(s / buf.length)
  },
  subscribe(fn) {
    listeners.add(fn)
    return () => listeners.delete(fn)
  },
}
