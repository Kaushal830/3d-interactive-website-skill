import { useEffect, useRef, useState } from 'react'
import { useThree } from '@react-three/fiber'
import { OrbitControls, Html } from '@react-three/drei'

/**
 * CameraAuthor: place the camera for each chapter by eye instead of guessing numbers.
 * Dev tool, never ship it. Open the site with ?author:
 *   1. Orbit (drag), pan (right-drag), zoom (wheel) until the framing is right.
 *      The wheel zooms over the canvas, so use the chapter buttons or the scrollbar to scroll.
 *   2. Press a chapter button to jump the page to that chapter (the object poses itself).
 *   3. Copy the JSON into that chapter's `camera` in CHAPTERS.
 *
 * Wire-up (FullPage does this already):
 *   <ScrollStory author={AUTHOR} ... />   // author={true} stops ScrollStory moving the camera
 *   {AUTHOR && <CameraAuthor />}
 */
export default function CameraAuthor() {
  const controls = useRef(null)
  const { camera } = useThree()
  const [json, setJson] = useState('')
  const [copied, setCopied] = useState(false)

  const read = () => {
    const t = controls.current?.target
    if (!t) return
    const f = (n) => Math.round(n * 100) / 100
    setJson(
      JSON.stringify({
        position: [f(camera.position.x), f(camera.position.y), f(camera.position.z)],
        lookAt: [f(t.x), f(t.y), f(t.z)],
        fov: f(camera.fov),
      })
    )
  }

  useEffect(() => {
    const c = controls.current
    if (!c) return undefined
    c.addEventListener('change', read)
    read()
    return () => c.removeEventListener('change', read)
  }, [])

  const jump = (i) => document.querySelectorAll('[data-chapter]')[i]?.scrollIntoView()
  const chapters = typeof document === 'undefined' ? 0 : document.querySelectorAll('[data-chapter]').length

  return (
    <>
      <OrbitControls ref={controls} makeDefault enableDamping dampingFactor={0.08} />
      <Html fullscreen style={{ pointerEvents: 'none' }}>
        <div
          data-camera-author
          style={{
            pointerEvents: 'auto', position: 'fixed', left: 12, bottom: 12, zIndex: 999, maxWidth: 420,
            padding: 12, borderRadius: 12, background: 'rgba(0,0,0,.78)', color: '#fff', font: '12px/1.4 ui-monospace, monospace',
          }}
        >
          <div style={{ marginBottom: 8, opacity: 0.7 }}>CameraAuthor: drag to orbit, then copy into CHAPTERS[i].camera</div>
          <code data-camera-json style={{ display: 'block', wordBreak: 'break-all', marginBottom: 8 }}>{json}</code>
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            {Array.from({ length: chapters }, (_, i) => (
              <button key={i} type="button" onClick={() => jump(i)}>Ch {i}</button>
            ))}
            <label style={{ display: 'flex', gap: 4, alignItems: 'center' }}>
              fov
              <input type="range" min="20" max="70" defaultValue={camera.fov} onChange={(e) => { camera.fov = +e.target.value; camera.updateProjectionMatrix(); read() }} />
            </label>
            <button
              type="button"
              onClick={() => navigator.clipboard?.writeText(json).then(() => { setCopied(true); setTimeout(() => setCopied(false), 1200) })}
            >
              {copied ? 'Copied' : 'Copy'}
            </button>
          </div>
        </div>
      </Html>
    </>
  )
}
