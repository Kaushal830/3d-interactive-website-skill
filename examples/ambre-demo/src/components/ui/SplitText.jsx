import { useEffect, useRef } from 'react'
import gsap from 'gsap'

/**
 * SplitText: headline whose letters rise out of a mask, staggered, when it
 * scrolls into view. No plugin, no layout shift, screen readers get the full
 * string (aria-label) while the per-letter spans are hidden from them.
 *
 *   <SplitText as="h2" className="display sm" text="Built to be touched" />
 *
 * Keep to one or two headlines per section; it is a signature move, not a
 * default. Respects prefers-reduced-motion (renders static).
 */

export default function SplitText({ text, as: Tag = 'h2', className = '', delay = 0, stagger = 0.022 }) {
  const ref = useRef(null)

  useEffect(() => {
    const el = ref.current
    if (!el || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined
    const chars = el.querySelectorAll('[data-ch]')
    gsap.set(chars, { yPercent: 115 })
    const io = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return
        gsap.to(chars, { yPercent: 0, duration: 1.05, ease: 'power4.out', stagger, delay })
        io.disconnect()
      },
      { threshold: 0.35 }
    )
    io.observe(el)
    return () => {
      io.disconnect()
      gsap.killTweensOf(chars)
    }
  }, [stagger, delay, text])

  return (
    <Tag ref={ref} className={className} aria-label={text}>
      {text.split(' ').map((word, wi) => (
        <span key={wi} aria-hidden="true" style={{ display: 'inline-block', overflow: 'hidden', verticalAlign: 'top', paddingBottom: '0.08em', marginRight: '0.28em' }}>
          {[...word].map((c, ci) => (
            <span key={ci} data-ch style={{ display: 'inline-block' }}>{c}</span>
          ))}
        </span>
      ))}
    </Tag>
  )
}
