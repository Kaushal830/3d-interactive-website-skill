import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { BrowserRouter, Routes, Route, Outlet, useLocation, useOutletContext, useParams } from 'react-router-dom'
import SceneShell from './components/3d/SceneShell'
import ScrollStory, { useChapterReveals } from './components/3d/ScrollStory'
import InteractiveMesh from './components/3d/InteractiveMesh'
import ParticleField from './components/3d/ParticleField'
import Loader from './components/3d/Loader'
import { applyPresetCss, presetFromUrl } from './components/3d/presets'
import Cursor from './components/3d/recipes/Cursor'
import AuroraBackdrop from './components/3d/recipes/AuroraBackdrop'
import InstancedShapes from './components/3d/recipes/InstancedShapes'
import Nav from './components/ui/Nav'
import Marquee from './components/ui/Marquee'
import Chapters from './components/ui/Chapters'
import Seo, { organizationLd } from './components/ui/Seo'
import SoundToggle from './components/ui/SoundToggle'
import TiltToggle from './components/ui/TiltToggle'
import { TransitionProvider, TLink, usePageReveal } from './components/ui/Transition'
import { LangSwitch, useContent } from './components/ui/i18n'
import HorizontalScroll from './components/ui/HorizontalScroll'
import { FeatureGrid, Stats, Testimonial, ContactForm, Footer } from './components/ui/Sections'

/**
 * MultiPage: several routes over ONE persistent 3D canvas.
 *   /            the full scroll story (same as FullPage)
 *   /work        project list           (scene holds chapter 3: object left, copy right)
 *   /work/:slug  project page           (chapter 3)
 *   /about       about page             (chapter 0: object right, copy left)
 *   *            404                    (chapter 0)
 * Navigating plays a curtain (ui/Transition.jsx) while the object glides to
 * the next pose. Content comes from content/<lang>.json. Add a page: add a
 * route, a chapterFor() entry, a content block, and the path to the prerender list.
 *
 * Hosting needs SPA rewrites (all paths to /index.html) unless every route is
 * prerendered (scripts/prerender.py). See DEPLOY.md.
 */

const preset = presetFromUrl()
const FORM_ENDPOINT = import.meta.env.VITE_CONTACT_ENDPOINT
const FORM_MAILTO = import.meta.env.VITE_CONTACT_MAILTO

/** Which chapter pose the scene holds on each inner page. null = scroll-driven (home). */
function chapterFor(path) {
  if (path === '/') return null
  // Pick poses with room for copy: the object sits left in chapter 3 (copy right) and right in chapter 0 (copy left).
  if (path === '/work' || path.startsWith('/work/')) return 3
  return 0 // /about, 404
}

const LABELS = { '/': 'Home', '/work': 'Work', '/about': 'About' }

/** Registers the page's top element so the scene knows when it is on screen. */
function useStageElement() {
  const { setEl } = useOutletContext()
  return useCallback((node) => setEl(node), [setEl])
}

function Layout() {
  const c = useContent()
  const loc = useLocation()
  const [el, setEl] = useState(null)
  const triggerRef = useMemo(() => ({ current: el }), [el])
  const ctx = useMemo(() => ({ setEl }), [])
  useEffect(() => applyPresetCss(preset), [])

  return (
    <TransitionProvider labels={LABELS}>
      <a className="skip" href="#main">{c.ui.skip}</a>
      <Loader />
      <Cursor />
      <Nav as={TLink} brand={c.nav.brand} brandHref="/" links={c.nav.links} cta={c.nav.cta} />
      <div className="stage">
        <SceneShell preset={preset} rig={false} poster="/poster.webp">
          <ScrollStory preset={preset} triggerRef={triggerRef} fixedChapter={chapterFor(loc.pathname)} />
          <AuroraBackdrop preset={preset} />
          <InteractiveMesh preset={preset} />
          <InstancedShapes preset={preset} />
          <ParticleField preset={preset} />
        </SceneShell>
      </div>
      <main id="main">
        <Outlet context={ctx} />
      </main>
      <Footer as={TLink} brand={c.footer.brand} links={c.footer.links} />
      <LangSwitch />
      <TiltToggle label={c.ui.tilt} />
      <SoundToggle preset={preset} labelOn={c.ui.soundOn} labelOff={c.ui.soundOff} />
    </TransitionProvider>
  )
}

