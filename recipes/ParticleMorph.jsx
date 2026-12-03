import { useEffect, useMemo } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { MeshSurfaceSampler } from 'three/examples/jsm/math/MeshSurfaceSampler.js'
import { story } from '../ScrollStory'
import { DEFAULT_PRESET } from '../presets'

/**
 * RECIPE: Particle morph
 * One cloud of GPU particles that flows from shape to shape as you scroll
 * (sphere -> knot -> torus -> cube). Seen on product and agency sites as
 * "the logo assembles itself out of dust".
 *
 * Needs: <ScrollStory /> mounted (reads story.progress).
 * Use instead of, or together with, <InteractiveMesh />.
 *
 *   <ParticleMorph preset={preset} />
 *   <ParticleMorph shapes={['sphere', myGeometry, 'torus']} />   // BufferGeometry = surface-sampled
 *
 * Up to 4 shapes. Names: sphere | knot | torus | cube. Cost: one draw call.
 */

const MAX = 4

function randomOn(name, out, i, count) {
  const u = (i + 0.5) / count
  let x, y, z
  if (name === 'sphere') {
    const phi = Math.acos(1 - 2 * u)
    const theta = Math.PI * (1 + Math.sqrt(5)) * i // fibonacci sphere
    const r = 1.55
    x = r * Math.sin(phi) * Math.cos(theta)
    y = r * Math.cos(phi)
    z = r * Math.sin(phi) * Math.sin(theta)
  } else if (name === 'knot') {
    const t = u * Math.PI * 2 * 3 // (2,3) torus knot, jittered into a tube
    const cx = Math.cos(t) * (1.1 + 0.55 * Math.cos(1.5 * t))
    const cy = Math.sin(t) * (1.1 + 0.55 * Math.cos(1.5 * t))
    const cz = 0.55 * Math.sin(1.5 * t) * 1.6
    const a = Math.random() * Math.PI * 2
    const tube = 0.2 * Math.sqrt(Math.random())
    x = cx + Math.cos(a) * tube
    y = cy + Math.sin(a) * tube
    z = cz + (Math.random() - 0.5) * tube * 2
  } else if (name === 'torus') {
    const a = Math.random() * Math.PI * 2
    const b = Math.random() * Math.PI * 2
    const R = 1.25
    const r = 0.5
    x = (R + r * Math.cos(b)) * Math.cos(a)
    y = r * Math.sin(b) * 1.0
    z = (R + r * Math.cos(b)) * Math.sin(a)
    // stand the ring up
    const ty = y
    y = z
    z = ty
  } else {
    // cube surface
    const face = Math.floor(Math.random() * 6)
    const p = [Math.random() * 2 - 1, Math.random() * 2 - 1]
    const s = 1.15
    const sign = face % 2 ? 1 : -1
    if (face < 2) [x, y, z] = [sign * s, p[0] * s, p[1] * s]
    else if (face < 4) [x, y, z] = [p[0] * s, sign * s, p[1] * s]
    else [x, y, z] = [p[0] * s, p[1] * s, sign * s]
  }
  out[i * 3] = x
  out[i * 3 + 1] = y
  out[i * 3 + 2] = z
}

function sampleGeometry(geometry, out, count, fit = 1.6) {
  const mesh = new THREE.Mesh(geometry)
  const sampler = new MeshSurfaceSampler(mesh).build()
  geometry.computeBoundingBox()
  const size = geometry.boundingBox.getSize(new THREE.Vector3())
  const k = (fit * 2) / (Math.max(size.x, size.y, size.z) || 1)
  const center = geometry.boundingBox.getCenter(new THREE.Vector3())
  const v = new THREE.Vector3()
  for (let i = 0; i < count; i++) {
    sampler.sample(v)
    out[i * 3] = (v.x - center.x) * k
    out[i * 3 + 1] = (v.y - center.y) * k
    out[i * 3 + 2] = (v.z - center.z) * k
  }
}

