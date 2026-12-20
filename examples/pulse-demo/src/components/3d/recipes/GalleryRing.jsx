import { useEffect, useMemo, useRef, useState } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { story } from '../ScrollStory'
import { makeDemoTexture } from './LiquidImage'
import { input } from '../input'

/**
 * RECIPE: 3D gallery ring
 * Cards arranged on a ring around the camera target. The ring turns with
 * scroll, cards lean toward the pointer and the hovered card lifts.
 * Use for work / portfolio / product lineups.
 *
 *   <GalleryRing items={[{ url: '/a.jpg', title: 'A' }, ...]} onSelect={(i) => ...} />
 *   <GalleryRing />                                    // procedural demo cards
 *
 * Needs <ScrollStory /> for scroll rotation (the ring still idles without it).
 * Keep to 5-10 cards. Textures should be <= 1024 px wide; compress to webp.
 */

const HUES = ['#4d73f2', '#ff2e93', '#19d3ff', '#e0b98a', '#8a5bff', '#59d6a0', '#f2a65a', '#6f93ff']

function Card({ texture, angle, radius, index, onSelect, hovered, setHovered }) {
  const ref = useRef(null)
  const lift = useRef(0)

  useFrame((state, delta) => {
    const g = ref.current
    if (!g) return
    const damp = 1 - Math.exp(-7 * delta)
    lift.current = THREE.MathUtils.lerp(lift.current, hovered === index ? 1 : 0, damp)
    g.scale.setScalar(1 + lift.current * 0.1)
    g.position.z = THREE.MathUtils.lerp(g.position.z, lift.current * 0.35, damp)
  })

  return (
    <group position={[Math.sin(angle) * radius, 0, Math.cos(angle) * radius]} rotation={[0, angle, 0]}>
      <group ref={ref}>
        <mesh
          onPointerOver={(e) => {
            e.stopPropagation()
            setHovered(index)
          }}
          onPointerOut={() => setHovered(-1)}
          onClick={() => onSelect?.(index)}
        >
          <planeGeometry args={[2.2, 1.4]} />
          <meshBasicMaterial map={texture} toneMapped={false} />
        </mesh>
      </group>
    </group>
  )
}

export default function GalleryRing({ items, count = 7, radius = 4.2, turns = 1, onSelect, position = [0, 0, 0] }) {
  const ring = useRef(null)
  const [hovered, setHovered] = useState(-1)
  const spin = useRef(0)

  const textures = useMemo(() => {
    if (items?.length) {
      const loader = new THREE.TextureLoader()
      return items.map((it) => {
        const t = loader.load(it.url)
        t.colorSpace = THREE.SRGBColorSpace
        return t
      })
    }
    return Array.from({ length: count }, (_, i) => makeDemoTexture(HUES[i % HUES.length], String(i + 1).padStart(2, '0')))
  }, [items, count])

  useEffect(() => () => textures.forEach((t) => t.dispose()), [textures])

  const n = textures.length

  useFrame((state, delta) => {
    const g = ring.current
    if (!g) return
    const damp = 1 - Math.exp(-4 * delta)
    const target = story.progress * Math.PI * 2 * turns
    spin.current = THREE.MathUtils.lerp(spin.current, target, damp)
    g.rotation.y = spin.current + state.clock.elapsedTime * 0.04
    g.rotation.x = THREE.MathUtils.lerp(g.rotation.x, -input.y * 0.08, damp)
    g.rotation.z = THREE.MathUtils.lerp(g.rotation.z, input.x * 0.04, damp)
  })

  return (
    <group position={position}>
      <group ref={ring}>
        {textures.map((t, i) => (
          <Card
            key={i}
            index={i}
            texture={t}
            angle={(i / n) * Math.PI * 2}
            radius={radius}
            onSelect={onSelect}
            hovered={hovered}
            setHovered={setHovered}
          />
        ))}
      </group>
    </group>
  )
}
