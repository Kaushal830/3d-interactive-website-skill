import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { story } from './components/3d/ScrollStory'
import { input } from './components/3d/input'

/**
 * PulseWatch.jsx — the PULSE hero model, built entirely from code geometry
 * (no external model, texture or font files; MIT, same as this repo).
 * Rounded-rect extruded case, canvas-drawn emissive watch face, crown and
 * side button, strap extruded along a curve, glass layer, sensor back.
 * Driven by ScrollStory's `story.object` pose, like InteractiveMesh, but
 * without continuous spin so the face stays readable.
 */

function roundedRectShape(w, h, r) {
  const s = new THREE.Shape()
  const x = -w / 2
  const y = -h / 2
  s.moveTo(x + r, y)
  s.lineTo(x + w - r, y)
  s.quadraticCurveTo(x + w, y, x + w, y + r)
  s.lineTo(x + w, y + h - r)
  s.quadraticCurveTo(x + w, y + h, x + w - r, y + h)
  s.lineTo(x + r, y + h)
  s.quadraticCurveTo(x, y + h, x, y + h - r)
  s.lineTo(x, y + r)
  s.quadraticCurveTo(x, y, x + r, y)
  return s
}

function roundedRectPath(w, h, r) {
  const p = new THREE.Path()
  const x = -w / 2
  const y = -h / 2
  p.moveTo(x + r, y)
  p.lineTo(x + w - r, y)
  p.quadraticCurveTo(x + w, y, x + w, y + r)
  p.lineTo(x + w, y + h - r)
  p.quadraticCurveTo(x + w, y + h, x + w - r, y + h)
  p.lineTo(x + r, y + h)
  p.quadraticCurveTo(x, y + h, x, y + h - r)
  p.lineTo(x, y + r)
  p.quadraticCurveTo(x, y, x + r, y)
  return p
}

/** Watch face drawn in code: time, activity ring, heart rate, ECG trace. */
function makeFaceTexture() {
  const W = 640
  const H = 800
  const canvas = document.createElement('canvas')
  canvas.width = W
  canvas.height = H
  const ctx = canvas.getContext('2d')
  const r = 150
  ctx.beginPath()
  ctx.roundRect(2, 2, W - 4, H - 4, r)
  ctx.clip()
  const bg = ctx.createRadialGradient(W * 0.5, H * 0.34, 60, W * 0.5, H * 0.55, 620)
  bg.addColorStop(0, '#06222d')
  bg.addColorStop(0.55, '#03131b')
  bg.addColorStop(1, '#02090d')
  ctx.fillStyle = bg
  ctx.fillRect(0, 0, W, H)

  // Activity ring behind the time
  ctx.lineCap = 'round'
  ctx.strokeStyle = 'rgba(45, 226, 230, 0.16)'
  ctx.lineWidth = 26
  ctx.beginPath()
  ctx.arc(W / 2, 330, 218, 0, Math.PI * 2)
  ctx.stroke()
  ctx.strokeStyle = '#2de2e6'
  ctx.shadowColor = '#2de2e6'
  ctx.shadowBlur = 26
  ctx.beginPath()
  ctx.arc(W / 2, 330, 218, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * 0.78)
  ctx.stroke()
  ctx.shadowBlur = 0
  ctx.strokeStyle = 'rgba(20, 240, 190, 0.9)'
  ctx.lineWidth = 16
  ctx.beginPath()
  ctx.arc(W / 2, 330, 182, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * 0.56)
  ctx.stroke()

  ctx.textAlign = 'center'
  ctx.fillStyle = '#7df3f5'
  ctx.font = '600 34px system-ui, sans-serif'
  ctx.fillText('TUE 20 DEC', W / 2, 238)
  ctx.fillStyle = '#ffffff'
  ctx.font = '700 168px system-ui, sans-serif'
  ctx.fillText('09:41', W / 2, 392)
  ctx.fillStyle = 'rgba(210, 245, 248, 0.78)'
  ctx.font = '500 36px system-ui, sans-serif'
  ctx.fillText('8,412 steps', W / 2, 462)

  // ECG trace
  ctx.strokeStyle = '#2de2e6'
  ctx.lineWidth = 7
  ctx.shadowColor = '#2de2e6'
  ctx.shadowBlur = 18
  ctx.beginPath()
  const ecg = [[70, 610], [180, 610], [215, 610], [245, 548], [285, 668], [315, 610], [420, 610], [450, 562], [478, 610], [570, 610]]
  ecg.forEach(([px, py], i) => (i === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py)))
  ctx.stroke()
  ctx.shadowBlur = 0

  ctx.textAlign = 'left'
  ctx.fillStyle = '#ff5d73'
  ctx.font = '700 54px system-ui, sans-serif'
  ctx.fillText('♥ 72', 66, 716)
  ctx.fillStyle = 'rgba(210, 245, 248, 0.65)'
  ctx.font = '500 30px system-ui, sans-serif'
  ctx.fillText('bpm', 252, 716)
  ctx.textAlign = 'right'
  ctx.fillStyle = '#14f0be'
  ctx.font = '700 54px system-ui, sans-serif'
  ctx.fillText('98%', W - 66, 716)
  ctx.fillStyle = 'rgba(210, 245, 248, 0.65)'
  ctx.font = '500 30px system-ui, sans-serif'
  ctx.fillText('SpO₂', W - 66, 752)

  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.anisotropy = 8
  return tex
}

