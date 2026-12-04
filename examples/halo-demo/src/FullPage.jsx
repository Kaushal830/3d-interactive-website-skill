import { useEffect, useRef } from 'react'
import SceneShell from './components/3d/SceneShell'
import ScrollStory, { useChapterReveals } from './components/3d/ScrollStory'
import InteractiveMesh from './components/3d/InteractiveMesh'
import ParticleField from './components/3d/ParticleField'
import Loader from './components/3d/Loader'
import { applyPresetCss, PRESETS } from './components/3d/presets'
import Cursor from './components/3d/recipes/Cursor'
import AuroraBackdrop from './components/3d/recipes/AuroraBackdrop'
import CameraAuthor from './components/3d/recipes/CameraAuthor'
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
 * FullPage: a complete one-page site. Loader, nav, the scroll story (hero +
 * chapters over the fixed 3D scene), then regular sections on opaque panels.
 * ALL copy comes from content/<lang>.json through useContent(); edit the JSON
 * (or generate it from a CMS: scripts/fetch-content.mjs), not this file.
 *
 * Pick one preset and hard-code it (replace presetFromUrl() with
 * PRESETS.<name>) before shipping.
 * Open with ?author to place the camera for each chapter (CameraAuthor).
 *
 * Structure rules that make it work:
 *  - Only the chapters live inside the element passed to ScrollStory as triggerRef,
 *    so scroll progress ends where the story ends.
 *  - Everything after is normal flow with an opaque background (.panel).
 */

const preset = PRESETS.pedestal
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
        <SceneShell preset={preset} rig={false} poster={`${BASE}poster.webp`}>
          <ScrollStory preset={preset} triggerRef={storyRef} author={AUTHOR} />
          <AuroraBackdrop preset={preset} />
          <InteractiveMesh preset={preset} modelPath={`${BASE}assets/halo.glb`} keepMaterials />
          <ParticleField preset={preset} />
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
