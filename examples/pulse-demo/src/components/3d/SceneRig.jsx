import { Suspense, useEffect, useMemo, useRef, useState } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { ContactShadows, PerformanceMonitor } from '@react-three/drei'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'
import { EffectComposer, Bloom, Vignette, ChromaticAberration } from '@react-three/postprocessing'
import * as THREE from 'three'
import { DEFAULT_PRESET } from './presets'
import { story } from './ScrollStory'
import { input, InputBridge } from './input'

/**
 * SceneRig.jsx
 * The mandatory studio stage for every 3D-Interactive scene.
 * Provides: DPR clamping, ACES tone mapping, offline studio environment,
 * key + rim lighting, soft contact shadows, and preset-driven post (bloom,
 * vignette, chromatic aberration). Film grain is a DOM overlay (see index.css),
 * because grain blended on HDR pixels punches black holes into highlights.
 *
 * Props
 *   preset       a PRESETS entry (palette, lights, post, stage)
 *   rig          true = simple pointer-parallax camera. Pass false when
 *                <ScrollStory /> owns the camera.
 *   transparent  true = no background colour, so DOM behind the canvas shows
 *                through (text-behind-object recipe). The page supplies the bg.
 *
 * Usage:
 *   <SceneRig preset={preset} rig={false}>
 *     <ScrollStory preset={preset} triggerRef={pageRef} />
 *     <InteractiveMesh preset={preset} />
 *   </SceneRig>
 */

function DampedCameraRig({ basePosition = [0, 0.4, 6.2], parallax = 0.35 }) {
  const { camera } = useThree()
  const target = useRef(new THREE.Vector3())

  useFrame((state, delta) => {
    const damp = 1 - Math.exp(-4 * delta)
    target.current.set(
      basePosition[0] + input.x * parallax,
      basePosition[1] + input.y * parallax * 0.6,
      basePosition[2]
    )
    camera.position.lerp(target.current, damp)
    camera.lookAt(0, 0, 0)
    camera.updateProjectionMatrix()
  })
  return null
}

/**
 * Offline studio HDRI, built in-process from three's RoomEnvironment, so
 * there is no CDN request that can fail and blank the canvas.
 */
function StudioEnvironment({ intensity }) {
  const { gl, scene } = useThree()
  useEffect(() => {
    const pmrem = new THREE.PMREMGenerator(gl)
    const env = new RoomEnvironment()
    const rt = pmrem.fromScene(env, 0.04)
    scene.environment = rt.texture
    scene.environmentIntensity = intensity
    return () => {
      scene.environment = null
      rt.dispose()
      pmrem.dispose()
      env.dispose()
    }
  }, [gl, scene, intensity])
  return null
}

/** ?debug exposes the renderer so scripts/perf.py can read draw calls and triangles for a whole frame. */
function DebugStats() {
  const gl = useThree((st) => st.gl)
  useEffect(() => {
    if (!new URLSearchParams(window.location.search).has('debug')) return undefined
    window.__gl = gl
    gl.info.autoReset = false // postprocessing renders several passes per frame
    return () => {
      gl.info.autoReset = true
      delete window.__gl
    }
  }, [gl])
  useFrame(({ gl: g }) => window.__gl && g.info.reset(), -3)
  return null
}

