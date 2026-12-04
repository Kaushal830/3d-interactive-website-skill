import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { story } from '../ScrollStory'
import { DEFAULT_PRESET } from '../presets'

/**
 * RECIPE: Exploded view
 * A multi-part object separates into its parts as you scroll, then
 * re-assembles. The classic "how it's built" product reveal.
 *
 * Works with ANY group of meshes: every direct child of the group is a "part"
 * and flies outward along the line from the group centre to the part
 * (a part at the centre stays put). For a loaded .glb, pass
 * <primitive object={gltf.scene} /> as the child: a lone wrapper node is
 * unwrapped automatically so the real parts move.
 *
 *   <ExplodeGroup distance={1.6}>
 *     <mesh ... /> <mesh ... /> <mesh ... />
 *   </ExplodeGroup>
 *
 * `getAmount()` returns 0..1. Default: peaks at the middle of the scroll.
 * Needs <ScrollStory /> for the default driver.
 *
 * <DemoProduct /> is a procedural 5-part object used by RecipeLab.
 */

const defaultAmount = () => {
  const t = story.progress
  // 0 at start, 1 around 55-70% scroll, back toward 0.15 at the end.
  const up = THREE.MathUtils.smoothstep(t, 0.2, 0.55)
  const down = THREE.MathUtils.smoothstep(t, 0.75, 1.0)
  return up * (1 - down * 0.85)
}

function resolveParts(root) {
  let parts = root.children
  while (parts.length === 1 && parts[0].children.length > 0) parts = parts[0].children
  return parts
}

export function ExplodeGroup({ children, distance = 1.5, spin = 0.6, getAmount = defaultAmount }) {
  const group = useRef(null)
  const rest = useRef(null)

  useFrame((state, delta) => {
    const g = group.current
    if (!g) return
    if (!rest.current) {
      const parts = resolveParts(g)
      if (!parts.length) return
      const centroid = new THREE.Vector3()
      parts.forEach((p) => centroid.add(p.position))
      centroid.divideScalar(parts.length)
      rest.current = parts.map((p, i) => {
        const dir = p.position.clone().sub(centroid)
        // A part sitting at the centre stays put (zero direction); stacked parts still fan out via `rank`.
        if (dir.lengthSq() < 0.01) dir.set(0, 0, 0)
        const rank = i - (parts.length - 1) / 2
        return { part: p, home: p.position.clone(), dir: dir.normalize(), rank, rot: p.rotation.clone() }
      })
    }
    const a = getAmount()
    const damp = 1 - Math.exp(-6 * delta)
    rest.current.forEach(({ part, home, dir, rank, rot }) => {
      const target = home.clone().addScaledVector(dir, a * distance)
      if (dir.lengthSq() > 0) target.y += rank * a * distance * 0.35
      part.position.lerp(target, damp)
      part.rotation.y = THREE.MathUtils.lerp(part.rotation.y, rot.y + a * spin * rank * 0.6, damp)
    })
  })

  return <group ref={group}>{children}</group>
}

export default ExplodeGroup

export function DemoProduct({ preset = DEFAULT_PRESET }) {
  const m = preset.materials[0]
  const bodyMat = useMemo(
    () =>
      new THREE.MeshPhysicalMaterial({
        color: m.color, metalness: m.metalness, roughness: Math.max(m.roughness, 0.3),
        clearcoat: 0.4, envMapIntensity: 0.9,
      }),
    [m]
  )
  const accent = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: preset.css.accent, emissive: preset.css.accent, emissiveIntensity: 0.9, roughness: 0.3,
      }),
    [preset]
  )
  useEffect(
    () => () => {
      bodyMat.dispose()
      accent.dispose()
    },
    [bodyMat, accent]
  )
  return (
    <group scale={1.25}>
    <ExplodeGroup distance={0.8}>
      <mesh material={bodyMat} position={[0, -1.0, 0]} castShadow>
        <cylinderGeometry args={[1.1, 1.25, 0.35, 64]} />
      </mesh>
      <mesh material={bodyMat} position={[0, -0.45, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow>
        <torusGeometry args={[1.0, 0.16, 32, 96]} />
      </mesh>
      <mesh material={accent} position={[0, 0.1, 0]}>
        <sphereGeometry args={[0.55, 48, 48]} />
      </mesh>
      <mesh material={bodyMat} position={[0, 0.7, 0]} castShadow>
        <cylinderGeometry args={[0.95, 0.8, 0.3, 64]} />
      </mesh>
      <mesh material={bodyMat} position={[0, 1.2, 0]} castShadow>
        <coneGeometry args={[0.5, 0.7, 64]} />
      </mesh>
    </ExplodeGroup>
    </group>
  )
}
