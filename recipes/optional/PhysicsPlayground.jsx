import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { Physics, RigidBody, CuboidCollider } from '@react-three/rapier'
import * as THREE from 'three'
import { DEFAULT_PRESET } from '../../presets'
import { input } from '../../input'

/**
 * PhysicsPlayground: shapes fall, pile up and scatter away from the pointer;
 * a tap or click bursts them upward. Real rigid-body physics (Rapier, WASM
 * bundled inside the npm package: no CDN, no extra file).
 *
 *   npm i @react-three/rapier
 *   <PhysicsPlayground preset={preset} count={30} />
 *
 * Cost: ~1 draw call per body (not instanced) and a WASM download, so keep
 * `count` under ~40 and use it for one section, not the whole site. Phones get
 * half. The shapes spawn above the floor, so mount it when its chapter nears
 * (e.g. conditionally on story.chapter) if you want the drop to be seen.
 */

const SHAPES = ['ball', 'box', 'octa']

export default function PhysicsPlayground({ preset = DEFAULT_PRESET, count = 30, floor = -2, spread = 3.2, radius = 2.2 }) {
  const n = typeof window !== 'undefined' && window.innerWidth < 768 ? Math.ceil(count / 2) : count
  const bodies = useRef([])
  const plane = useMemo(() => new THREE.Plane(new THREE.Vector3(0, 0, 1), 0), [])
  const ray = useMemo(() => new THREE.Raycaster(), [])
  const hit = useMemo(() => new THREE.Vector3(), [])
  const ndc = useMemo(() => new THREE.Vector2(), [])
  const lastPulse = useRef(0)

  const items = useMemo(
    () =>
      Array.from({ length: n }, (_, i) => ({
        kind: SHAPES[i % SHAPES.length],
        pos: [(Math.random() - 0.5) * spread * 2, 2 + Math.random() * 6, (Math.random() - 0.5) * 1.6],
        size: 0.22 + Math.random() * 0.22,
        color: [preset.css.accent, new THREE.Color(preset.css.ink).multiplyScalar(0.5), new THREE.Color(preset.materials[0].color).multiplyScalar(0.7)][i % 3],
      })),
    [n, preset, spread]
  )

  const material = useMemo(() => {
    const m = new THREE.MeshPhysicalMaterial({ metalness: 0.9, roughness: 0.22, clearcoat: 1, envMapIntensity: 1.3 })
    Object.assign(m, preset.base, { transmission: 0 })
    return m
  }, [preset])
  const materials = useMemo(() => items.map((it) => Object.assign(material.clone(), { color: new THREE.Color(it.color) })), [items, material])
  useEffect(() => () => { material.dispose(); materials.forEach((m) => m.dispose()) }, [material, materials])

  useFrame((state) => {
    ndc.set(input.x, input.y)
    ray.setFromCamera(ndc, state.camera)
    const p = ray.ray.intersectPlane(plane, hit)
    const burst = input.pulse > 0.8 && lastPulse.current <= 0.8
    lastPulse.current = input.pulse
    bodies.current.forEach((b) => {
      if (!b) return
      const t = b.translation()
      if (burst) b.applyImpulse({ x: (Math.random() - 0.5) * 0.4, y: 0.9 + Math.random() * 0.8, z: 0 }, true)
      if (!p || input.touch) return // touch has no hover: taps do the pushing
      const dx = t.x - p.x
      const dy = t.y - p.y
      const d = Math.hypot(dx, dy)
      if (d < radius && d > 0.001) {
        const f = (1 - d / radius) * 0.12
        b.applyImpulse({ x: (dx / d) * f, y: (dy / d) * f * 0.6 + 0.01, z: 0 }, true)
      }
    })
  })

  const wallH = 8
  return (
    <Physics gravity={[0, -7, 0]}>
      {items.map((it, i) => (
        <RigidBody
          key={i}
          ref={(r) => { bodies.current[i] = r }}
          position={it.pos}
          colliders={it.kind === 'ball' ? 'ball' : 'cuboid'}
          restitution={0.35}
          friction={0.6}
          linearDamping={0.2}
          angularDamping={0.3}
        >
          <mesh material={materials[i]} castShadow>
            {it.kind === 'ball' && <sphereGeometry args={[it.size, 32, 24]} />}
            {it.kind === 'box' && <boxGeometry args={[it.size * 1.6, it.size * 1.6, it.size * 1.6]} />}
            {it.kind === 'octa' && <octahedronGeometry args={[it.size * 1.2]} />}
          </mesh>
        </RigidBody>
      ))}
      <RigidBody type="fixed">
        <CuboidCollider args={[spread * 2, 0.5, 3]} position={[0, floor - 0.5, 0]} />
        <CuboidCollider args={[0.5, wallH, 3]} position={[-spread - 0.5, floor + wallH, 0]} />
        <CuboidCollider args={[0.5, wallH, 3]} position={[spread + 0.5, floor + wallH, 0]} />
        <CuboidCollider args={[spread * 2, wallH, 0.5]} position={[0, floor + wallH, -1.2]} />
        <CuboidCollider args={[spread * 2, wallH, 0.5]} position={[0, floor + wallH, 1.2]} />
      </RigidBody>
    </Physics>
  )
}
