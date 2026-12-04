import { useEffect, useRef } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'

gsap.registerPlugin(ScrollTrigger)

/**
 * HorizontalScroll: a section that pins and slides sideways while the page
 * scrolls down (case studies, process steps, timelines).
 * Desktop with motion allowed: pinned, scrubbed. Phones and reduced motion: a
 * native horizontal scroller with snap points, so nothing is hijacked.
 * Needs the `.hscroll` styles in index.css.
 *
 *   <HorizontalScroll id="process" eyebrow="Process" title="How it works"
 *     items={[{ tag: '01', title: 'Brief', body: '...' }, ...]} />
 */
export default function HorizontalScroll({ id, eyebrow = 'Process', title = 'How it works', items = [] }) {
  const root = useRef(null)
  const track = useRef(null)
  const bar = useRef(null)

  useEffect(() => {
    const mm = gsap.matchMedia()
    mm.add('(min-width: 900px) and (prefers-reduced-motion: no-preference)', () => {
      const distance = () => Math.max(0, track.current.scrollWidth - window.innerWidth + 1)
      gsap.to(track.current, {
        x: () => -distance(),
        ease: 'none',
        scrollTrigger: {
          trigger: root.current,
          start: 'top top',
          end: () => `+=${distance()}`,
          pin: true,
          scrub: 0.6,
          invalidateOnRefresh: true,
          onUpdate: (self) => bar.current && (bar.current.style.transform = `scaleX(${self.progress})`),
        },
      })
    })
    return () => mm.revert()
  }, [items.length])

  // ScrollTrigger re-parents the pinned element into a .pin-spacer. Keeping the pinned
  // <section> inside our own wrapper means React removes the wrapper on route changes
  // instead of trying to remove a node that has been moved (removeChild crash).
  return (
    <div className="hscroll-wrap">
    <section id={id} ref={root} data-section className="hscroll">
      <div className="hscroll__head">
        <p className="eyebrow">{eyebrow}</p>
        <h2 className="display sm">{title}</h2>
      </div>
      <div ref={track} className="hscroll__track" tabIndex={0} role="region" aria-label={title}>
        {items.map((it, i) => (
          <article key={it.title} className="hscroll__item">
            <span className="card__tag">{it.tag || String(i + 1).padStart(2, '0')}</span>
            <h3>{it.title}</h3>
            <p>{it.body}</p>
          </article>
        ))}
      </div>
      <div className="hscroll__bar" aria-hidden="true"><i ref={bar} /></div>
    </section>
    </div>
  )
}