const VERT = /* glsl */ `
  uniform float uMorph;
  uniform float uTime;
  uniform float uSize;
  uniform float uPixelRatio;
  attribute vec3 aS0;
  attribute vec3 aS1;
  attribute vec3 aS2;
  attribute vec3 aS3;
  attribute float aSeed;
  varying float vMix;

  vec3 pick(float i) {
    if (i < 0.5) return aS0;
    if (i < 1.5) return aS1;
    if (i < 2.5) return aS2;
    return aS3;
  }

  void main() {
    float m = clamp(uMorph, 0.0, ${MAX - 1}.0 - 0.0001);
    float i = floor(m);
    float t = fract(m);
    float e = t * t * (3.0 - 2.0 * t);
    vec3 p = mix(pick(i), pick(i + 1.0), e);

    // Swirl and scatter while travelling, calm when settled.
    float travel = sin(t * 3.14159265);
    float ang = travel * (aSeed - 0.5) * 3.0;
    float c = cos(ang), s = sin(ang);
    p.xz = mat2(c, -s, s, c) * p.xz;
    p += normalize(p + 0.001) * travel * (0.35 + aSeed * 0.9);
    p += 0.02 * vec3(sin(uTime + aSeed * 40.0), cos(uTime * 0.9 + aSeed * 31.0), sin(uTime * 0.7 + aSeed * 17.0));

    vMix = travel;
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mv;
    gl_PointSize = uSize * uPixelRatio * (0.6 + aSeed * 0.8) * (1.0 / -mv.z);
  }
`

const FRAG = /* glsl */ `
  uniform vec3 uA;
  uniform vec3 uB;
  uniform float uOpacity;
  varying float vMix;
  void main() {
    float d = distance(gl_PointCoord, vec2(0.5));
    float a = pow(1.0 - smoothstep(0.0, 0.5, d), 2.0);
    if (a < 0.01) discard;
    gl_FragColor = vec4(mix(uA, uB, vMix), a * uOpacity);
  }
`

export default function ParticleMorph({
  shapes = ['sphere', 'knot', 'torus', 'cube'],
  count = 16000,
  size = 34,
  preset = DEFAULT_PRESET,
  getMorph = () => story.progress * (shapes.length - 1),
}) {
  const n = typeof window !== 'undefined' && window.innerWidth < 768 ? Math.floor(count / 2) : count

  const { geometry, material } = useMemo(() => {
    const geo = new THREE.BufferGeometry()
    const seeds = new Float32Array(n)
    for (let i = 0; i < n; i++) seeds[i] = Math.random()
    for (let s = 0; s < MAX; s++) {
      const shape = shapes[Math.min(s, shapes.length - 1)]
      const arr = new Float32Array(n * 3)
      if (typeof shape === 'string') for (let i = 0; i < n; i++) randomOn(shape, arr, i, n)
      else sampleGeometry(shape, arr, n)
      geo.setAttribute(`aS${s}`, new THREE.BufferAttribute(arr, 3))
    }
    geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)) // unused, required by Points
    geo.setAttribute('aSeed', new THREE.BufferAttribute(seeds, 1))

    const p = preset.particles || DEFAULT_PRESET.particles
    const light = preset.css.bg === '#e9e3da'
    const mat = new THREE.ShaderMaterial({
      vertexShader: VERT,
      fragmentShader: FRAG,
      uniforms: {
        uMorph: { value: 0 },
        uTime: { value: 0 },
        uSize: { value: size },
        uPixelRatio: { value: Math.min(window.devicePixelRatio, 2) },
        uA: { value: new THREE.Color(light ? preset.css.ink : p.crest) },
        uB: { value: new THREE.Color(light ? preset.css.accent : p.hot) },
        uOpacity: { value: light ? 0.9 : 0.85 },
      },
      transparent: true,
      depthWrite: false,
      blending: light ? THREE.NormalBlending : THREE.AdditiveBlending,
    })
    return { geometry: geo, material: mat }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [n, preset])

  useEffect(
    () => () => {
      geometry.dispose()
      material.dispose()
    },
    [geometry, material]
  )

  useFrame((state) => {
    material.uniforms.uTime.value = state.clock.elapsedTime
    material.uniforms.uMorph.value = THREE.MathUtils.lerp(material.uniforms.uMorph.value, getMorph(), 0.12)
  })

  return <points geometry={geometry} material={material} frustumCulled={false} />
}