const strapCurve = () =>
  new THREE.CatmullRomCurve3(
    [
      [0, 1.02, -0.04], [0, 1.72, -0.16], [0, 2.12, -0.78], [0, 1.94, -1.66],
      [0, 0.95, -2.18], [0, 0, -2.3], [0, -0.95, -2.18], [0, -1.94, -1.66],
      [0, -2.12, -0.78], [0, -1.72, -0.16], [0, -1.02, -0.04],
    ].map((p) => new THREE.Vector3(...p))
  )

function strapGeometry(width, thickness) {
  const shape = new THREE.Shape()
  shape.moveTo(-width / 2, -thickness / 2)
  shape.lineTo(width / 2, -thickness / 2)
  shape.lineTo(width / 2, thickness / 2)
  shape.lineTo(-width / 2, thickness / 2)
  shape.closePath()
  return new THREE.ExtrudeGeometry(shape, {
    steps: 96, bevelEnabled: false, extrudePath: strapCurve(),
  })
}

export default function PulseWatch() {
  const group = useRef(null)
  const hover = useRef({ target: 0, value: 0 })

  const parts = useMemo(() => {
    const caseGeo = new THREE.ExtrudeGeometry(roundedRectShape(1.86, 2.28, 0.52), {
      depth: 0.34, bevelEnabled: true, bevelThickness: 0.09, bevelSize: 0.07,
      bevelSegments: 6, curveSegments: 36,
    })
    caseGeo.translate(0, 0, -0.17)
    const bezelShape = roundedRectShape(1.74, 2.16, 0.47)
    bezelShape.holes.push(roundedRectPath(1.58, 2.0, 0.4))
    const bezelGeo = new THREE.ExtrudeGeometry(bezelShape, {
      depth: 0.05, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.025,
      bevelSegments: 3, curveSegments: 36,
    })
    const glassGeo = new THREE.ShapeGeometry(roundedRectShape(1.66, 2.08, 0.44), 36)
    const backGeo = new THREE.ExtrudeGeometry(roundedRectShape(1.58, 2.0, 0.44), {
      depth: 0.05, bevelEnabled: true, bevelThickness: 0.04, bevelSize: 0.035,
      bevelSegments: 3, curveSegments: 36,
    })
    return {
      caseGeo, bezelGeo, glassGeo, backGeo,
      strapGeo: strapGeometry(1.42, 0.13),
      stripeGeo: strapGeometry(0.17, 0.152),
      face: makeFaceTexture(),
    }
  }, [])
  useEffect(() => () => {
    Object.values(parts).forEach((p) => p.dispose && p.dispose())
  }, [parts])

  useFrame((state, delta) => {
    if (!group.current) return
    const g = group.current
    const damp = 1 - Math.exp(-3.5 * delta)
    const o = story.object
    const sway = Math.sin(state.clock.elapsedTime * 0.55) * 0.045
    g.rotation.y = THREE.MathUtils.lerp(g.rotation.y, o.rotation.y + sway + input.x * 0.28, damp)
    g.rotation.x = THREE.MathUtils.lerp(g.rotation.x, o.rotation.x - input.y * 0.16, damp)
    g.rotation.z = THREE.MathUtils.lerp(g.rotation.z, o.rotation.z, damp)
    const bob = Math.sin(state.clock.elapsedTime * 0.8) * 0.055
    g.position.x = THREE.MathUtils.lerp(g.position.x, o.position.x, damp)
    g.position.y = THREE.MathUtils.lerp(g.position.y, o.position.y + bob, damp)
    g.position.z = THREE.MathUtils.lerp(g.position.z, o.position.z, damp)
    hover.current.value = THREE.MathUtils.lerp(hover.current.value, hover.current.target, damp)
    const introIn = 0.55 + 0.45 * story.intro
    const target = 0.8 * o.scale * introIn * (1 + hover.current.value * 0.035 + input.pulse * 0.05)
    g.scale.setScalar(THREE.MathUtils.lerp(g.scale.x, target, damp))
  })

  return (
    <group
      ref={group}
      onPointerOver={() => { hover.current.target = 1; document.body.style.cursor = 'pointer' }}
      onPointerOut={() => { hover.current.target = 0; document.body.style.cursor = '' }}
    >
      {/* strap + centre stripe */}
      <mesh geometry={parts.strapGeo} castShadow receiveShadow>
        <meshStandardMaterial color="#0a1e24" roughness={0.66} metalness={0.05} envMapIntensity={0.7} />
      </mesh>
      <mesh geometry={parts.stripeGeo}>
        <meshStandardMaterial color="#0d4a54" roughness={0.4} emissive="#083a42" emissiveIntensity={0.55} />
      </mesh>
      {/* strap adjustment holes, lower front */}
      {[-1.42, -1.66, -1.9].map((y, i) => (
        <mesh key={y} position={[0, y, 0.02 - i * 0.1]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.052, 0.052, 0.2, 20]} />
          <meshStandardMaterial color="#04141a" roughness={0.8} />
        </mesh>
      ))}

      {/* case */}
      <mesh geometry={parts.caseGeo} castShadow receiveShadow>
        <meshStandardMaterial color="#39414b" roughness={0.3} metalness={0.92} envMapIntensity={1.25} />
      </mesh>
      {/* lugs */}
      {[1.12, -1.12].map((y) => (
        <mesh key={y} position={[0, y, -0.06]} castShadow>
          <boxGeometry args={[1.46, 0.3, 0.3]} />
          <meshStandardMaterial color="#2c333c" roughness={0.34} metalness={0.9} envMapIntensity={1.1} />
        </mesh>
      ))}
      {/* bezel, screen, glass */}
      <mesh geometry={parts.bezelGeo} position={[0, 0, 0.21]}>
        <meshStandardMaterial color="#0b0f13" roughness={0.16} metalness={0.65} envMapIntensity={1.3} />
      </mesh>
      <mesh position={[0, 0, 0.274]} renderOrder={1}>
        <planeGeometry args={[1.58, 2.0]} />
        <meshBasicMaterial map={parts.face} transparent toneMapped={false} color={[1.12, 1.12, 1.12]} />
      </mesh>
      <mesh geometry={parts.glassGeo} position={[0, 0, 0.298]} renderOrder={2}>
        <meshBasicMaterial color="#dffcff" transparent opacity={0.03} depthWrite={false} />
      </mesh>

      {/* crown + cyan ring */}
      <group position={[0.99, 0.56, 0]}>
        <mesh rotation={[0, 0, Math.PI / 2]} castShadow>
          <cylinderGeometry args={[0.175, 0.175, 0.2, 36]} />
          <meshStandardMaterial color="#454f5a" roughness={0.28} metalness={0.95} envMapIntensity={1.3} />
        </mesh>
        {[-0.055, 0, 0.055].map((dx) => (
          <mesh key={dx} position={[dx, 0, 0]} rotation={[0, Math.PI / 2, 0]}>
            <torusGeometry args={[0.176, 0.012, 10, 40]} />
            <meshStandardMaterial color="#1c222a" roughness={0.4} metalness={0.8} />
          </mesh>
        ))}
        <mesh position={[0.105, 0, 0]} rotation={[0, Math.PI / 2, 0]}>
          <torusGeometry args={[0.13, 0.02, 12, 44]} />
          <meshStandardMaterial color="#2de2e6" emissive="#2de2e6" emissiveIntensity={1.6} toneMapped={false} />
        </mesh>
      </group>
      {/* side button */}
      <mesh position={[0.94, -0.38, 0]} scale={[0.55, 1, 0.62]} castShadow>
        <capsuleGeometry args={[0.1, 0.42, 8, 20]} />
        <meshStandardMaterial color="#454f5a" roughness={0.3} metalness={0.95} envMapIntensity={1.25} />
      </mesh>
      {/* speaker slots, left edge */}
      {[0.34, 0.14, -0.06].map((y) => (
        <mesh key={y} position={[-0.95, y, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.028, 0.028, 0.08, 14]} />
          <meshStandardMaterial color="#0a0e12" roughness={0.7} />
        </mesh>
      ))}

      {/* sensor back */}
      <mesh geometry={parts.backGeo} position={[0, 0, -0.34]} rotation={[0, Math.PI, 0]}>
        <meshStandardMaterial color="#0d1218" roughness={0.24} metalness={0.7} envMapIntensity={1.1} />
      </mesh>
      <mesh position={[0, 0, -0.36]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.54, 0.58, 0.09, 48]} />
        <meshStandardMaterial color="#0a1218" roughness={0.14} metalness={0.4} envMapIntensity={1.4} />
      </mesh>
      <mesh position={[0, 0, -0.412]} rotation={[0, Math.PI, 0]}>
        <torusGeometry args={[0.4, 0.022, 12, 56]} />
        <meshStandardMaterial color="#14f0be" emissive="#14f0be" emissiveIntensity={1.5} toneMapped={false} />
      </mesh>
      {[[0, 0], [0.24, 0], [-0.24, 0], [0, 0.24], [0, -0.24]].map(([x, y], i) => (
        <mesh key={i} position={[x, y, -0.415]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[i === 0 ? 0.11 : 0.07, i === 0 ? 0.11 : 0.07, 0.03, 24]} />
          <meshStandardMaterial
            color={i === 0 ? '#2de2e6' : '#14f0be'}
            emissive={i === 0 ? '#2de2e6' : '#14f0be'}
            emissiveIntensity={1.7}
            toneMapped={false}
          />
        </mesh>
      ))}
    </group>
  )
}
