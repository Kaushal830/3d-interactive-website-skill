import { useEffect, useRef } from 'react'
import { story } from '../ScrollStory'

/**
 * RECIPE: Text behind the object
 * Giant type sits BEHIND the 3D object, so the model overlaps the letters.
 * It reads as real depth: text, then object, then UI. The type drifts
 * sideways with scroll.
 *
 * Wiring (three layers, back to front):
 *   1. <BackdropText />           z-index 0   (this component)
 *   2. canvas, TRANSPARENT        z-index 1   <SceneRig transparent>  and a
 *                                              wrapper with className "stage on-top"
 *   3. overlay copy               z-index 2
 * The page background colour comes from CSS (--bg), not the canvas.
 *
 *   <BackdropText lines={['LIQUID', 'CHROME']} />
 *
 * Needs <ScrollStory /> for the drift. Font size is fluid: keep lines short
 * (6-9 characters) so the object, not the type, is the star.
 */

export default function BackdropText({ lines = ['LIQUID', 'CHROME'], drift = 22 }) {
  const root = useRef(null)

  useEffect(() => {
    let raf
    const tick = () => {
      const el = root.current
      if (el) {
        const p = story.progress
        const rows = el.children
        for (let i = 0; i < rows.length; i++) {
          const dir = i % 2 ? 1 : -1
          rows[i].style.transform = `translate3d(${dir * (p - 0.5) * drift}vw, 0, 0)`
        }
      }
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [drift])

  return (
    <div
      ref={root}
      aria-hidden="true"
      style={{
        position: 'fixed', inset: 0, zIndex: 0, display: 'flex', flexDirection: 'column',
        justifyContent: 'center', alignItems: 'center', pointerEvents: 'none', overflow: 'hidden',
        color: 'var(--ink, #e8eaee)', opacity: 0.1,
      }}
    >
      {lines.map((line) => (
        <div
          key={line}
          style={{
            fontSize: 'clamp(6rem, 24vw, 26rem)', lineHeight: 0.82, fontWeight: 700,
            letterSpacing: '-0.05em', whiteSpace: 'nowrap', willChange: 'transform',
          }}
        >
          {line}
        </div>
      ))}
    </div>
  )
}
