import { useCallback, useEffect, useRef, useState } from 'react'
import { useProgress } from '@react-three/drei'
import gsap from 'gsap'
import { startIntro } from './ScrollStory'

/**
 * Loader.jsx
 * Full-screen preloader with a counting percentage and a curtain-lift exit.
 * Render it OUTSIDE the <Canvas>, once, at the top of the page. When the
 * curtain lifts it calls startIntro(), which flies the camera in and lets
 * the hero text reveal.
 *
 * Guarantees (regression-tested):
 *   - The `maxWait` hard stop is armed ONCE on mount in its own effect. It is
 *     never cleared or restarted by progress changes, so the curtain always
 *     lifts by maxWait even if assets trickle in forever.
 *   - prefers-reduced-motion: no loader, no curtain, no intro animation.
 *     Content is visible immediately and startIntro() settles instantly.
 *   - The displayed counter never goes backwards.
 *
 * Usage: <Loader />   (z-index above everything, pointer-events: auto)
 */

const prefersReducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches

export default function Loader({ minTime = 1400, maxWait = 6000, label = 'Loading experience' }) {
  const { progress, active, total } = useProgress()
  const rootRef = useRef(null)
  const [reduced] = useState(prefersReducedMotion)
  const [display, setDisplay] = useState(0)
  const [gone, setGone] = useState(false)
  const shown = useRef({ value: 0 })
  const started = useRef(Date.now())
  const finished = useRef(false)

  const finish = useCallback(() => {
    if (finished.current) return
    finished.current = true
    if (reduced) {
      startIntro()
      setGone(true)
      return
    }
    gsap.to(shown.current, {
      value: 100,
      duration: 0.35,
      ease: 'power1.out',
      onUpdate: () => setDisplay(Math.round(shown.current.value)),
      onComplete: () => {
        if (!rootRef.current) { startIntro(); setGone(true); return }
        gsap.to(rootRef.current, {
          yPercent: -100,
          duration: 1.0,
          ease: 'power4.inOut',
          delay: 0.15,
          onStart: () => startIntro(),
          onComplete: () => setGone(true),
        })
      },
    })
  }, [reduced])

  // Reduced motion: settle immediately, render nothing.
  useEffect(() => {
    if (reduced) finish()
  }, [reduced, finish])

  // HARD STOP: armed once on mount, in an effect that depends on nothing
  // that changes while loading. Progress updates can never restart it.
  useEffect(() => {
    if (reduced) return undefined
    const hardStop = setTimeout(finish, maxWait)
    return () => clearTimeout(hardStop)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Normal completion once assets are in (respecting minTime).
  useEffect(() => {
    if (reduced) return undefined
    const loaded = !active && (progress >= 100 || total === 0)
    if (!loaded) return undefined
    const wait = Math.max(0, minTime - (Date.now() - started.current))
    const timer = setTimeout(finish, wait)
    return () => clearTimeout(timer)
  }, [active, progress, total, minTime, reduced, finish])

  // Smoothly chase real progress; monotonic, never backwards.
  useEffect(() => {
    if (reduced) return undefined
    const target = total === 0 && !active ? shown.current.value : Math.max(shown.current.value, progress)
    const tween = gsap.to(shown.current, {
      value: target,
      duration: 0.8,
      ease: 'power2.out',
      onUpdate: () => setDisplay(Math.round(shown.current.value)),
    })
    return () => tween.kill()
  }, [progress, active, total, reduced])

  // SceneShell fires this when WebGL is missing or the scene crashed.
  useEffect(() => {
    const bail = () => finish()
    window.addEventListener('scene:failed', bail)
    return () => window.removeEventListener('scene:failed', bail)
  }, [finish])

  if (reduced || gone) return null

  return (
    <div
      ref={rootRef}
      data-loader
      style={{
        position: 'fixed', inset: 0, zIndex: 100, background: 'var(--bg, #050505)', color: 'var(--ink, #e8eaee)',
        display: 'flex', flexDirection: 'column', justifyContent: 'space-between',
        padding: 'clamp(1.25rem, 4vw, 3rem)', pointerEvents: 'auto',
      }}
    >
      <span style={{ fontSize: 12, letterSpacing: '0.28em', textTransform: 'uppercase', opacity: 0.6 }}>
        {label}
      </span>
      <div>
        <div
          style={{
            fontSize: 'clamp(5rem, 22vw, 18rem)', lineHeight: 0.85, fontWeight: 300,
            letterSpacing: '-0.04em', fontVariantNumeric: 'tabular-nums',
          }}
        >
          {String(display).padStart(2, '0')}
        </div>
        <div style={{ height: 1, background: 'color-mix(in srgb, var(--ink, #fff) 14%, transparent)', marginTop: 24 }}>
          <div
            style={{ height: 1, background: 'var(--ink, #e8eaee)', width: `${display}%`, transition: 'width 0.1s linear' }}
          />
        </div>
      </div>
    </div>
  )
}