function Home() {
  const c = useContent()
  const storyRef = useRef(null)
  const setEl = useStageElement()
  const ref = useCallback(
    (node) => {
      storyRef.current = node
      setEl(node)
    },
    [setEl]
  )
  useChapterReveals(storyRef)
  return (
    <>
      <Seo title={c.meta.title} description={c.meta.description} path="/" jsonLd={organizationLd({ name: c.nav.brand })} />
      <div ref={ref} className="overlay">
        <Chapters copy={c.chapters} Link={TLink} />
      </div>
      <div data-section className="panel panel--marquee"><Marquee items={c.marquee} /></div>
      <FeatureGrid id="craft" eyebrow={c.features.eyebrow} title={c.features.title} items={c.features.items} />
      <Stats id="numbers" items={c.stats} />
      <HorizontalScroll id="process" {...c.process} />
      <Testimonial {...c.testimonial} />
      <ContactForm id="contact" title={c.contact.title} copy={c.contact.copy} endpoint={FORM_ENDPOINT} mailto={FORM_MAILTO} />
    </>
  )
}

/** Hero strip over the scene, then an opaque content panel. side = which side the copy sits on. */
function Page({ eyebrow, title, intro, side = 'left', children }) {
  const root = useRef(null)
  const setEl = useStageElement()
  usePageReveal(root)
  return (
    <div ref={root}>
      <div ref={setEl} className={`page-hero ${side === 'right' ? 'right' : ''}`} style={{ justifyContent: side === 'right' ? 'flex-end' : 'flex-start' }}>
        <div className="copy">
          <p data-reveal className="eyebrow">{eyebrow}</p>
          <h1 className="display sm">
            {title.map((line) => <span key={line} data-reveal className="line">{line}</span>)}
          </h1>
          {intro && <p data-reveal className="lede">{intro}</p>}
        </div>
      </div>
      {children}
    </div>
  )
}

function Work() {
  const c = useContent()
  const w = c.work
  return (
    <Page eyebrow={w.eyebrow} title={w.title} intro={w.intro} side="right">
      <Seo title={`${w.eyebrow} | ${c.nav.brand}`} description={w.intro} path="/work" />
      <section data-section className="panel">
        <div className="cards">
          {w.projects.map((p) => (
            <TLink key={p.slug} className="card" href={`/work/${p.slug}`} data-cursor="View">
              <span className="card__tag">{p.tag}</span>
              <h3>{p.title}</h3>
              <p>{p.summary}</p>
            </TLink>
          ))}
        </div>
      </section>
    </Page>
  )
}

function NotFound() {
  const c = useContent().notFound
  return (
    <Page eyebrow="404" title={c.title} intro={c.body}>
      <Seo title="404" description={c.body} path="/404" noindex />
      <section data-section className="panel panel--tight"><TLink className="cta" href="/">{c.cta}</TLink></section>
    </Page>
  )
}

function Case() {
  const { slug } = useParams()
  const c = useContent()
  const p = c.work.projects.find((x) => x.slug === slug)
  if (!p) return <NotFound />
  return (
    <Page eyebrow={p.tag} title={[p.title]} intro={p.summary} side="right">
      <Seo title={`${p.title} | ${c.nav.brand}`} description={p.summary} path={`/work/${p.slug}`} type="article" />
      <section data-section className="panel">
        <div className="prose">
          {p.body.map((t) => <p key={t}>{t}</p>)}
          <TLink className="cta" href="/work" data-cursor="Back">{c.work.back}</TLink>
        </div>
      </section>
    </Page>
  )
}

function About() {
  const c = useContent().about
  const all = useContent()
  return (
    <Page eyebrow={c.eyebrow} title={c.title}>
      <Seo title={`${c.eyebrow} | ${all.nav.brand}`} description={c.body[0]} path="/about" />
      <section data-section className="panel">
        <div className="prose">{c.body.map((t) => <p key={t}>{t}</p>)}</div>
      </section>
    </Page>
  )
}

export default function MultiPage() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<Layout />}>
          <Route index element={<Home />} />
          <Route path="work" element={<Work />} />
          <Route path="work/:slug" element={<Case />} />
          <Route path="about" element={<About />} />
          <Route path="*" element={<NotFound />} />
        </Route>
      </Routes>
    </BrowserRouter>
  )
}
