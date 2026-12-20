import { useEffect, useRef, useState } from 'react'
import { useMagnetic } from '../3d/recipes/Cursor'

/**
 * Nav: fixed top bar. Hides on scroll down, returns on scroll up. On narrow
 * screens the links collapse into a full-screen menu (button has
 * aria-expanded, Escape closes). Needs the `.nav` styles in index.css.
 *
 *   <Nav brand="STUDIO" links={[{ label: 'Work', href: '#work' }]} cta={{ label: 'Contact', href: '#contact' }} />
 */

export default function Nav({
  as: Link = 'a', // pass TLink (ui/Transition.jsx) for animated page changes
  brand = 'STUDIO',
  brandHref = '#top',
  links = [
    { label: 'Craft', href: '#craft' },
    { label: 'Numbers', href: '#numbers' },
    { label: 'Work', href: '#work' },
  ],
  cta = { label: 'Contact', href: '#contact' },
}) {
  const [hidden, setHidden] = useState(false)
  const [open, setOpen] = useState(false)
  const ctaRef = useRef(null)
  useMagnetic(ctaRef, 0.25)

  useEffect(() => {
    let last = window.scrollY
    const onScroll = () => {
      const y = window.scrollY
      if (Math.abs(y - last) > 8) {
        setHidden(y > last && y > 120)
        last = y
      }
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  useEffect(() => {
    if (!open) return undefined
    const onKey = (e) => e.key === 'Escape' && setOpen(false)
    window.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    return () => {
      window.removeEventListener('keydown', onKey)
      document.body.style.overflow = ''
    }
  }, [open])

  return (
    <header className={`nav${hidden && !open ? ' nav--hidden' : ''}${open ? ' nav--open' : ''}`}>
      <Link className="nav__brand" href={brandHref} data-cursor="Top">{brand}</Link>
      <nav className="nav__links" aria-label="Primary">
        {links.map((l) => (
          <Link key={l.href} href={l.href} onClick={() => setOpen(false)}>{l.label}</Link>
        ))}
      </nav>
      <Link ref={ctaRef} className="nav__cta cta" href={cta.href} onClick={() => setOpen(false)}>{cta.label}</Link>
      <button
        type="button"
        className="nav__toggle"
        aria-expanded={open}
        aria-controls="mobile-menu"
        aria-label={open ? 'Close menu' : 'Open menu'}
        onClick={() => setOpen((v) => !v)}
      >
        <span /><span />
      </button>
      <div id="mobile-menu" className="nav__menu" hidden={!open}>
        {links.concat([cta]).map((l) => (
          <Link key={l.href + l.label} href={l.href} onClick={() => setOpen(false)}>{l.label}</Link>
        ))}
      </div>
    </header>
  )
}
