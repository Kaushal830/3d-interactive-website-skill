import { useEffect, useRef } from 'react'
import SceneShell from './components/3d/SceneShell'
import ScrollStory, { useChapterReveals } from './components/3d/ScrollStory'
import ParticleField from './components/3d/ParticleField'
import Loader from './components/3d/Loader'
import { applyPresetCss } from './components/3d/presets'
import Cursor from './components/3d/recipes/Cursor'
import CameraAuthor from './components/3d/recipes/CameraAuthor'
import AmbreBottle from './AmbreBottle'
import Nav from './components/ui/Nav'
import Marquee from './components/ui/Marquee'
import Chapters from './components/ui/Chapters'
import Seo, { organizationLd } from './components/ui/Seo'
import SoundToggle from './components/ui/SoundToggle'
import TiltToggle from './components/ui/TiltToggle'
import { useContent } from './components/ui/i18n'
import HorizontalScroll from './components/ui/HorizontalScroll'
import { FeatureGrid, Stats, Footer } from './components/ui/Sections'

/**
 * AMBRE — fictional luxury perfume, warm ivory/amber editorial.
 * Custom preset (not one of the stock five): soft golden light on ivory,
 * gold-dust particles, no bloom (light scenes bloom to white).
 * The hero is AmbreBottle, built from code geometry — no model file.
 * Copy lives in content/en.json. Open with ?author to place chapter cameras.
 */

const mat = (o) => ({
  color: '#ffffff', roughness: 0.2, metalness: 0, iridescence: 0,
  emissive: '#000000', emissiveIntensity: 0, transmission: 0, thickness: 0,
  ...o,
})

const preset = {
  name: 'ambre',
  css: {
    bg: '#e9e3da', ink: '#3d2410', muted: 'rgba(61,36,16,0.66)',
    glass: 'rgba(255,250,240,0.45)', line: 'rgba(122,79,32,0.28)',
    shadow: 'rgba(233,227,218,0.85)', accent: '#a86414',
  },
  fog: '#e9e3da', exposure: 0.98, envIntensity: 1.0,
  lights: {
    ambient: 0.28,
    key: { color: '#ffd9a0', intensity: 2.1, position: [4, 7, 5] },
    points: [
      { color: '#ffb45e', intensity: 10, position: [-5, 1.5, -2] },
      { color: '#fff1d6', intensity: 6, position: [3, -2, 4] },
    ],
  },
  bloom: { enabled: false, intensity: 0, threshold: 1 },
  fx: { grain: 0.05, chroma: 0 },
  particles: { deep: '#b06a1e', crest: '#e8b96a', hot: '#fff3d0' },
  stage: 'floor',
  object: { scale: 0.88, y: -0.05 },
  base: { clearcoat: 1, clearcoatRoughness: 0.06, envMapIntensity: 1.4 },
  // Per-chapter material channel: AmbreBottle reads emissiveIntensity as
  // liquid warmth (the bottle keeps its own glass/gold materials).
  materials: [
    mat({ emissive: '#8a4300', emissiveIntensity: 0.12 }),
    mat({ emissive: '#8a4300', emissiveIntensity: 0.3 }),
    mat({ emissive: '#8a4300', emissiveIntensity: 0.55 }),
    mat({ emissive: '#8a4300', emissiveIntensity: 0.22 }),
  ],
}

const BASE = import.meta.env.BASE_URL
const AUTHOR = new URLSearchParams(window.location.search).has('author')
// content/*.json is shared with MultiPage. A one-pager only keeps its own #anchors.
const anchors = (links) => links.filter((l) => l.href.startsWith('/#')).map((l) => ({ ...l, href: l.href.slice(1) }))

export default function FullPage() {
  const c = useContent()
  const storyRef = useRef(null)
  useChapterReveals(storyRef)
  useEffect(() => applyPresetCss(preset), [])

  return (
    <div id="top">
      <Seo
        title={c.meta.title}
        description={c.meta.description}
        path="/"
        jsonLd={organizationLd({ name: c.nav.brand })}
      />
      <a className="skip" href="#main">{c.ui.skip}</a>
      <Loader />
      <Cursor />
      <Nav brand={c.nav.brand} links={anchors(c.nav.links)} cta={{ ...c.nav.cta, href: c.nav.cta.href.slice(1) }} />

      <div className="stage">
        <SceneShell preset={preset} rig={false} poster={`${BASE}poster.svg`}>
          <ScrollStory preset={preset} triggerRef={storyRef} author={AUTHOR} />
          {/* No AuroraBackdrop: its fullscreen quad lands in the ContactShadows
              depth pass as a grey slab on this light theme (invisible on dark
              presets), and its fbm shader stalls software-GL verify runs. */}
          <AmbreBottle />
          {/* size 8, not the default 16: a 16-wide field puts points beside
              the camera, where 1/-z point sizing explodes into fullscreen
              overdraw (1 fps in software GL). */}
          <ParticleField preset={preset} count={4000} size={8} />
          {AUTHOR && <CameraAuthor />}
        </SceneShell>
      </div>

      <main id="main">
        <div ref={storyRef} className="overlay">
          <Chapters copy={c.chapters} />
        </div>

        <div data-section className="panel panel--marquee">
          <Marquee items={c.marquee} />
        </div>
        <FeatureGrid id="notes" eyebrow={c.features.eyebrow} title={c.features.title} items={c.features.items} />
        <Stats id="numbers" items={c.stats} />
        <HorizontalScroll id="ritual" {...c.process} />
        <section id="build" data-section className="panel">
          <div className="panel__inner build">
            <p className="eyebrow">{c.build.eyebrow}</p>
            <h2 className="display sm">{c.build.title}</h2>
            {c.build.body.map((t) => <p key={t} className="build__line">{t}</p>)}
            <a className="cta" href={c.build.href} target="_blank" rel="noopener noreferrer" data-cursor="Go">{c.build.cta}</a>
          </div>
        </section>
        <Footer brand={c.footer.brand} links={anchors(c.footer.links)} />
      </main>

      <TiltToggle label={c.ui.tilt} />
      <SoundToggle preset={preset} labelOn={c.ui.soundOn} labelOff={c.ui.soundOff} />
    </div>
  )
}
