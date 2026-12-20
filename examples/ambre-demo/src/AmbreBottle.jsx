import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { RoundedBox } from '@react-three/drei'
import * as THREE from 'three'
import { story } from './components/3d/ScrollStory'
import { input } from './components/3d/input'

/**
 * AmbreBottle.jsx — the AMBRE hero, built entirely from code geometry.
 * No external model, texture or font: a clearcoat glass shell (fake glass,
 * no transmission pass), an opaque amber liquid volume inside it, a
 * lathe-profile neck, a brushed
 * gold cap, a dip tube, and a label drawn on a canvas at runtime.
 * Licence: MIT, same as this repo (see README "The hero model").
 *
 * It reads the scroll story the same way InteractiveMesh does
 * (story.object rotation / position / scale), so ScrollStory CHAPTERS poses
 * drive it. Two chapter beats are layered on top: the liquid glows warmer
 * as the story's emissive channel rises, and the cap lifts and settles
 * around the third chapter ("the ritual").
 */

function makeLabelTexture() {
  const canvas = document.createElement('canvas')
  canvas.width = 512
  canvas.height = 640
  const ctx = canvas.getContext('2d')
  ctx.fillStyle = '#f3e6c8'
  ctx.fillRect(0, 0, 512, 640)
  ctx.strokeStyle = '#a97c3f'
  ctx.lineWidth = 3
  ctx.strokeRect(26, 26, 460, 588)
  ctx.lineWidth = 1
  ctx.strokeRect(40, 40, 432, 560)
  ctx.fillStyle = '#3a220c'
  ctx.textAlign = 'center'
  const serif = 'Georgia, "Times New Roman", serif'
  try { ctx.letterSpacing = '14px' } catch { /* older canvas: spacing is decorative */ }
  ctx.font = `64px ${serif}`
  ctx.fillText('AMBRE', 263, 218)
  try { ctx.letterSpacing = '6px' } catch { /* decorative */ }
  ctx.font = `italic 30px ${serif}`
  ctx.fillStyle = '#6e4514'
  ctx.fillText('ambre fumé', 259, 282)
  ctx.strokeStyle = '#a97c3f'
  ctx.beginPath()
  ctx.moveTo(176, 336)
  ctx.lineTo(336, 336)
  ctx.stroke()
  ctx.fillStyle = '#3a220c'
  ctx.font = `26px ${serif}`
  ctx.fillText('EAU DE PARFUM', 259, 412)
  ctx.font = `24px ${serif}`
  ctx.fillStyle = '#6e4514'
  ctx.fillText('50 ml ℮ 1.7 fl oz', 259, 478)
  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.anisotropy = 8
  return tex
}

