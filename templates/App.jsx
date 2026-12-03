import { useEffect, useRef } from 'react'
import SceneShell from './components/3d/SceneShell'
import ScrollStory, { CHAPTERS, useChapterReveals } from './components/3d/ScrollStory'
import InteractiveMesh from './components/3d/InteractiveMesh'
import ParticleField from './components/3d/ParticleField'
import Loader from './components/3d/Loader'
import { applyPresetCss, presetFromUrl } from './components/3d/presets'
import Cursor, { useMagnetic } from './components/3d/recipes/Cursor'

/**
 * Minimal starter: loader + scroll story only (no nav or lower sections).
 * For a complete site use FullPage.jsx instead.
 *
 * Starter page. Replace the copy and CHAPTERS (in ScrollStory.jsx), keep the structure:
 *  - <Loader /> outside the canvas
 *  - fixed canvas behind everything, overlay is pointer-events: none
 *  - exactly CHAPTERS.length sections, each data-chapter, each >= 100vh
 *  - elements marked data-reveal animate in per chapter
 *
 * Style: pick ONE preset (chrome | glass | clay | neon | pedestal). During
 * development ?preset=glass in the URL switches it; hard-code the choice
 * (replace presetFromUrl() with PRESETS.glass) before shipping.
 */

const COPY = [
  { eyebrow: 'Studio 001', title: ['Liquid', 'Chrome'], body: 'One object. Engineered light.', cta: 'Explore' },
  { eyebrow: '01 / Craft', title: ['Shaped by', 'reflection'], body: 'Every surface is a mirror that remembers the room.' },
  { eyebrow: '02 / Detail', title: ['Closer', 'than eyes'], body: 'Iridescent edges. A cool ice-blue pulse at the core.' },
  { eyebrow: '03 / Finish', title: ['Own the', 'moment'], body: 'Limited run. Warm metal, cool light.', cta: 'Get in touch' },
]

const preset = presetFromUrl()

function Cta({ children }) {
  const ref = useRef(null)
  useMagnetic(ref, 0.3)
  return (
    <a ref={ref} data-reveal className="cta" href="#contact" data-cursor="Go">
      {children}
    </a>
  )
}

export default function App() {
  const pageRef = useRef(null)
  useChapterReveals(pageRef)
  useEffect(() => applyPresetCss(preset), [])

  return (
    <>
      <Loader />
      <Cursor />
      <div className="stage">
        <SceneShell preset={preset} rig={false} poster="/poster.webp">
          <ScrollStory preset={preset} triggerRef={pageRef} />
          <InteractiveMesh preset={preset} />
          <ParticleField preset={preset} />
        </SceneShell>
      </div>

      <main ref={pageRef} className="overlay">
        {CHAPTERS.map((_, i) => {
          const c = COPY[i]
          return (
            <section key={i} data-chapter className={`chapter ${i % 2 ? 'right' : 'left'}`}>
              <div className="copy">
                <p data-reveal className="eyebrow">{c.eyebrow}</p>
                <h1 className={i === 0 ? 'display' : 'display sm'}>
                  {c.title.map((line) => (
                    <span key={line} data-reveal className="line">{line}</span>
                  ))}
                </h1>
                <p data-reveal className="lede">{c.body}</p>
                {c.cta && <Cta>{c.cta}</Cta>}
              </div>
            </section>
          )
        })}
      </main>
    </>
  )
}
