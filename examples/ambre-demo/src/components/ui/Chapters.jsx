import { CHAPTERS } from '../3d/ScrollStory'
import { useMagnetic } from '../3d/recipes/Cursor'
import { useRef } from 'react'

/**
 * Chapters: the story's text sections, one <section data-chapter> per
 * CHAPTERS entry, alternating left/right so copy and object stay on opposite
 * sides. `copy` = content.chapters. The first is the page's only <h1>.
 * `Link` defaults to a plain <a>; the multi-page template passes TLink.
 */
function Cta({ href, children, Link }) {
  const ref = useRef(null)
  useMagnetic(ref, 0.3)
  return (
    <Link ref={ref} data-reveal className="cta" href={href} data-cursor="Go">
      {children}
    </Link>
  )
}

export default function Chapters({ copy, Link = 'a' }) {
  return CHAPTERS.map((_, i) => {
    const c = copy[Math.min(i, copy.length - 1)]
    const H = i === 0 ? 'h1' : 'h2'
    return (
      <section key={i} data-chapter className={`chapter ${i % 2 ? 'right' : 'left'}`}>
        <div className="copy">
          <p data-reveal className="eyebrow">{c.eyebrow}</p>
          <H className={`display${i === 0 ? '' : ' sm'}`}>
            {c.title.map((line) => (
              <span key={line} data-reveal className="line">{line}</span>
            ))}
          </H>
          <p data-reveal className="lede">{c.body}</p>
          {c.cta && <Cta Link={Link} href={c.href || '#contact'}>{c.cta}</Cta>}
        </div>
      </section>
    )
  })
}
