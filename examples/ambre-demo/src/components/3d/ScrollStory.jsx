import { useEffect, useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { useLenisScrollTrigger } from './ScrollCamera'
import { DEFAULT_PRESET } from './presets'
import { input } from './input'

gsap.registerPlugin(ScrollTrigger)

/**
 * ScrollStory.jsx
 * Scroll choreography. One scroll progress value drives BOTH the camera and
 * the hero object (rotation, position, scale, material), so the object
 * changes as the story advances instead of a camera just orbiting a statue.
 * It also owns the intro fly-in that Loader.jsx triggers.
 *
 * Page contract: render exactly CHAPTERS.length full-height sections
 * (min-height 100vh) in the same order, inside the element you pass as
 * `triggerRef`. Edit CHAPTERS to change the story. Everything between two
 * chapters is interpolated with a smoothstep ease and a damped progress.
 *
 * Object material per chapter comes from the active preset (presets.js).
 * `cameras` replaces the per-chapter camera (use orbitPath()) for subjects
 * other than the hero knot; `distance` scales the camera away from its target.
 *
 * Usage (inside <SceneRig rig={false}>):
 *   <ScrollStory preset={preset} triggerRef={pageRef} />
 *   <InteractiveMesh />      // reads `story.object`
 *   <ParticleField />        // reads `story.particles`
 *
 * `story` is a module-level mutable singleton: read it inside useFrame only,
 * never in render. One scroll story per page.
 */

export const CHAPTERS = [
  {
    // 0. Hero: bottle right of the copy, label to camera, golden dust up
    camera: { position: [0, 0.35, 6.4], lookAt: [0, 0, 0], fov: 40 },
    object: {
      rotation: [0, -0.12, 0], position: [1.45, -0.05, 0], scale: 1,
    },
    particles: 1,
  },
  {
    // 1. The glass: bottle swings left and turns its shoulder to the light
    camera: { position: [-3.0, 0.9, 6.1], lookAt: [-0.5, 0.05, 0], fov: 38 },
    object: {
      rotation: [0.06, 2.55, 0], position: [-1.4, -0.05, 0], scale: 1.02,
    },
    particles: 0.55,
  },
  {
    // 2. The ritual: push in close on the cap as it lifts, label three-quarter
    camera: { position: [0.9, 0.75, 5.5], lookAt: [0.9, 0.3, 0], fov: 36 },
    object: {
      rotation: [-0.04, -0.5, 0], position: [1.35, -0.45, 0], scale: 1.1,
    },
    particles: 0.35,
  },
  {
    // 3. The dry-down: pull back, bottle left, full turn home, dust returns
    camera: { position: [0, 0.7, 7.2], lookAt: [0, -0.1, 0], fov: 40 },
    object: {
      rotation: [0, -6.4, 0], position: [-1.35, 0.05, 0], scale: 0.92,
    },
    particles: 1,
  },
]

const INTRO_OFFSET = new THREE.Vector3(-1.8, 1.4, 5.5)
const INTRO_FOV_BOOST = 12

const toColor = (c) => new THREE.Color(c)

/** Merge chapter geometry (camera, pose) with the preset's per-chapter material. */
export function buildWaypoints(preset = DEFAULT_PRESET) {
  return CHAPTERS.map((c, i) => {
    const m = preset.materials[Math.min(i, preset.materials.length - 1)]
    return {
      camera: c.camera,
      particles: c.particles,
      object: {
        rotation: c.object.rotation,
        position: [c.object.position[0], c.object.position[1] + preset.object.y, c.object.position[2]],
        scale: c.object.scale * preset.object.scale,
        color: toColor(m.color), emissive: toColor(m.emissive),
        roughness: m.roughness, metalness: m.metalness, iridescence: m.iridescence,
        emissiveIntensity: m.emissiveIntensity, transmission: m.transmission, thickness: m.thickness,
      },
    }
  })
}

const prepared = buildWaypoints(DEFAULT_PRESET)

export const story = {
  progress: 0,
  chapter: 0,
  local: 0,
  intro: 0, // 0 = before intro, 1 = done. Animated by startIntro().
  ready: false,
  object: {
    rotation: new THREE.Vector3(),
    position: new THREE.Vector3(),
    scale: 1,
    color: new THREE.Color(prepared[0].object.color),
    roughness: 0.12,
    metalness: 1,
    iridescence: 0.35,
    emissive: new THREE.Color(0, 0, 0),
    emissiveIntensity: 0,
    transmission: 0,
    thickness: 0,
  },
  particles: 1,
  portrait: false, // true on tall narrow screens: object is lifted and shrunk
}

/** Called by Loader when the curtain lifts. Runs the camera/object fly-in. */
export function startIntro() {
  if (story.ready) return
  story.ready = true
  const reduced =
    typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
  if (reduced) {
    story.intro = 1 // settle instantly: no fly-in for reduced-motion visitors
  } else {
    gsap.to(story, { intro: 1, duration: 2.6, ease: 'power3.out' })
  }
  window.dispatchEvent(new CustomEvent('story:ready'))
}

const _a = new THREE.Vector3()
const _b = new THREE.Vector3()
const _look = new THREE.Vector3()
const _pos = new THREE.Vector3()
const _colA = new THREE.Color()

/**
 * orbitPath(radius, { height, fov, swing })
 * A gentle 4-stop camera path at a constant distance, for subjects other
 * than the hero knot (galleries, wide products, images). Pass as `cameras`.
 */
export function orbitPath(radius = 7, { height = 0.6, fov = 40, swing = 28 } = {}) {
  return [0, swing, -swing * 0.7, 0].map((deg, i) => {
    const a = (deg * Math.PI) / 180
    return {
      position: [Math.sin(a) * radius, height + (i === 2 ? 0.6 : 0), Math.cos(a) * radius],
      lookAt: [0, 0, 0],
      fov,
    }
  })
}

export default function ScrollStory({
  triggerRef,
  parallax = 0.35,
  distance = 1,
  cameras,
  preset = DEFAULT_PRESET,
  waypoints: waypointsProp,
  fixedChapter = null, // number: hold that chapter's pose, ignore scroll (inner pages of a multi-page site)
  author = false, // true: do not move the camera (CameraAuthor recipe owns it)
}) {
  const waypoints = useMemo(() => {
    const base = waypointsProp || buildWaypoints(preset)
    return cameras ? base.map((w, i) => ({ ...w, camera: cameras[Math.min(i, cameras.length - 1)] })) : base
  }, [waypointsProp, preset, cameras])
  const { camera, set } = useThree()
  const raw = useLenisScrollTrigger(triggerRef)
  const smoothed = useRef(0)
  const reduceMotion = useMemo(
    () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches,
    []
  )

  // Stop rendering while the chapters are scrolled out of view (e.g. the page's
  // regular sections below). Saves battery and keeps long pages smooth.
  useEffect(() => {
    const el = triggerRef?.current
    if (!el || !('IntersectionObserver' in window)) return undefined
    const io = new IntersectionObserver(([entry]) => set({ frameloop: entry.isIntersecting ? 'always' : 'never' }), { rootMargin: '25% 0px' })
    io.observe(el)
    return () => {
      io.disconnect()
      set({ frameloop: 'always' })
    }
  }, [triggerRef, set])

  // No <Loader /> on the page? Start the intro ourselves so the camera, object and hero text still arrive.
  useEffect(() => {
    if (!document.querySelector('[data-loader]') && !story.ready) startIntro()
  }, [])

  // Negative priority: run before meshes so they read this frame's values.
  useFrame((state, delta) => {
    const damp = 1 - Math.exp(-(reduceMotion ? 12 : 5) * delta)
    const last = waypoints.length - 1
    const target = fixedChapter != null ? THREE.MathUtils.clamp(fixedChapter, 0, last) / last : raw.current
    smoothed.current = THREE.MathUtils.lerp(smoothed.current, target, damp)
    story.progress = smoothed.current

    const scaled = THREE.MathUtils.clamp(smoothed.current, 0, 1) * last
    const i = Math.min(Math.floor(scaled), last - 1)
    const t = scaled - i
    const e = t * t * (3 - 2 * t)
    story.chapter = i + (t > 0.5 ? 1 : 0)
    story.local = e

    const A = waypoints[i]
    const B = waypoints[i + 1]

    // Camera
    _pos.fromArray(A.camera.position).lerp(_a.fromArray(B.camera.position), e)
    _look.fromArray(A.camera.lookAt).lerp(_b.fromArray(B.camera.lookAt), e)
    // `distance` scales the camera away from what it looks at: >1 pulls back for wide subjects.
    _pos.sub(_look).multiplyScalar(distance).add(_look)
    const introE = story.intro
    _pos.addScaledVector(INTRO_OFFSET, 1 - introE)
    // Pointer parallax, damped by the same step so it never snaps.
    _pos.x += input.x * parallax * introE
    _pos.y += input.y * parallax * 0.6 * introE
    const fov = THREE.MathUtils.lerp(A.camera.fov, B.camera.fov, e) + INTRO_FOV_BOOST * (1 - introE)
    if (!author) {
      camera.position.lerp(_pos, 1 - Math.exp(-9 * delta))
      camera.lookAt(_look)
      if (Math.abs(camera.fov - fov) > 0.01) {
        camera.fov = fov
        camera.updateProjectionMatrix()
      }
    }

    // Object state
    const o = story.object
    o.rotation.fromArray(A.object.rotation).lerp(_a.fromArray(B.object.rotation), e)
    o.position.fromArray(A.object.position).lerp(_a.fromArray(B.object.position), e)
    o.scale = THREE.MathUtils.lerp(A.object.scale, B.object.scale, e)
    o.color.copy(A.object.color).lerp(B.object.color, e)
    o.roughness = THREE.MathUtils.lerp(A.object.roughness, B.object.roughness, e)
    o.metalness = THREE.MathUtils.lerp(A.object.metalness, B.object.metalness, e)
    o.iridescence = THREE.MathUtils.lerp(A.object.iridescence, B.object.iridescence, e)
    o.emissive.copy(_colA.copy(A.object.emissive)).lerp(B.object.emissive, e)
    o.emissiveIntensity = THREE.MathUtils.lerp(A.object.emissiveIntensity, B.object.emissiveIntensity, e)
    o.transmission = THREE.MathUtils.lerp(A.object.transmission, B.object.transmission, e)
    o.thickness = THREE.MathUtils.lerp(A.object.thickness, B.object.thickness, e)
    story.particles = THREE.MathUtils.lerp(A.particles, B.particles, e)

    // Portrait screens: lift the object into the top half so copy sits below it.
    story.portrait = state.size.width / state.size.height < 0.8
    if (story.portrait) {
      o.position.x *= 0.15
      o.position.y += 1.15
      o.scale *= 0.7
    }
  }, -1)

  return null
}

/**
 * useChapterReveals(containerRef)
 * DOM side of the story. Elements with [data-reveal] inside each
 * <section data-chapter> fade/slide in when the section is entered (and
 * reverse on leave). Hero elements wait for the intro ('story:ready').
 */
export function useChapterReveals(containerRef) {
  useEffect(() => {
    const root = containerRef?.current
    if (!root) return undefined
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      // Static, fully visible copy. No reveal/hide animation at all.
      gsap.set(root.querySelectorAll('[data-reveal]'), { y: 0, opacity: 1 })
      return undefined
    }
    const ctx = gsap.context(() => {
      const sections = gsap.utils.toArray('[data-chapter]', root)
      sections.forEach((section, index) => {
        const items = section.querySelectorAll('[data-reveal]')
        if (!items.length) return
        gsap.set(items, { y: 48, opacity: 0 })
        const play = () =>
          gsap.to(items, {
            y: 0, opacity: 1, duration: 1.0, ease: 'power3.out', stagger: 0.09, overwrite: true,
          })
        const hide = () =>
          gsap.to(items, { y: -24, opacity: 0, duration: 0.5, ease: 'power2.in', overwrite: true })

        if (index === 0) {
          const start = () => play()
          if (story.ready) start()
          else window.addEventListener('story:ready', start, { once: true })
          ScrollTrigger.create({ trigger: section, start: 'bottom 60%', onEnter: hide, onLeaveBack: () => story.ready && play() })
        } else {
          ScrollTrigger.create({
            trigger: section, start: 'top 62%', end: 'bottom 38%',
            onEnter: play, onEnterBack: play, onLeave: hide, onLeaveBack: hide,
          })
        }
      })
    }, root)
    return () => ctx.revert()
  }, [containerRef])
}
