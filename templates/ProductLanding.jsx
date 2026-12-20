import { useEffect, useRef } from 'react'
import SceneShell from './components/3d/SceneShell'
import ScrollStory, { useChapterReveals } from './components/3d/ScrollStory'
import InteractiveMesh from './components/3d/InteractiveMesh'
import ParticleField from './components/3d/ParticleField'
import Loader from './components/3d/Loader'
import { applyPresetCss, PRESETS } from './components/3d/presets'
import Cursor from './components/3d/recipes/Cursor'
import AuroraBackdrop from './components/3d/recipes/AuroraBackdrop'
import InstancedShapes from './components/3d/recipes/InstancedShapes'
import Nav from './components/ui/Nav'
import Marquee from './components/ui/Marquee'
import Chapters from './components/ui/Chapters'
import Seo from './components/ui/Seo'
import SoundToggle from './components/ui/SoundToggle'
import { FeatureGrid, Stats, ContactForm, Footer } from './components/ui/Sections'
import c from './content/product.json'

/**
 * ProductLanding: vertical template for selling ONE product.
 * Scroll story (hero chapters) -> trust marquee -> features -> stats ->
 * pricing tiers -> spec table -> contact -> footer.
 * ALL copy lives in content/product.json; edit the JSON, not this file.
 * Replace the sample GLB (public/assets/hero-sculpture.glb) with your
 * product model, hard-code ONE preset below, and wire the contact form
 * (VITE_CONTACT_ENDPOINT or VITE_CONTACT_MAILTO) before shipping.
 * Scaffold it with: node scripts/create-site.mjs <dir> --product
 */
const preset = PRESETS.chrome
const FORM_ENDPOINT = import.meta.env.VITE_CONTACT_ENDPOINT
const FORM_MAILTO = import.meta.env.VITE_CONTACT_MAILTO

const tierCard = (highlight) => ({
  border: `1px solid ${highlight ? 'var(--accent)' : 'var(--line)'}`,
  borderRadius: '1rem',
  padding: '2rem',
  background: highlight ? 'color-mix(in srgb, var(--accent) 10%, transparent)' : 'transparent',
})

export default function ProductLanding() {
  const storyRef = useRef(null)
  useChapterReveals(storyRef)
  useEffect(() => applyPresetCss(preset), [])

  return (
    <div id="top">
      <Seo title={c.meta.title} description={c.meta.description} path="/" />
      <a className="skip" href="#main">Skip to content</a>
      <Loader />
      <Cursor />
      <Nav brand={c.brand} links={c.nav.links} cta={c.nav.cta} />

      <div className="stage">
        <SceneShell preset={preset} rig={false} poster="/poster.svg">
          <ScrollStory preset={preset} triggerRef={storyRef} />
          <AuroraBackdrop preset={preset} />
          <InteractiveMesh preset={preset} />
          <InstancedShapes preset={preset} />
          <ParticleField preset={preset} />
        </SceneShell>
      </div>

      <main id="main">
        <div ref={storyRef} className="overlay">
          <Chapters copy={c.chapters} />
        </div>

        <div data-section className="panel panel--marquee">
          <Marquee items={c.marquee} />
        </div>
        <FeatureGrid id="design" eyebrow={c.features.eyebrow} title={c.features.title} items={c.features.items} />
        <Stats id="numbers" items={c.stats} />

        <section data-section id="pricing" className="panel">
          <div className="panel__inner">
            <p className="eyebrow">{c.pricing.eyebrow}</p>
            <h2 className="display sm">{c.pricing.title}</h2>
            <div style={{ display: 'grid', gap: '1.25rem', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))' }}>
              {c.pricing.tiers.map((t) => (
                <article key={t.name} style={tierCard(t.highlight)}>
                  <h3>{t.name}</h3>
                  <p className="display sm" style={{ margin: '0.5rem 0' }}>{t.price}</p>
                  <p className="lede">{t.note}</p>
                  <ul>
                    {t.features.map((f) => <li key={f}>{f}</li>)}
                  </ul>
                  <a className="cta" href={t.href}>{t.cta}</a>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section data-section id="specs" className="panel panel--tight">
          <div className="panel__inner">
            <p className="eyebrow">{c.specs.eyebrow}</p>
            <h2 className="display sm">{c.specs.title}</h2>
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <tbody>
                {c.specs.rows.map(([k, v]) => (
                  <tr key={k} style={{ borderBottom: '1px solid var(--line)' }}>
                    <th scope="row" style={{ textAlign: 'left', padding: '0.9rem 1rem 0.9rem 0' }}>{k}</th>
                    <td style={{ padding: '0.9rem 0' }}>{v}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <ContactForm id="contact" title={c.contact.title} copy={c.contact.copy} endpoint={FORM_ENDPOINT} mailto={FORM_MAILTO} />
        <Footer brand={c.footer.brand} links={c.footer.links} />
      </main>

      <SoundToggle preset={preset} labelOn="Sound on" labelOff="Sound off" />
    </div>
  )
}
