import { useEffect, useRef } from 'react'
import gsap from 'gsap'

/**
 * RECIPE: Custom cursor + magnetic buttons
 * A dot that snaps to the pointer and a ring that trails it. The ring grows
 * over links, buttons and anything marked [data-cursor]. Hidden on touch
 * devices and with reduced motion. Pure DOM, no WebGL cost.
 *
 *   <Cursor />                                   once, near the root
 *   const ref = useRef(); useMagnetic(ref, 0.35) buttons lean toward the pointer
 *   <a data-cursor="View" ...>                   ring shows a label on hover
 *
 * The page needs `cursor: none` on interactive elements only on devices that
 * show the custom cursor: this component adds the `has-custom-cursor` class
 * to <html> and CSS should use `.has-custom-cursor a, .has-custom-cursor button { cursor: none }`.
 */

export default function Cursor() {
  const dot = useRef(null)
  const ring = useRef(null)
  const label = useRef(null)

  useEffect(() => {
    const fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (!fine || calm) return undefined
    document.documentElement.classList.add('has-custom-cursor')

    const dx = gsap.quickTo(dot.current, 'x', { duration: 0.08, ease: 'power3' })
    const dy = gsap.quickTo(dot.current, 'y', { duration: 0.08, ease: 'power3' })
    const rx = gsap.quickTo(ring.current, 'x', { duration: 0.45, ease: 'power3' })
    const ry = gsap.quickTo(ring.current, 'y', { duration: 0.45, ease: 'power3' })

    gsap.set([dot.current, ring.current], { opacity: 0 })
    let shown = false
    const move = (e) => {
      if (!shown) {
        shown = true
        gsap.set([dot.current, ring.current], { x: e.clientX, y: e.clientY })
        gsap.to([dot.current, ring.current], { opacity: 1, duration: 0.3 })
      }
      dx(e.clientX)
      dy(e.clientY)
      rx(e.clientX)
      ry(e.clientY)
    }
    const over = (e) => {
      const t = e.target.closest?.('a, button, [data-cursor]')
      const text = t?.getAttribute?.('data-cursor')
      gsap.to(ring.current, { scale: t ? 2.2 : 1, duration: 0.35, ease: 'power3.out' })
      gsap.to(dot.current, { scale: t ? 0.4 : 1, duration: 0.25 })
      if (label.current) label.current.textContent = text && text !== 'true' ? text : ''
    }
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerover', over)
    return () => {
      document.documentElement.classList.remove('has-custom-cursor')
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerover', over)
    }
  }, [])

  const base = {
    position: 'fixed', left: 0, top: 0, pointerEvents: 'none', zIndex: 200,
    translate: '-50% -50%', borderRadius: '50%',
    opacity: 0, // hidden until the first pointer move; stays hidden on touch devices
  }
  return (
    <>
      <div ref={ring} aria-hidden="true" style={{ ...base, width: 38, height: 38, border: '1px solid var(--ink, #fff)', mixBlendMode: 'difference', display: 'grid', placeItems: 'center' }}>
        <span ref={label} style={{ fontSize: 6, letterSpacing: '0.1em', textTransform: 'uppercase', color: 'var(--ink, #fff)' }} />
      </div>
      <div ref={dot} aria-hidden="true" style={{ ...base, width: 6, height: 6, background: 'var(--ink, #fff)', mixBlendMode: 'difference' }} />
    </>
  )
}

export function useMagnetic(ref, strength = 0.35) {
  useEffect(() => {
    const el = ref.current
    if (!el || !window.matchMedia('(hover: hover) and (pointer: fine)').matches) return undefined
    const x = gsap.quickTo(el, 'x', { duration: 0.5, ease: 'elastic.out(1, 0.6)' })
    const y = gsap.quickTo(el, 'y', { duration: 0.5, ease: 'elastic.out(1, 0.6)' })
    const move = (e) => {
      const r = el.getBoundingClientRect()
      x((e.clientX - (r.left + r.width / 2)) * strength)
      y((e.clientY - (r.top + r.height / 2)) * strength)
    }
    const leave = () => {
      x(0)
      y(0)
    }
    el.addEventListener('pointermove', move)
    el.addEventListener('pointerleave', leave)
    return () => {
      el.removeEventListener('pointermove', move)
      el.removeEventListener('pointerleave', leave)
    }
  }, [ref, strength])
}
