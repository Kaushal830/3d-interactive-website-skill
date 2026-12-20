import { useEffect, useMemo, useRef, useState } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { story } from './ScrollStory'
import { DEFAULT_PRESET } from './presets'
import { input } from './input'

/**
 * ParticleField.jsx
 * 12,000 GPU particles driven by a custom GLSL ShaderMaterial.
 * A layered sine wave flows through the field and particles lift and
 * brighten near the cursor (uMouse, in world XZ space).
 *
 * Usage (inside <Canvas> or <SceneRig>):
 *   <ParticleField />
 */

const VERTEX_SHADER = /* glsl */ `
  uniform float uTime;
  uniform vec2 uMouse;
  uniform float uPixelRatio;
  uniform float uIntensity;
  attribute float aScale;
  attribute float aSeed;
  varying float vElevation;
  varying float vGlow;

  float waveHeight(vec2 p, float t) {
    float h = 0.0;
    h += sin(p.x * 0.55 + t * 0.9 + aSeed * 6.2831) * 0.28;
    h += sin(p.y * 0.75 - t * 0.7) * 0.18;
    h += sin((p.x + p.y) * 0.32 + t * 0.45) * 0.22;
    return h;
  }

  void main() {
    vec3 pos = position;
    float t = uTime;
    float baseWave = waveHeight(pos.xz, t);

    float mouseDist = distance(pos.xz, uMouse);
    float influence = smoothstep(2.4, 0.0, mouseDist);
    float ripple = sin(mouseDist * 4.0 - t * 3.0) * 0.12 * influence;

    pos.y += baseWave + ripple + influence * 0.55;
    vElevation = baseWave + influence;
    vGlow = influence;

    vec4 modelPosition = modelMatrix * vec4(pos, 1.0);
    vec4 viewPosition = viewMatrix * modelPosition;
    gl_Position = projectionMatrix * viewPosition;

    gl_PointSize = (14.0 * aScale + influence * 18.0) * uPixelRatio;
    gl_PointSize *= (1.0 / -viewPosition.z);
  }
`

const FRAGMENT_SHADER = /* glsl */ `
  uniform float uIntensity;
  uniform vec3 uDeep;
  uniform vec3 uCrest;
  uniform vec3 uHot;
  varying float vElevation;
  varying float vGlow;

  void main() {
    float d = distance(gl_PointCoord, vec2(0.5));
    float strength = pow(1.0 - smoothstep(0.0, 0.5, d), 2.2);
    if (strength < 0.01) discard;

    vec3 color = mix(uDeep, uCrest, smoothstep(-0.4, 0.7, vElevation));
    color = mix(color, uHot, vGlow * 0.75);

    gl_FragColor = vec4(color, strength * (0.55 + vGlow * 0.45) * uIntensity);
  }
`

export default function ParticleField({ count: countProp = 12000, size = 16, spread = 1.6, preset = DEFAULT_PRESET }) {
  // Halve the field on narrow screens (reactive to resize/rotation).
  const [narrow, setNarrow] = useState(
    () => typeof window !== 'undefined' && window.innerWidth < 768
  )
  useEffect(() => {
    const mq = window.matchMedia('(max-width: 767px)')
    const onChange = (e) => setNarrow(e.matches)
    setNarrow(mq.matches)
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  }, [])
  const count = narrow ? Math.floor(countProp / 2) : countProp
  // Presets without particles (clay, pedestal) render nothing.
  const colors = preset.particles || DEFAULT_PRESET.particles
  const points = useRef(null)
  const mouseWorld = useRef(new THREE.Vector2(999, 999))

  const { geometry, material } = useMemo(() => {
    const positions = new Float32Array(count * 3)
    const scales = new Float32Array(count)
    const seeds = new Float32Array(count)
    const side = Math.ceil(Math.sqrt(count))

    let i3 = 0
    for (let i = 0; i < count; i++) {
      const gx = (i % side) / side - 0.5
      const gz = Math.floor(i / side) / side - 0.5
      positions[i3] = gx * size + (Math.random() - 0.5) * spread
      positions[i3 + 1] = 0
      positions[i3 + 2] = gz * size + (Math.random() - 0.5) * spread
      scales[i] = 0.5 + Math.random()
      seeds[i] = Math.random()
      i3 += 3
    }

    const geo = new THREE.BufferGeometry()
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3))
    geo.setAttribute('aScale', new THREE.BufferAttribute(scales, 1))
    geo.setAttribute('aSeed', new THREE.BufferAttribute(seeds, 1))

    const mat = new THREE.ShaderMaterial({
      vertexShader: VERTEX_SHADER,
      fragmentShader: FRAGMENT_SHADER,
      uniforms: {
        uTime: { value: 0 },
        uMouse: { value: new THREE.Vector2(999, 999) },
        uPixelRatio: { value: Math.min(window.devicePixelRatio, 2) },
        uIntensity: { value: 1 },
        uDeep: { value: new THREE.Color(colors.deep) },
        uCrest: { value: new THREE.Color(colors.crest) },
        uHot: { value: new THREE.Color(colors.hot) },
      },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })

    return { geometry: geo, material: mat }
  }, [count, size, spread, colors.deep, colors.crest, colors.hot])

  useEffect(() => {
    return () => {
      geometry.dispose()
      material.dispose()
    }
  }, [geometry, material])

  useFrame((state) => {
    material.uniforms.uTime.value = state.clock.elapsedTime
    material.uniforms.uIntensity.value = story.particles
    mouseWorld.current.set(input.x * size * 0.5, -input.y * size * 0.5)
    material.uniforms.uMouse.value.lerp(mouseWorld.current, 0.08)
  })

  if (!preset.particles) return null
  return <points ref={points} geometry={geometry} material={material} position={[0, -1.6, 0]} rotation={[-0.18, 0, 0]} />
}
