import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { story } from '../ScrollStory'
import { DEFAULT_PRESET } from '../presets'
import { input } from '../input'

/**
 * RECIPE: Floating shapes (depth set dressing)
 * A shell of small shapes drifting around the hero at different depths.
 * Near ones move more with the pointer than far ones, so the scene gets real
 * parallax depth. One InstancedMesh, one draw call, ~60 shapes.
 *
 *   <InstancedShapes preset={preset} />
 *   <InstancedShapes preset={preset} count={80} geometry="octahedron" spread={[5, 11]} />
 *
 * Keep them small and few: they frame the hero, they never compete with it.
 * geometry: 'icosahedron' | 'octahedron' | 'sphere' | 'torus' | 'box'
 */

function makeGeometry(kind) {
  switch (kind) {
    case 'octahedron': return new THREE.OctahedronGeometry(1, 0)
    case 'sphere': return new THREE.SphereGeometry(1, 24, 24)
    case 'torus': return new THREE.TorusGeometry(1, 0.38, 16, 32)
    case 'box': return new THREE.BoxGeometry(1.4, 1.4, 1.4)
    default: return new THREE.IcosahedronGeometry(1, 1)
  }
}

export default function InstancedShapes({
  preset = DEFAULT_PRESET,
  count = 56,
  geometry = 'icosahedron',
  spread = [5.2, 10.5],
  size = [0.06, 0.18],
}) {
  const n = typeof window !== 'undefined' && window.innerWidth < 768 ? Math.floor(count / 2) : count
  const mesh = useRef(null)
  const group = useRef(null)
  const dummy = useMemo(() => new THREE.Object3D(), [])

  const { geo, mat, items } = useMemo(() => {
    const m = preset.materials[0]
    const material = new THREE.MeshPhysicalMaterial({
      color: m.color,
      metalness: Math.max(m.metalness, 0.3),
      roughness: Math.max(m.roughness, 0.18),
      clearcoat: 0.6,
      emissive: m.emissive,
      emissiveIntensity: m.emissiveIntensity * 0.6,
      envMapIntensity: 1.2,
    })
    // Seeded RNG: same layout every load, so screenshots are reproducible
    // and a shape can never randomly land on a headline.
    let seed = 0x9e3779b9
    const rand = () => {
      seed |= 0; seed = (seed + 0x6d2b79f5) | 0
      let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296
    }
    const list = Array.from({ length: n }, () => {
      // Random direction on a shell around the hero.
      const u = rand() * 2 - 1
      const th = rand() * Math.PI * 2
      const r = spread[0] + rand() * (spread[1] - spread[0])
      const sq = Math.sqrt(1 - u * u)
      let x = sq * Math.cos(th) * r
      let y = u * r * 0.75
      let z = sq * Math.sin(th) * r
      if (z > 1.5 && Math.abs(x) < 3.2) z = -z // push away from the camera axis
      // TEXT ZONE: headlines occupy the central band on both sides across
      // chapters. Nothing may sit in |x| < 3.6, |y| < 2.4 in front of the
      // backdrop, or it will overlap type. Push such shapes out sideways.
      if (Math.abs(x) < 3.6 && Math.abs(y) < 2.4 && z > -3) {
        x = (x < 0 ? -1 : 1) * (3.6 + rand() * 1.6)
      }
      // NAV ZONE: the top-right holds the nav CTA pill. A shape drifting
      // behind it reads as a smudge on the button, so keep that corner clear.
      if (x > 2.4 && y > 1.7 && z > -3) {
        y = 1.7 - rand() * 1.2
      }
      return {
        base: new THREE.Vector3(x, y, z),
        scale: size[0] + rand() * (size[1] - size[0]),
        rot: new THREE.Vector3(rand() * 6, rand() * 6, rand() * 6),
        spin: new THREE.Vector3(rand() - 0.5, rand() - 0.5, rand() - 0.5).multiplyScalar(0.6),
        phase: rand() * Math.PI * 2,
        depth: r,
      }
    })
    return { geo: makeGeometry(geometry), mat: material, items: list }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [preset, n, geometry])

  useEffect(
    () => () => {
      geo.dispose()
      mat.dispose()
    },
    [geo, mat]
  )

  useFrame((state) => {
    const t = state.clock.elapsedTime
    const { x: px, y: py } = input
    if (group.current) {
      group.current.rotation.y = story.progress * 0.45 + t * 0.015 // small: a big swing rotates side shapes into the text zone
      group.current.rotation.x = Math.sin(story.progress * 3) * 0.08
    }
    items.forEach((it, i) => {
      const near = 1 - (it.depth - spread[0]) / (spread[1] - spread[0] + 0.001) // 1 = close shell
      dummy.position.set(
        it.base.x + px * near * 0.6 + Math.sin(t * 0.3 + it.phase) * 0.12,
        it.base.y + py * near * 0.4 + Math.cos(t * 0.27 + it.phase) * 0.14,
        it.base.z
      )
      dummy.rotation.set(it.rot.x + t * it.spin.x, it.rot.y + t * it.spin.y, it.rot.z + t * it.spin.z)
      dummy.scale.setScalar(it.scale * (0.8 + near * 0.6))
      dummy.updateMatrix()
      mesh.current.setMatrixAt(i, dummy.matrix)
    })
    mesh.current.instanceMatrix.needsUpdate = true
  })

  return (
    <group ref={group}>
      <instancedMesh ref={mesh} args={[geo, mat, n]} castShadow frustumCulled={false} />
    </group>
  )
}
