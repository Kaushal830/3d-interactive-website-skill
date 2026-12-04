import { useEffect, useRef, useState } from 'react'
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
 * It waits for real asset progress (the .glb goes through three's default
 * loading manager) but never longer than `maxWait` ms, and never shorter
 * than `minTime` ms, so a cached or missing model still gets a clean intro.
 *
 * Usage: <Loader />   (z-index above everything, pointer-events: auto)
 */

export default function Loader({ minTime = 1400, maxWait = 6000, label = 'Loading experience' }) {
  const { progress, active, total } = useProgress()
  const rootRef = useRef(null)
  const barRef = useRef(null)
  const [display, setDisplay] = useState(0)
  const [gone, setGone] = useState(false)
  const shown = useRef({ value: 0 })
  const started = useRef(Date.now())
  const finished = useRef(false)
  const finishRef = useRef(null)

  // Smoothly chase the real progress so the counter never jumps.
  useEffect(() => {
    const target = total === 0 && !active ? 0 : progress
    const tween = gsap.to(shown.current, {
      value: target,
      duration: 0.8,
      ease: 'power2.out',
      onUpdate: () => setDisplay(Math.round(shown.current.value)),
    })
    return () => tween.kill()
  }, [progress, active, total])

  useEffect(() => {
    const loaded = !active && (progress >= 100 || total === 0)
    const elapsed = () => Date.now() - started.current

    const finish = () => {
      if (finished.current) return
      finished.current = true
      gsap.to(shown.current, {
        value: 100,
        duration: 0.35,
        ease: 'power1.out',
        onUpdate: () => setDisplay(Math.round(shown.current.value)),
        onComplete: () => {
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
    }

    finishRef.current = finish
    let timer
    if (loaded) timer = setTimeout(finish, Math.max(0, minTime - elapsed()))
    const hardStop = setTimeout(finish, maxWait)
    return () => {
      clearTimeout(timer)
      clearTimeout(hardStop)
    }
  }, [active, progress, total, minTime, maxWait])

  // SceneShell fires this when WebGL is missing or the scene crashed: do not make the visitor wait.
  useEffect(() => {
    const bail = () => finishRef.current?.()
    window.addEventListener('scene:failed', bail)
    return () => window.removeEventListener('scene:failed', bail)
  }, [])

  if (gone) return null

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
            ref={barRef}
            style={{ height: 1, background: 'var(--ink, #e8eaee)', width: `${display}%`, transition: 'width 0.1s linear' }}
          />
        </div>
      </div>
    </div>
  )
}