export default function AmbreBottle() {
  const group = useRef(null)
  const cap = useRef(null)
  const hover = useRef({ target: 0, value: 0 })

  const mats = useMemo(() => {
    // Fake glass, not transmission: a transmission pass stalls software-GL
    // (headless verify never finishes a frame) and costs a full scene
    // re-render on real GPUs. A clearcoat transparent shell over the opaque
    // liquid reads as polished glass in this warm, bright scene.
    const glass = new THREE.MeshPhysicalMaterial({
      color: '#f7e3bc',
      metalness: 0,
      roughness: 0.05,
      transparent: true,
      opacity: 0.13,
      depthWrite: false,
      clearcoat: 1,
      clearcoatRoughness: 0.05,
      envMapIntensity: 1.8,
      specularIntensity: 1.2,
    })
    // Standard (not physical) materials for liquid/gold: clearcoat BRDF over
    // this much screen area stalls software-GL; the glass shell keeps the
    // physical material where it earns its keep.
    const liquid = new THREE.MeshStandardMaterial({
      color: '#713604',
      metalness: 0,
      roughness: 0.35,
      emissive: new THREE.Color('#5e2c00'),
      emissiveIntensity: 0.3,
      envMapIntensity: 0.25,
    })
    const gold = new THREE.MeshStandardMaterial({
      color: '#8a5f1a',
      metalness: 1,
      roughness: 0.5,
      envMapIntensity: 0.85,
    })
    const goldDark = gold.clone()
    goldDark.color = new THREE.Color('#6e4e16')
    goldDark.roughness = 0.48
    const label = new THREE.MeshStandardMaterial({
      map: makeLabelTexture(), color: '#e2d2ae', roughness: 0.9, metalness: 0,
    })
    const tube = new THREE.MeshPhysicalMaterial({
      color: '#fff6e6', roughness: 0.4, transparent: true, opacity: 0.4, envMapIntensity: 0.6,
    })
    return { glass, liquid, gold, goldDark, label, tube }
  }, [])
  useEffect(() => () => Object.values(mats).forEach((m) => { m.map?.dispose(); m.dispose() }), [mats])

  // Lathe profile for the shoulder + neck: wide flare into the body, narrow neck.
  const neckGeo = useMemo(() => {
    const pts = [
      [0.001, 0], [0.42, 0], [0.45, 0.06], [0.35, 0.2], [0.28, 0.34],
      [0.26, 0.46], [0.26, 0.62], [0.29, 0.68], [0.29, 0.74], [0.001, 0.74],
    ].map(([x, y]) => new THREE.Vector2(x, y))
    return new THREE.LatheGeometry(pts, 64)
  }, [])
  useEffect(() => () => neckGeo.dispose(), [neckGeo])

  useFrame((state, delta) => {
    const g = group.current
    if (!g) return
    const damp = 1 - Math.exp(-3.5 * delta)
    const o = story.object
    const t = state.clock.elapsedTime
    const sway = Math.sin(t * 0.45) * 0.07

    g.rotation.y = THREE.MathUtils.lerp(g.rotation.y, o.rotation.y + sway + input.x * 0.4, damp)
    g.rotation.x = THREE.MathUtils.lerp(g.rotation.x, o.rotation.x - input.y * 0.22, damp)
    g.rotation.z = THREE.MathUtils.lerp(g.rotation.z, o.rotation.z, damp)

    const bob = Math.sin(t * 0.8) * 0.05
    g.position.x = THREE.MathUtils.lerp(g.position.x, o.position.x, damp)
    g.position.y = THREE.MathUtils.lerp(g.position.y, o.position.y + bob, damp)
    g.position.z = THREE.MathUtils.lerp(g.position.z, o.position.z, damp)

    hover.current.value = THREE.MathUtils.lerp(hover.current.value, hover.current.target, damp)
    const introIn = 0.55 + 0.45 * story.intro
    const targetScale = o.scale * introIn * (1 + hover.current.value * 0.04) * (1 + input.pulse * 0.05)
    g.scale.setScalar(THREE.MathUtils.lerp(g.scale.x, targetScale, damp))

    // Chapter beats: liquid warmth follows the story emissive channel;
    // the cap lifts around the third chapter and settles for the finale.
    mats.liquid.emissiveIntensity = 0.2 + o.emissiveIntensity * 0.55
    if (cap.current) {
      const lift = Math.exp(-(((story.progress - 0.66) / 0.14) ** 2))
      cap.current.position.y = THREE.MathUtils.lerp(cap.current.position.y, lift * 0.42, damp)
      cap.current.rotation.y = lift * 0.35
    }
  })

  return (
    <group
      ref={group}
      onPointerOver={() => { hover.current.target = 1; document.body.style.cursor = 'pointer' }}
      onPointerOut={() => { hover.current.target = 0; document.body.style.cursor = '' }}
    >
      {/* Glass body */}
      <RoundedBox args={[1.5, 2.0, 0.85]} radius={0.09} smoothness={6} position={[0, -0.55, 0]} material={mats.glass} renderOrder={3} />
      {/* Amber liquid volume */}
      <RoundedBox args={[1.34, 1.76, 0.7]} radius={0.07} smoothness={6} position={[0, -0.63, 0]} material={mats.liquid} />
      {/* Dip tube + spray stem, seen through the glass */}
      <mesh position={[0, -0.28, 0]} material={mats.tube} renderOrder={2}>
        <cylinderGeometry args={[0.032, 0.032, 2.05, 16]} />
      </mesh>
      <mesh position={[0, 0.72, 0]} material={mats.goldDark}>
        <cylinderGeometry args={[0.085, 0.085, 0.34, 32]} />
      </mesh>
      {/* Shoulder and neck */}
      <mesh geometry={neckGeo} material={mats.glass} position={[0, 0.42, 0]} renderOrder={3} />
      {/* Gold collar */}
      <mesh position={[0, 1.02, 0]} material={mats.gold}>
        <cylinderGeometry args={[0.31, 0.31, 0.16, 64]} />
      </mesh>
      {/* Cap (lifts in chapter three) */}
      <group ref={cap}>
        <RoundedBox args={[0.8, 0.74, 0.8]} radius={0.06} smoothness={6} position={[0, 1.47, 0]} material={mats.gold} castShadow />
        <RoundedBox args={[0.84, 0.07, 0.84]} radius={0.03} smoothness={4} position={[0, 1.13, 0]} material={mats.goldDark} />
      </group>
      {/* Label */}
      <mesh position={[0, -0.55, 0.432]} material={mats.label}>
        <planeGeometry args={[0.94, 1.18]} />
      </mesh>
    </group>
  )
}
