import { Component, useEffect, useState } from 'react'
import SceneRig from './SceneRig'

/**
 * SceneShell.jsx
 * Use this instead of <SceneRig> directly. It makes the 3D layer fail safe:
 *   - no WebGL (old device, blocked GPU, data-saver): renders a static poster
 *   - the scene throws at runtime (bad model, failed asset): same fallback,
 *     instead of a blank white page
 * In both cases it broadcasts 'scene:failed' so <Loader /> lifts immediately,
 * and sets <html data-webgl="off"> so CSS can adapt.
 *
 *   <SceneShell preset={preset} rig={false} poster="/poster.webp">
 *     ...scene children
 *   </SceneShell>
 *
 * `poster` defaults to the bundled starter poster (/poster.svg, copied by
 * the scaffolder). Replace it with a real hero screenshot
 * (scripts/verify.py writes verify-out/poster.webp) before shipping.
 * All other props pass through to SceneRig.
 */

function webglAvailable() {
  try {
    const canvas = document.createElement('canvas')
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl')
    gl?.getExtension('WEBGL_lose_context')?.loseContext()
    return !!(window.WebGLRenderingContext && gl)
  } catch {
    return false
  }
}

function Fallback({ poster }) {
  useEffect(() => {
    document.documentElement.dataset.webgl = 'off'
    window.dispatchEvent(new CustomEvent('scene:failed'))
  }, [])
  return (
    <div
      aria-hidden="true"
      style={{
        position: 'fixed',
        inset: 0,
        background: poster
          ? `var(--bg) url(${poster}) center / cover no-repeat`
          : 'radial-gradient(circle at 70% 40%, color-mix(in srgb, var(--accent) 38%, var(--bg)), var(--bg) 62%)',
      }}
    />
  )
}

class Boundary extends Component {
  state = { failed: false }
  static getDerivedStateFromError() {
    return { failed: true }
  }
  componentDidCatch(error) {
    console.error('[3d] scene crashed, showing fallback:', error)
  }
  render() {
    return this.state.failed ? this.props.fallback : this.props.children
  }
}

export default function SceneShell({ poster = '/poster.svg', children, ...rigProps }) {
  const [ok] = useState(webglAvailable)
  const fallback = <Fallback poster={poster} />
  if (!ok) return fallback
  return (
    <Boundary fallback={fallback}>
      <SceneRig {...rigProps}>{children}</SceneRig>
    </Boundary>
  )
}