function Pedestal() {
  const mat = useMemo(
    () => new THREE.MeshPhysicalMaterial({ color: '#1a1714', roughness: 0.55, metalness: 0.1, clearcoat: 0.4, clearcoatRoughness: 0.3 }),
    []
  )
  useEffect(() => () => mat.dispose(), [mat])
  const group = useRef(null)
  // Follow the hero object sideways (same damping as InteractiveMesh) so it always sits on the plinth.
  useFrame((_, delta) => {
    const g = group.current
    if (!g) return
    const damp = 1 - Math.exp(-3.5 * delta)
    g.position.x = THREE.MathUtils.lerp(g.position.x, story.object.position.x, damp)
    // Portrait screens lift and shrink the object (ScrollStory); the plinth goes with it.
    g.position.y = THREE.MathUtils.lerp(g.position.y, story.portrait ? -1.38 + 1.15 : -1.38, damp)
    g.scale.setScalar(THREE.MathUtils.lerp(g.scale.x, story.portrait ? 0.7 : 1, damp))
  })
  return (
    <group ref={group} position={[0, -1.38, 0]}>
      <mesh material={mat} receiveShadow castShadow>
        <cylinderGeometry args={[1.45, 1.6, 0.62, 96]} />
      </mesh>
      <mesh position={[0, 0.32, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[1.45, 0.012, 16, 128]} />
        <meshStandardMaterial color="#e0b98a" emissive="#e0b98a" emissiveIntensity={0.6} />
      </mesh>
    </group>
  )
}

function StudioLighting({ preset, transparent }) {
  const { lights } = preset
  return (
    <>
      {!transparent && <color attach="background" args={[preset.css.bg]} />}
      {!transparent && <fog attach="fog" args={[preset.fog, 8, 18]} />}
      <ambientLight intensity={lights.ambient} />
      <spotLight
        position={lights.key.position}
        angle={0.35}
        penumbra={1}
        intensity={lights.key.intensity}
        color={lights.key.color}
        castShadow
        shadow-mapSize={[1024, 1024]}
      />
      {lights.points.map((l, i) => (
        <pointLight key={i} position={l.position} intensity={l.intensity} color={l.color} />
      ))}
      <StudioEnvironment intensity={preset.envIntensity} />
    </>
  )
}

export default function SceneRig({
  children,
  preset = DEFAULT_PRESET,
  cameraPosition = [0, 0.4, 6.2],
  rig = true,
  transparent = false,
}) {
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
  // Adaptive quality: if frames drop, PerformanceMonitor lowers the pixel ratio.
  const [dpr, setDpr] = useState([1, 2])
  const chroma = useMemo(() => new THREE.Vector2(preset.fx.chroma, preset.fx.chroma), [preset])
  const bloomOn = preset.bloom.enabled
  const floorY = preset.stage === 'pedestal' ? -1.7 : -2.2

  // EffectComposer children must be a static list (no conditional false/null children
  // in older versions), so build the array explicitly.
  const effects = []
  if (bloomOn) {
    effects.push(
      <Bloom
        key="bloom"
        mipmapBlur
        intensity={narrow ? preset.bloom.intensity * 0.55 : preset.bloom.intensity}
        luminanceThreshold={preset.bloom.threshold}
        luminanceSmoothing={0.2}
        radius={0.75}
      />
    )
  }
  if (preset.fx.chroma > 0 && !narrow) {
    effects.push(<ChromaticAberration key="ca" offset={chroma} radialModulation={false} modulationOffset={0} />)
  }
  if (!transparent) {
    effects.push(<Vignette key="vig" eskil={false} offset={0.22} darkness={0.72} />)
  }

  return (
    <Canvas
      dpr={dpr}
      // 'percentage' = PCFShadowMap. Plain `shadows` selects PCFSoftShadowMap,
      // removed in three 0.187 (it logs a deprecation warning and falls back).
      shadows="percentage"
      gl={{
        antialias: true,
        alpha: transparent,
        toneMapping: THREE.ACESFilmicToneMapping,
        toneMappingExposure: preset.exposure,
        outputColorSpace: THREE.SRGBColorSpace,
        powerPreference: 'high-performance',
      }}
      camera={{ position: cameraPosition, fov: 42, near: 0.1, far: 100 }}
      style={{ position: 'fixed', inset: 0 }}
    >
      <InputBridge />
      <DebugStats />
      <Suspense fallback={null}>
        <StudioLighting preset={preset} transparent={transparent} />
        {preset.stage === 'pedestal' && <Pedestal />}
        {children}
        <ContactShadows
          position={[0, floorY, 0]}
          opacity={preset.css.bg === '#e9e3da' ? 0.35 : 0.55}
          scale={12}
          blur={2.6}
          far={4}
          resolution={512}
          color="#000000"
        />
      </Suspense>
      <PerformanceMonitor onDecline={() => setDpr([0.75, 1.25])} flipflops={3} onFallback={() => setDpr([0.75, 1])} />
      {/* Pass rig={false} when <ScrollStory /> owns the camera. */}
      {rig && <DampedCameraRig basePosition={cameraPosition} />}
      <EffectComposer multisampling={narrow ? 0 : 4}>{effects}</EffectComposer>
    </Canvas>
  )
}
