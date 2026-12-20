import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { input } from '../input'

/**
 * VideoPlane: a video as a texture on a plane that leans with the pointer.
 * For showreels, product loops, case-study heroes. Falls back to an animated
 * gradient when `src` is missing or fails to play (autoplay blocked, file 404),
 * so the scene is never broken.
 *
 *   <VideoPlane src="/media/reel.mp4" width={4.8} position={[0, 0, -1]} />
 *
 * Video rules: muted + playsInline (required for autoplay on iOS), H.264 mp4,
 * under ~4 MB, 720p loops, and always give the visitor a way to see the content
 * in the DOM too (captions/transcript) if it carries meaning.
 */
export default function VideoPlane({ src, width = 4.8, aspect = 16 / 9, position = [0, 0, -1], lean = 0.12 }) {
  const mesh = useRef(null)
  const { texture, video, canvas, ctx } = useMemo(() => {
    const canvas = document.createElement('canvas')
    canvas.width = 512
    canvas.height = Math.round(512 / aspect)
    const ctx = canvas.getContext('2d')
    if (!src) {
      const t = new THREE.CanvasTexture(canvas)
      t.colorSpace = THREE.SRGBColorSpace
      return { texture: t, video: null, canvas, ctx }
    }
    const v = document.createElement('video')
    v.src = src
    v.crossOrigin = 'anonymous'
    v.loop = true
    v.muted = true
    v.playsInline = true
    v.preload = 'auto'
    const t = new THREE.VideoTexture(v)
    t.colorSpace = THREE.SRGBColorSpace
    return { texture: t, video: v, canvas, ctx }
  }, [src, aspect])

  const failed = useRef(!src)
  useEffect(() => {
    if (!video) return undefined
    const bail = () => { failed.current = true }
    video.addEventListener('error', bail)
    video.play().catch(bail)
    return () => {
      video.removeEventListener('error', bail)
      video.pause()
      video.removeAttribute('src')
      video.load()
    }
  }, [video])
  useEffect(() => () => texture.dispose(), [texture])

  useFrame((state, delta) => {
    const m = mesh.current
    if (!m) return
    const k = 1 - Math.exp(-4 * delta)
    m.rotation.y = THREE.MathUtils.lerp(m.rotation.y, input.x * lean, k)
    m.rotation.x = THREE.MathUtils.lerp(m.rotation.x, -input.y * lean * 0.6, k)
    if (failed.current) {
      const t = state.clock.elapsedTime
      const g = ctx.createLinearGradient(0, 0, canvas.width, canvas.height)
      g.addColorStop(0, `hsl(${(210 + Math.sin(t * 0.4) * 40) | 0} 45% 22%)`)
      g.addColorStop(1, `hsl(${(280 + Math.cos(t * 0.3) * 50) | 0} 50% 12%)`)
      ctx.fillStyle = g
      ctx.fillRect(0, 0, canvas.width, canvas.height)
      texture.needsUpdate = true
    }
  })

  return (
    <mesh ref={mesh} position={position}>
      <planeGeometry args={[width, width / aspect]} />
      <meshBasicMaterial map={texture} toneMapped={false} />
    </mesh>
  )
}
