import { useEffect, useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import Lenis from 'lenis'

gsap.registerPlugin(ScrollTrigger)

/**
 * ScrollCamera.jsx
 * Lenis smooth scroll drives GSAP ScrollTrigger, which scrubs a single
 * progress value (0 to 1). The camera then lerps between 3 authored
 * waypoints every frame, so scroll input never moves the camera directly
 * and there is no jitter.
 *
 * Page contract: the HTML page must contain exactly 3 full-height
 * sections in order, for example:
 *   <section data-scroll-section style={{ minHeight: '100vh' }} />
 *   <section data-scroll-section style={{ minHeight: '100vh' }} />
 *   <section data-scroll-section style={{ minHeight: '100vh' }} />
 *
 * Usage (inside <Canvas>): <ScrollCamera />
 */

export const CAMERA_WAYPOINTS = [
  { position: [0, 0.4, 6.2], lookAt: [0, 0, 0], fov: 42 },
  { position: [3.4, 0.9, 3.4], lookAt: [0, 0.1, 0], fov: 38 },
  { position: [-2.6, 1.8, 3.0], lookAt: [0, -0.2, 0], fov: 46 },
]

export function useLenisScrollTrigger(triggerRef) {
  const progress = useRef(0)

  useEffect(() => {
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const lenis = calm ? null : new Lenis({
      duration: 1.15,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
      touchMultiplier: 1.4,
    })

    lenis?.on('scroll', ScrollTrigger.update)

    const onTick = (time) => lenis?.raf(time * 1000)
    if (lenis) {
      gsap.ticker.add(onTick)
      gsap.ticker.lagSmoothing(0)
    }

    const state = { value: 0 }
    const tween = gsap.to(state, {
      value: 1,
      ease: 'none',
      scrollTrigger: {
        trigger: triggerRef?.current || document.body,
        start: 'top top',
        end: 'bottom bottom',
        scrub: 0.6,
        invalidateOnRefresh: true,
      },
      onUpdate: () => {
        progress.current = state.value
      },
    })

    return () => {
      tween.scrollTrigger?.kill()
      tween.kill()
      gsap.ticker.remove(onTick)
      lenis?.destroy()
    }
  }, [triggerRef])

  return progress
}

export default function ScrollCamera({ triggerRef, waypoints = CAMERA_WAYPOINTS }) {
  const { camera } = useThree()
  const progress = useLenisScrollTrigger(triggerRef)
  const smoothed = useRef(0)
  const scratch = useMemo(
    () => ({
      pos: new THREE.Vector3(),
      look: new THREE.Vector3(),
      fromPos: new THREE.Vector3(),
      toPos: new THREE.Vector3(),
      fromLook: new THREE.Vector3(),
      toLook: new THREE.Vector3(),
    }),
    []
  )

  useFrame((_, delta) => {
    const damp = 1 - Math.exp(-5 * delta)
    smoothed.current = THREE.MathUtils.lerp(smoothed.current, progress.current, damp)

    const scaled = THREE.MathUtils.clamp(smoothed.current, 0, 1) * (waypoints.length - 1)
    const index = Math.min(Math.floor(scaled), waypoints.length - 2)
    const local = scaled - index
    const eased = local * local * (3 - 2 * local)

    const from = waypoints[index]
    const to = waypoints[index + 1]

    scratch.fromPos.fromArray(from.position)
    scratch.toPos.fromArray(to.position)
    scratch.pos.lerpVectors(scratch.fromPos, scratch.toPos, eased)

    scratch.fromLook.fromArray(from.lookAt)
    scratch.toLook.fromArray(to.lookAt)
    scratch.look.lerpVectors(scratch.fromLook, scratch.toLook, eased)

    camera.position.copy(scratch.pos)
    camera.lookAt(scratch.look)
    const nextFov = THREE.MathUtils.lerp(from.fov, to.fov, eased)
    if (Math.abs(camera.fov - nextFov) > 0.01) {
      camera.fov = nextFov
      camera.updateProjectionMatrix()
    }
  })

  return null
}
