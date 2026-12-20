import { useEffect, useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { story } from '../ScrollStory'
import { DEFAULT_PRESET } from '../presets'

/**
 * RECIPE: Aurora backdrop
 * A slow, soft-noise colour field behind everything, so the scene has an
 * atmosphere instead of a flat black void. One full-frustum quad, one cheap
 * shader. Colours come from the preset; the field drifts with time and
 * shifts hue-balance as you scroll through the chapters.
 *
 *   <AuroraBackdrop preset={preset} />                 // subtle (default)
 *   <AuroraBackdrop preset={preset} strength={0.8} />  // louder
 *
 * Keep `strength` low (0.25 to 0.5): it is atmosphere, not a feature. Light
 * themes (clay) get a soft tint on the light background, dark themes a glow.
 */

const VERT = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`

const FRAG = /* glsl */ `
  uniform float uTime;
  uniform float uScroll;
  uniform float uStrength;
  uniform vec3 uBg;
  uniform vec3 uA;
  uniform vec3 uB;
  uniform float uLight;
  varying vec2 vUv;

  float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
  }
  float fbm(vec2 p) {
    float v = 0.0, a = 0.5;
    for (int i = 0; i < 4; i++) { v += a * noise(p); p *= 2.02; a *= 0.5; }
    return v;
  }

  void main() {
    vec2 p = vUv * vec2(1.6, 1.0);
    float t = uTime * 0.045;
    float n1 = fbm(p * 1.6 + vec2(t, -t * 0.7) + uScroll * 0.8);
    float n2 = fbm(p * 2.4 - vec2(t * 0.8, t) + 3.7);
    float blob = smoothstep(0.35, 0.85, n1) * 0.9 + smoothstep(0.5, 0.9, n2) * 0.6;
    vec3 tint = mix(uA, uB, smoothstep(0.2, 0.9, n2 + uScroll * 0.4));
    // Fade the field out at every quad edge so no horizon seam/banding line
    // can appear where the backdrop meets the page background.
    float edge = smoothstep(0.0, 0.22, vUv.y) * smoothstep(1.0, 0.78, vUv.y)
               * smoothstep(0.0, 0.14, vUv.x) * smoothstep(1.0, 0.86, vUv.x);
    vec3 col = mix(uBg, mix(uBg, tint, uLight > 0.5 ? 0.35 : 1.0), blob * uStrength * edge);
    // 1/255 dither breaks up gradient banding on dark screens.
    col += (hash(gl_FragCoord.xy) - 0.5) / 255.0;
    gl_FragColor = vec4(col, 1.0);
    #include <colorspace_fragment>
  }
`

export default function AuroraBackdrop({ preset = DEFAULT_PRESET, strength = 0.35, distance = 40 }) {
  const mesh = useRef(null)
  const { camera } = useThree()
  const light = preset.css.bg === '#e9e3da'

  const material = useMemo(() => {
    const p = preset.particles || { deep: preset.css.accent, crest: preset.css.accent }
    return new THREE.ShaderMaterial({
      vertexShader: VERT,
      fragmentShader: FRAG,
      uniforms: {
        uTime: { value: 0 },
        uScroll: { value: 0 },
        uStrength: { value: strength },
        uBg: { value: new THREE.Color(preset.css.bg) },
        uA: { value: new THREE.Color(light ? preset.css.accent : p.deep) },
        uB: { value: new THREE.Color(light ? preset.css.accent : p.crest) },
        uLight: { value: light ? 1 : 0 },
      },
      depthWrite: false,
      depthTest: false,
      fog: false,
    })
  }, [preset, strength, light])
  useEffect(() => () => material.dispose(), [material])

  const fwd = useMemo(() => new THREE.Vector3(), [])
  useFrame((state) => {
    const m = mesh.current
    if (!m) return
    // Park the quad in front of the camera, sized to exactly cover the frustum.
    camera.getWorldDirection(fwd)
    m.position.copy(camera.position).addScaledVector(fwd, distance)
    m.quaternion.copy(camera.quaternion)
    const h = 2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * distance
    m.scale.set(h * camera.aspect * 1.02, h * 1.02, 1)
    material.uniforms.uTime.value = state.clock.elapsedTime
    material.uniforms.uScroll.value = story.progress
  })

  return (
    <mesh ref={mesh} material={material} renderOrder={-100} frustumCulled={false}>
      <planeGeometry args={[1, 1]} />
    </mesh>
  )
}
