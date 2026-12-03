/**
 * Marquee: endless horizontal text band (CSS-only, no JS per frame).
 * Pauses under prefers-reduced-motion. Needs `.marquee` styles in index.css.
 *
 *   <Marquee items={['Liquid', 'Chrome', 'Engineered light']} speed={38} />
 *
 * `speed` is seconds per loop (lower = faster). Outline-style words read
 * best on top of a 3D scene; keep it to one band per page.
 */

export default function Marquee({ items = ['Studio', 'Craft', 'Light', 'Motion'], speed = 38, label = 'Highlights' }) {
  const row = (key, hidden) => (
    <ul className="marquee__row" aria-hidden={hidden || undefined} key={key}>
      {items.map((t, i) => (
        <li key={i}>
          {t}
          <span className="marquee__dot" aria-hidden="true" />
        </li>
      ))}
    </ul>
  )
  return (
    <div className="marquee" role="group" aria-label={label} style={{ '--dur': `${speed}s` }}>
      <div className="marquee__track">
        {row('a', false)}
        {row('b', true)}
      </div>
    </div>
  )
}
