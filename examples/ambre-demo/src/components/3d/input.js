import { useEffect } from 'react'
import { useFrame } from '@react-three/fiber'

/**
 * input.js
 * ONE input source for every scene component, so mouse, touch and tilt all
 * work and no component reads state.pointer directly.
 *
 *   input.x, input.y   -1..1, damped. Mouse: pointer position.
 *                      Touch: horizontal swipe "spins" the scene and eases back;
 *                      vertical scroll stays native. Tilt (optional) adds to it.
 *   input.pulse        0..1 spike on tap / mouse press, decays. Use it for
 *                      scale kicks, glow, shader ripples.
 *   input.touch        true on coarse-pointer devices (no hover).
 *
 * Mount <InputBridge /> once inside the Canvas (SceneRig already does).
 * Read `input` inside useFrame only, like `story`.
 *
 * Tilt: call enableTilt() from a user gesture (iOS needs permission).
 * ui/TiltToggle.jsx is a ready-made button. Tilt is never switched on silently.
 *
 * Add ?debug to the URL to expose window.__input for testing.
 */

export const input = { x: 0, y: 0, pulse: 0, touch: false, tilt: false, dragging: false }

const drag = { x: 0, last: 0, startX: 0, startY: 0, startT: 0, moved: 0 }
const tiltV = { x: 0, y: 0 }
const clamp = (v, a, b) => Math.min(b, Math.max(a, v))

const isTouchDevice = () =>
  typeof window !== 'undefined' && window.matchMedia('(hover: none) and (pointer: coarse)').matches

function onOrientation(e) {
  if (e.gamma == null || e.beta == null) return
  tiltV.x = clamp(e.gamma / 28, -1, 1)
  tiltV.y = clamp(-(e.beta - 45) / 28, -1, 1)
}

/** Must be called from a click/tap handler. Resolves true if tilt is now on. */
export async function enableTilt() {
  const DOE = window.DeviceOrientationEvent
  if (!DOE) return false
  try {
    if (typeof DOE.requestPermission === 'function') {
      const res = await DOE.requestPermission()
      if (res !== 'granted') return false
    }
  } catch {
    return false
  }
  window.addEventListener('deviceorientation', onOrientation)
  input.tilt = true
  return true
}

export function disableTilt() {
  window.removeEventListener('deviceorientation', onOrientation)
  input.tilt = false
  tiltV.x = 0
  tiltV.y = 0
}

export function InputBridge() {
  useEffect(() => {
    input.touch = isTouchDevice()
    if (new URLSearchParams(window.location.search).has('debug')) window.__input = input

    const start = (e) => {
      const t = e.touches[0]
      drag.startX = drag.last = t.clientX
      drag.startY = t.clientY
      drag.startT = performance.now()
      drag.moved = 0
      input.dragging = true
    }
    const move = (e) => {
      const t = e.touches[0]
      const dx = t.clientX - drag.last
      drag.last = t.clientX
      drag.moved += Math.abs(dx) + Math.abs(t.clientY - drag.startY) * 0.02
      drag.x = clamp(drag.x + dx / (window.innerWidth * 0.3), -1.2, 1.2)
    }
    const end = () => {
      input.dragging = false
      const quick = performance.now() - drag.startT < 350
      const still = Math.abs(drag.last - drag.startX) < 10
      if (quick && still) input.pulse = 1 // tap
    }
    const press = (e) => {
      if (e.pointerType === 'mouse') input.pulse = Math.max(input.pulse, 0.6)
    }
    window.addEventListener('touchstart', start, { passive: true })
    window.addEventListener('touchmove', move, { passive: true })
    window.addEventListener('touchend', end, { passive: true })
    window.addEventListener('touchcancel', end, { passive: true })
    window.addEventListener('pointerdown', press, { passive: true })
    return () => {
      window.removeEventListener('touchstart', start)
      window.removeEventListener('touchmove', move)
      window.removeEventListener('touchend', end)
      window.removeEventListener('touchcancel', end)
      window.removeEventListener('pointerdown', press)
      disableTilt()
    }
  }, [])

  // Negative priority: runs before every consumer, so they read this frame's values.
  useFrame((state, delta) => {
    const k = 1 - Math.exp(-8 * delta)
    let tx
    let ty
    if (input.touch) {
      if (!input.dragging) drag.x *= Math.exp(-0.9 * delta) // ease back after release
      tx = clamp(drag.x * 0.9 + tiltV.x, -1, 1)
      ty = tiltV.y
    } else {
      tx = state.pointer.x
      ty = state.pointer.y
    }
    input.x += (tx - input.x) * k
    input.y += (ty - input.y) * k
    input.pulse *= Math.exp(-3.5 * delta)
    if (input.pulse < 0.001) input.pulse = 0
  }, -2)

  return null
}
