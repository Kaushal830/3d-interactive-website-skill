import { useEffect, useRef } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import Lenis from 'lenis'

gsap.registerPlugin(ScrollTrigger)

/**
 * ScrollCamera.jsx — QUARANTINED legacy module. Hook only.
 *
 * This file used to also export a <ScrollCamera /> component that drove the
 * camera between 3 waypoints. It was removed in quality-loop-1: mounting it
 * alongside <ScrollStory /> (which every template uses) made two systems
 * fight over the camera. Do not re-add a camera component here.
 *
 * The one export is useLenisScrollTrigger, used by ScrollStory: Lenis smooth
 * scroll drives GSAP ScrollTrigger, which scrubs a single progress ref
 * (0 to 1). Scroll input never moves the camera directly.
 * Reduced-motion visitors get no Lenis smoothing.
 */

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
