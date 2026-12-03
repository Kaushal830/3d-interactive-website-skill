import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { Center, Text3D } from '@react-three/drei'
import * as THREE from 'three'
import { DEFAULT_PRESET } from '../presets'
import { input } from '../input'
import { story } from '../ScrollStory'

/**
 * Extruded3DText: real geometry type with bevels, in the preset's material,
 * turning with scroll and the pointer. Use for a one-word brand statement.
 *
 *   <Extruded3DText preset={preset} text="ORBIT" size={0.9} />
 *
 * Copy assets/fonts/ to public/fonts/ (Inter Bold, OFL, ASCII only). For your own
 * brand font: node scripts/font-to-typeface.mjs Brand.ttf public/fonts/brand.typeface.json
 * and pass `fontUrl`. Keep text short: every glyph is real geometry.
 */
export default function Extruded3DText({ preset = DEFAULT_PRESET, text = 'ORBIT', size = 0.9, depth = 0.28, fontUrl = '/fonts/inter-bold.typeface.json', position = [0, 0, -0.5] }) {
  const group = useRef(null)
  const material = useMemo(() => {
    const m = new THREE.MeshPhysicalMaterial({ clearcoat: 1, envMapIntensity: 1.4 })
    // Flat letter faces mirror one bright spot of the studio environment, so soften the
    // preset's mirror finish or the type blows out to white under bloom.
    Object.assign(m, preset.base, { transmission: 0 })
    m.roughness = Math.max(preset.base.roughness ?? 0.2, 0.32)
    m.metalness = Math.min(preset.base.metalness ?? 1, 0.85)
    m.envMapIntensity = 0.75
    m.color = new THREE.Color(preset.materials[0].color).multiplyScalar(0.7)
    return m
  }, [preset])
  useEffect(() => () => material.dispose(), [material])

  useFrame((_, delta) => {
    const g = group.current
    if (!g) return
    const k = 1 - Math.exp(-4 * delta)
    g.rotation.y = THREE.MathUtils.lerp(g.rotation.y, input.x * 0.35 + Math.sin(story.progress * Math.PI * 2) * 0.25, k)
    g.rotation.x = THREE.MathUtils.lerp(g.rotation.x, -input.y * 0.2, k)
  })

  return (
    <group ref={group} position={position}>
      <Center>
        <Text3D font={fontUrl} size={size} height={depth} bevelEnabled bevelSize={0.014} bevelThickness={0.02} bevelSegments={5} curveSegments={12} material={material} castShadow>
          {text}
        </Text3D>
      </Center>
    </group>
  )
}
