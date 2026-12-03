import { useEffect, useMemo, useRef, useState } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js'
import { story } from './ScrollStory'
import { DEFAULT_PRESET } from './presets'
import { input } from './input'

/**
 * InteractiveMesh.jsx
 * The hero object. Loads any .glb (plain or meshopt-compressed), auto-centers
 * and scales it to a standard size so a new model drops in without tuning,
 * then follows the pointer with lerped rotation and the scroll story.
 *
 * Material modes:
 *   keepMaterials={false} (default)  preset material (chrome, glass, clay, neon,
 *                                    ceramic) animated by `story.object` per chapter.
 *   keepMaterials={true}             keep the model's own PBR textures
 *                                    (use for real product or character models).
 *
 * Falls back to a procedural torus-knot in the same material if the file is
 * missing, so first paint never waits on the download.
 *
 * Usage:
 *   <InteractiveMesh />
 *   <InteractiveMesh modelPath="/assets/product.glb" keepMaterials fitSize={3} />
 */

const CHROME_PARAMS = {
  color: new THREE.Color('#e8eaee'),
  metalness: 1,
  roughness: 0.12,
  // Never combine metalness 1 with transmission: it renders black.
  transmission: 0,
  clearcoat: 1,
  clearcoatRoughness: 0.08,
  iridescence: 0.35,
  iridescenceIOR: 1.3,
  envMapIntensity: 1.4,
}

function useChromeMaterial(preset) {
  const material = useMemo(() => {
    const mt = new THREE.MeshPhysicalMaterial(CHROME_PARAMS)
    Object.assign(mt, preset.base)
    if (preset.base.attenuationColor) mt.attenuationColor = new THREE.Color(preset.base.attenuationColor)
    if (preset.base.sheenColor) mt.sheenColor = new THREE.Color(preset.base.sheenColor)
    return mt
  }, [preset])
  useEffect(() => () => material.dispose(), [material])
  return material
}

function ProceduralSculpture({ material }) {
  const geometry = useMemo(() => new THREE.TorusKnotGeometry(1, 0.34, 360, 48, 2, 3), [])
  useEffect(() => () => geometry.dispose(), [geometry])
  return <mesh geometry={geometry} material={material} castShadow receiveShadow />
}

function fitToSize(object, size) {
  const box = new THREE.Box3().setFromObject(object)
  const dims = box.getSize(new THREE.Vector3())
  const center = box.getCenter(new THREE.Vector3())
  const max = Math.max(dims.x, dims.y, dims.z) || 1
  const k = size / max
  object.position.sub(center) // center on origin
  const holder = new THREE.Group()
  holder.add(object)
  holder.scale.setScalar(k)
  return holder
}

function LoadedModel({ url, material, keepMaterials, fitSize, onError }) {
  const [object, setObject] = useState(null)

  useEffect(() => {
    let cancelled = false
    const loader = new GLTFLoader()
    loader.setMeshoptDecoder(MeshoptDecoder)
    loader.load(
      url,
      (gltf) => {
        if (cancelled) return
        gltf.scene.traverse((child) => {
          if (!child.isMesh) return
          if (!keepMaterials) child.material = material
          // Some exports ship without normals; chrome renders flat grey without them.
          if (!child.geometry.attributes.normal) child.geometry.computeVertexNormals()
          child.castShadow = true
          child.receiveShadow = true
        })
        setObject(fitToSize(gltf.scene, fitSize))
      },
      undefined,
      () => {
        if (!cancelled) onError()
      }
    )
    return () => {
      cancelled = true
    }
  }, [url, material, keepMaterials, fitSize, onError])

  if (!object) return <ProceduralSculpture material={material} />
  return <primitive object={object} />
}

export default function InteractiveMesh({
  preset = DEFAULT_PRESET,
  modelPath = '/assets/hero-sculpture.glb',
  keepMaterials = false,
  fitSize = 3.3,
  scale = 1,
  floatAmplitude = 0.12,
  rotationSpeed = 0.18,
  choreographed = true,
}) {
  const group = useRef(null)
  const material = useChromeMaterial(preset)
  const [failed, setFailed] = useState(false)
  const spin = useRef(0)
  const hover = useRef({ target: 0, value: 0 })

  useFrame((state, delta) => {
    if (!group.current) return
    const g = group.current
    spin.current += delta * rotationSpeed
    const { x, y } = input
    const damp = 1 - Math.exp(-3.5 * delta)
    const o = choreographed ? story.object : null

    const introIn = choreographed ? 0.55 + 0.45 * story.intro : 1

    g.rotation.y = THREE.MathUtils.lerp(g.rotation.y, spin.current + x * 0.55 + (o ? o.rotation.y : 0), damp)
    g.rotation.x = THREE.MathUtils.lerp(g.rotation.x, -y * 0.35 + (o ? o.rotation.x : 0), damp)
    g.rotation.z = THREE.MathUtils.lerp(g.rotation.z, o ? o.rotation.z : 0, damp)

    const bob = Math.sin(state.clock.elapsedTime * 0.8) * floatAmplitude
    g.position.x = THREE.MathUtils.lerp(g.position.x, o ? o.position.x : 0, damp)
    g.position.y = THREE.MathUtils.lerp(g.position.y, (o ? o.position.y : 0) + bob, damp)
    g.position.z = THREE.MathUtils.lerp(g.position.z, o ? o.position.z : 0, damp)

    hover.current.value = THREE.MathUtils.lerp(hover.current.value, hover.current.target, damp)
    const h = hover.current.value
    const targetScale = scale * (o ? o.scale : 1) * introIn * (1 + Math.max(0, 1 - Math.hypot(x, y)) * 0.04) * (1 + h * 0.05) * (1 + input.pulse * 0.07)
    g.scale.setScalar(THREE.MathUtils.lerp(g.scale.x, targetScale, damp))

    if (o && !keepMaterials) {
      // story.object is already smoothed, so copy straight across.
      material.color.copy(o.color)
      material.roughness = o.roughness
      material.metalness = o.metalness
      material.iridescence = o.iridescence
      material.emissive.copy(o.emissive)
      material.emissiveIntensity = o.emissiveIntensity + h * 0.18 // glow on hover
      material.transmission = o.transmission
      material.thickness = o.thickness
    }
  })

  return (
    <group
      ref={group}
      onPointerOver={() => {
        hover.current.target = 1
        document.body.style.cursor = 'pointer'
      }}
      onPointerOut={() => {
        hover.current.target = 0
        document.body.style.cursor = ''
      }}
    >
      {failed || !modelPath ? (
        <ProceduralSculpture material={material} />
      ) : (
        <LoadedModel
          url={modelPath}
          material={material}
          keepMaterials={keepMaterials}
          fitSize={fitSize}
          onError={() => setFailed(true)}
        />
      )}
    </group>
  )
}
