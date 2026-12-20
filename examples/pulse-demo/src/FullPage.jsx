import { useEffect, useRef } from 'react'
import SceneShell from './components/3d/SceneShell'
import ScrollStory, { useChapterReveals } from './components/3d/ScrollStory'
import Loader from './components/3d/Loader'
import { applyPresetCss, PRESETS } from './components/3d/presets'
import Cursor from './components/3d/recipes/Cursor'
import CameraAuthor from './components/3d/recipes/CameraAuthor'
import PulseWatch from './PulseWatch'
import Nav from './components/ui/Nav'
import Marquee from './components/ui/Marquee'
import SplitText from './components/ui/SplitText'
import Chapters from './components/ui/Chapters'
import Seo, { organizationLd } from './components/ui/Seo'
import SoundToggle from './components/ui/SoundToggle'
import TiltToggle from './components/ui/TiltToggle'
import { useContent } from './components/ui/i18n'
import HorizontalScroll from './components/ui/HorizontalScroll'
import { FeatureGrid, Stats, Footer } from './components/ui/Sections'

/**
 * PULSE demo: FullPage template, chrome preset recoloured to cool graphite
 * + electric cyan/teal, code-built smartwatch (PulseWatch) instead of a GLB,
 * no testimonial and no contact form (replaced by a "build your own"
 * section, like the HALO demo). Copy lives in content/en.json.
 */

const mat = (o) => ({
  color: '#ffffff', roughness: 0.2, metalness: 0, iridescence: 0,
  emissive: '#000000', emissiveIntensity: 0, transmission: 0, thickness: 0,
  ...o,
})

const preset = {
  ...PRESETS.chrome,
  name: 'pulse',
  css: {
    bg: '#061014', ink: '#eef7f8', muted: 'rgba(214, 240, 243, 0.62)',
    glass: 'rgba(120, 230, 235, 0.05)', line: 'rgba(140, 230, 235, 0.14)',
    shadow: 'rgba(3, 10, 14, 0.7)', accent: '#2de2e6',
  },
  fog: '#061014',
  exposure: 1.12,
  envIntensity: 1.05,
  lights: {
    ambient: 0.18,
    key: { color: '#f2feff', intensity: 1.7, position: [6, 8, 5] },
    points: [
      { color: '#2de2e6', intensity: 9, position: [-6, 1, 2] },
      { color: '#14707e', intensity: 7, position: [5, -3, -4] },
    ],
  },
  bloom: { enabled: false, intensity: 0, threshold: 0.82 },
  particles: { deep: '#0e6b78', crest: '#2de2e6', hot: '#d9feff' },
  materials: [
    mat({ color: '#39414b', roughness: 0.3, metalness: 0.9, emissive: '#0a3a42', emissiveIntensity: 0.25 }),
    mat({ color: '#2e3742', roughness: 0.28, metalness: 0.9, emissive: '#0a4a52', emissiveIntensity: 0.3 }),
    mat({ color: '#454f5a', roughness: 0.24, metalness: 0.92, emissive: '#0e5f68', emissiveIntensity: 0.35 }),
    mat({ color: '#232b33', roughness: 0.32, metalness: 0.88, emissive: '#0a4a42', emissiveIntensity: 0.3 }),
  ],
}

const BASE = import.meta.env.BASE_URL
const AUTHOR = new URLSearchParams(window.location.search).has('author')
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
          <PulseWatch />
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
        <FeatureGrid id="craft" eyebrow={c.features.eyebrow} title={c.features.title} items={c.features.items} />
        <Stats id="numbers" items={c.stats} />
        <HorizontalScroll id="process" {...c.process} />
        <section id="build" data-section className="panel">
          <div className="panel__inner build">
            <p className="eyebrow">{c.build.eyebrow}</p>
            <SplitText as="h2" className="display sm" text={c.build.title} />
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
