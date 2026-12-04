import { Suspense, lazy, useEffect, useMemo, useRef } from 'react'
import SceneShell from './components/3d/SceneShell'
import ScrollStory, { CHAPTERS, useChapterReveals, orbitPath } from './components/3d/ScrollStory'
import InteractiveMesh from './components/3d/InteractiveMesh'
import { applyPresetCss, presetFromUrl } from './components/3d/presets'
import ParticleMorph from './components/3d/recipes/ParticleMorph'
import { DemoProduct } from './components/3d/recipes/ExplodeGroup'
import LiquidImage, { makeDemoTexture } from './components/3d/recipes/LiquidImage'
import GalleryRing from './components/3d/recipes/GalleryRing'
import BackdropText from './components/3d/recipes/BackdropText'
import Cursor from './components/3d/recipes/Cursor'
import AuroraBackdrop from './components/3d/recipes/AuroraBackdrop'
import InstancedShapes from './components/3d/recipes/InstancedShapes'
// Physics is optional: it needs `npm i @react-three/rapier` and the file copied from recipes/optional/.
// import.meta.glob finds nothing when the file is absent, so the build still passes without it.
const physicsLoaders = import.meta.glob('./components/3d/recipes/optional/PhysicsPlayground.jsx')
const PhysicsPlayground = physicsLoaders['./components/3d/recipes/optional/PhysicsPlayground.jsx']
  ? lazy(physicsLoaders['./components/3d/recipes/optional/PhysicsPlayground.jsx'])
  : null
import VideoPlane from './components/3d/recipes/VideoPlane'
import Extruded3DText from './components/3d/recipes/Extruded3DText'

/**
 * RecipeLab: a live preview of every recipe. Render <RecipeLab /> from
 * main.jsx instead of <App /> to see them, scroll through, and copy the
 * pieces you want into the real page.
 *
 *   ?recipe=morph | explode | liquid | gallery | text | atmosphere | physics | video | text3d   (default: morph)
 *   (HorizontalScroll and CameraAuthor are page tools, not scene recipes: see FullPage and ?author)
 *   ?src=/media/reel.webm        for ?recipe=video (no src = animated gradient fallback)
 *   ?preset=chrome | glass | clay | neon | pedestal
 */

const LINES = {
  morph: ['Particle morph', 'Dust becomes sphere, knot, ring, cube as you scroll.'],
  explode: ['Exploded view', 'Parts separate mid-scroll, then re-assemble.'],
  liquid: ['Liquid image', 'Move the pointer over it. Scroll fast to smear.'],
  gallery: ['Gallery ring', 'Turns with scroll. Hover a card.'],
  text: ['Text behind object', 'Type sits behind the model for real depth.'],
  atmosphere: ['Aurora + shapes', 'A drifting colour field and floating shapes frame the hero.'],
  physics: ['Physics', 'Shapes pile up and scatter from the pointer. Click to burst.'],
  video: ['Video plane', 'A video texture that leans with the pointer (gradient fallback here).'],
  text3d: ['3D text', 'Extruded, bevelled type in the preset material.'],
}

const preset = presetFromUrl()
const recipe = new URLSearchParams(window.location.search).get('recipe') || 'morph'
// Camera path per recipe (the default story camera is tuned for the hero knot).
const CAMERAS = {
  morph: orbitPath(7),
  explode: orbitPath(10.5, { height: 0.8 }),
  liquid: orbitPath(7.5, { swing: 18 }),
  gallery: orbitPath(10.5, { height: 1.8, swing: 20 }),
  physics: orbitPath(8.5, { height: 0.2, swing: 8 }),
  video: orbitPath(7, { swing: 14 }),
  text3d: orbitPath(7, { swing: 16 }),
}

function Scene() {
  const tex = useMemo(() => makeDemoTexture(preset.css.accent, 'STUDIO'), [])
  return (
    <>
      {recipe === 'morph' && <ParticleMorph preset={preset} />}
      {recipe === 'explode' && <DemoProduct preset={preset} />}
      {recipe === 'liquid' && <LiquidImage texture={tex} size={[4.4, 2.75]} position={[1.4, 0, 0]} />}
      {recipe === 'gallery' && <GalleryRing />}
      {recipe === 'text' && <InteractiveMesh preset={preset} />}
      {recipe === 'physics' && (PhysicsPlayground
        ? <Suspense fallback={null}><PhysicsPlayground preset={preset} /></Suspense>
        : null)}
      {recipe === 'video' && <VideoPlane src={new URLSearchParams(window.location.search).get('src') || undefined} position={[1.2, 0, 0]} />}
      {recipe === 'text3d' && <Extruded3DText preset={preset} text="ORBIT" position={[1.1, 0, 0]} />}
      {recipe === 'atmosphere' && (
        <>
          <AuroraBackdrop preset={preset} strength={0.5} />
          <InteractiveMesh preset={preset} />
          <InstancedShapes preset={preset} />
        </>
      )}
    </>
  )
}

export default function RecipeLab() {
  const pageRef = useRef(null)
  useChapterReveals(pageRef)
  useEffect(() => applyPresetCss(preset), [])
  const transparent = recipe === 'text'
  const [title, body] = LINES[recipe] || LINES.morph

  return (
    <>
      <Cursor />
      {transparent && <BackdropText lines={['LIQUID', 'CHROME']} />}
      <div className={`stage${transparent ? ' on-top' : ''}`}>
        <SceneShell preset={preset} rig={false} transparent={transparent}>
          <ScrollStory preset={preset} triggerRef={pageRef} cameras={CAMERAS[recipe]} />
          <Scene />
        </SceneShell>
      </div>
      <main ref={pageRef} className={`overlay${transparent ? ' over-stage' : ''}`}>
        {CHAPTERS.map((_, i) => (
          <section key={i} data-chapter className={`chapter ${i % 2 ? 'right' : 'left'}`}>
            <div className="copy">
              <p data-reveal className="eyebrow">Recipe / {recipe} / {String(i + 1).padStart(2, '0')}</p>
              {i === 0 && <h1 data-reveal className="display sm">{title}</h1>}
              {i === 0 && <p data-reveal className="lede">{body}</p>}
            </div>
          </section>
        ))}
      </main>
    </>
  )
}
