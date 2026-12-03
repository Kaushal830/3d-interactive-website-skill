import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { story } from '../ScrollStory'

/**
 * RECIPE: Liquid image
 * An image on a plane that ripples under the cursor and smears + splits RGB
 * when the page scrolls fast. The "water behind glass" gallery effect.
 *
 *   <LiquidImage url="/assets/photo.jpg" size={[3.6, 2.2]} position={[0, 0, 0]} />
 *   <LiquidImage texture={makeDemoTexture('#4d73f2')} />    // no file needed
 *
 * Needs <ScrollStory /> for the scroll-velocity smear (works without it,
 * minus the smear). Put it beside or instead of the hero object.
 */

/** Procedural placeholder artwork so the recipe runs without any image file. */
export function makeDemoTexture(hue = '#4d73f2', label = 'STUDIO') {
  const c = document.createElement('canvas')
  c.width = 1024
  c.height = 640
  const g = c.getContext('2d')
  const grad = g.createLinearGradient(0, 0, 1024, 640)
  grad.addColorStop(0, '#0b0e18')
  grad.addColorStop(0.5, hue)
  grad.addColorStop(1, '#e8eaee')
  g.fillStyle = grad
  g.fillRect(0, 0, 1024, 640)
  g.globalCompositeOperation = 'overlay'
  for (let i = 0; i < 14; i++) {
    g.fillStyle = i % 2 ? 'rgba(255,255,255,0.35)' : 'rgba(0,0,0,0.35)'
    g.fillRect(0, 40 + i * 44, 1024, 22)
  }
  g.globalCompositeOperation = 'source-over'
  g.fillStyle = 'rgba(255,255,255,0.92)'
  g.font = '300 220px sans-serif'
  g.textBaseline = 'middle'
  g.fillText(label, 60, 330)
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  return t
}

const VERT = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`

const FRAG = /* glsl */ `
  uniform sampler2D uTex;
  uniform float uTime;
  uniform vec2 uMouse;
  uniform float uHover;
  uniform float uVelocity;
  varying vec2 vUv;

  float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
  }

  void main() {
    vec2 uv = vUv;
    float d = distance(uv, uMouse);
    float ripple = sin(d * 28.0 - uTime * 4.0) * exp(-d * 5.0) * uHover;
    vec2 dir = normalize(uv - uMouse + 0.0001);
    uv += dir * ripple * 0.035;
    uv += (noise(uv * 4.0 + uTime * 0.25) - 0.5) * 0.02 * (uHover + uVelocity * 6.0);
    uv.y += uVelocity * (uv.x - 0.5) * 0.25; // scroll smear

    float split = 0.004 + uVelocity * 0.05 + uHover * 0.004;
    float r = texture2D(uTex, uv + vec2(split, 0.0)).r;
    float g = texture2D(uTex, uv).g;
    float b = texture2D(uTex, uv - vec2(split, 0.0)).b;
    gl_FragColor = vec4(r, g, b, 1.0);
    #include <colorspace_fragment>
  }
`

export default function LiquidImage({ url, texture, size = [3.6, 2.25], position = [0, 0, 0], rotation = [0, 0, 0] }) {
  const tex = useMemo(() => {
    if (!url) return texture
    const t = new THREE.TextureLoader().load(url)
    t.colorSpace = THREE.SRGBColorSpace
    return t
  }, [url, texture])
  useEffect(() => () => url && tex?.dispose(), [url, tex])
  const ref = useRef(null)
  const hover = useRef(0)
  const hoverTarget = useRef(0)
  const mouse = useRef(new THREE.Vector2(0.5, 0.5))
  const lastProgress = useRef(story.progress)
  const velocity = useRef(0)

  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: VERT,
        fragmentShader: FRAG,
        uniforms: {
          uTex: { value: tex },
          uTime: { value: 0 },
          uMouse: { value: new THREE.Vector2(0.5, 0.5) },
          uHover: { value: 0 },
          uVelocity: { value: 0 },
        },
      }),
    [tex]
  )
  useEffect(() => () => material.dispose(), [material])

  useFrame((state, delta) => {
    const damp = 1 - Math.exp(-6 * delta)
    hover.current = THREE.MathUtils.lerp(hover.current, hoverTarget.current, damp)
    const dp = Math.abs(story.progress - lastProgress.current) / Math.max(delta, 0.001)
    lastProgress.current = story.progress
    velocity.current = THREE.MathUtils.lerp(velocity.current, Math.min(dp * 0.6, 0.35), 1 - Math.exp(-8 * delta))
    const u = material.uniforms
    u.uTime.value = state.clock.elapsedTime
    u.uHover.value = hover.current
    u.uVelocity.value = velocity.current
    u.uMouse.value.lerp(mouse.current, damp)
  })

  return (
    <mesh
      ref={ref}
      position={position}
      rotation={rotation}
      material={material}
      onPointerMove={(e) => {
        hoverTarget.current = 1
        if (e.uv) mouse.current.copy(e.uv)
      }}
      onPointerOut={() => (hoverTarget.current = 0)}
    >
      <planeGeometry args={[size[0], size[1], 1, 1]} />
    </mesh>
  )
}
