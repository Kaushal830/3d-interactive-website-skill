import { useEffect, useRef, useState } from 'react'
import gsap from 'gsap'
import SplitText from './SplitText'
import { useMagnetic } from '../3d/recipes/Cursor'

/**
 * Sections: the regular (non-3D) page blocks that follow the scroll story.
 * Each is a <section data-section> with an opaque background so it covers the
 * fixed canvas (ScrollStory pauses rendering while the chapters are off-screen).
 *
 *   <FeatureGrid id="craft" title="What it does" items={[{ title, body, wide }]} />
 *   <Stats id="numbers" items={[{ value: 98, suffix: '%', label: '...' }]} />
 *   <Testimonial quote="..." name="..." role="..." />
 *   <ContactForm id="contact" endpoint="/api/contact" />
 *   <Footer brand="STUDIO" links={[...]} />
 */

export function FeatureGrid({ id, eyebrow = 'Capabilities', title = 'Built to be touched', items = [] }) {
  const onMove = (e) => {
    const r = e.currentTarget.getBoundingClientRect()
    e.currentTarget.style.setProperty('--mx', `${e.clientX - r.left}px`)
    e.currentTarget.style.setProperty('--my', `${e.clientY - r.top}px`)
  }
  return (
    <section id={id} data-section className="panel">
      <div className="panel__inner">
        <p className="eyebrow">{eyebrow}</p>
        <SplitText as="h2" className="display sm" text={title} />
        <div className="bento">
          {items.map((it, i) => (
            <article key={i} className={`bento__card${it.wide ? ' bento__card--wide' : ''}`} onPointerMove={onMove}>
              <span className="bento__index" aria-hidden="true">{String(i + 1).padStart(2, '0')}</span>
              <h3>{it.title}</h3>
              <p>{it.body}</p>
            </article>
          ))}
        </div>
      </div>
    </section>
  )
}

function CountUp({ value, suffix = '' }) {
  const ref = useRef(null)
  useEffect(() => {
    const el = ref.current
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (calm) {
      el.textContent = `${value}${suffix}`
      return undefined
    }
    el.textContent = `0${suffix}`
    const state = { v: 0 }
    const io = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return
        gsap.to(state, {
          v: value, duration: 1.8, ease: 'power3.out',
          onUpdate: () => (el.textContent = `${Math.round(state.v)}${suffix}`),
        })
        io.disconnect()
      },
      { threshold: 0.6 }
    )
    io.observe(el)
    return () => io.disconnect()
  }, [value, suffix])
  return <span ref={ref} aria-label={`${value}${suffix}`} />
}

export function Stats({ id, items = [] }) {
  return (
    <section id={id} data-section className="panel panel--tight">
      <div className="panel__inner stats">
        {items.map((s, i) => (
          <div key={i} className="stats__item">
            <div className="stats__value"><CountUp value={s.value} suffix={s.suffix} /></div>
            <div className="stats__label">{s.label}</div>
          </div>
        ))}
      </div>
    </section>
  )
}

export function Testimonial({ quote, name, role }) {
  return (
    <section data-section className="panel">
      <figure className="panel__inner quote">
        <blockquote>{quote}</blockquote>
        <figcaption>
          <strong>{name}</strong>
          <span>{role}</span>
        </figcaption>
      </figure>
    </section>
  )
}

const FORM_COPY = {
  eyebrow: 'Contact', name: 'Name', email: 'Email', message: 'What are you building?',
  send: 'Send message', sending: 'Sending...', sent: 'Thanks. We will be in touch.',
  invalid: 'Please fill in every field with a valid email.',
  error: 'Could not send. Please try again or email us directly.',
  notConnected: 'This form is not connected yet (set `endpoint` or `mailto`).',
}

/**
 * ContactForm: validated, spam-guarded, three delivery modes.
 *   endpoint  POST JSON {name,email,message,company,t} (Formspree, Web3Forms,
 *             or your own function: templates/server/contact-handler.js)
 *   mailto    no backend: opens the visitor's mail app, prefilled
 *   extra     extra fields merged into the payload (Web3Forms: { access_key })
 *   onSent    callback after a successful send (analytics)
 * With neither endpoint nor mailto it says so instead of pretending to send.
 * `company` is a honeypot; filled-in or sub-800 ms submits are dropped silently.
 */
export function ContactForm({ id = 'contact', title = 'Start a project', endpoint, mailto, extra, onSent, copy }) {
  const t = { ...FORM_COPY, ...copy }
  const [state, setState] = useState('idle') // idle | sending | sent | error | invalid | off
  const opened = useRef(Date.now())
  const btn = useRef(null)
  useMagnetic(btn, 0.25)

  const submit = async (e) => {
    e.preventDefault()
    if (state === 'sending') return
    const form = e.currentTarget
    if (!form.checkValidity()) {
      setState('invalid')
      form.querySelector(':invalid')?.focus()
      return
    }
    const data = Object.fromEntries(new FormData(form))
    if (data.company || Date.now() - opened.current < 800) {
      setState('sent') // bot: look successful, send nothing
      return
    }
    delete data.company
    if (endpoint) {
      setState('sending')
      try {
        const res = await fetch(endpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
          body: JSON.stringify({ ...extra, ...data, t: Date.now() - opened.current }),
        })
        if (!res.ok) throw new Error(String(res.status))
        setState('sent')
        form.reset()
        onSent?.(data)
      } catch {
        setState('error')
      }
    } else if (mailto) {
      const body = encodeURIComponent(`${data.message}\n\n${data.name} <${data.email}>`)
      window.location.href = `mailto:${mailto}?subject=${encodeURIComponent(`Message from ${data.name}`)}&body=${body}`
      setState('sent')
    } else {
      setState('off')
    }
  }

  const msg = { sent: t.sent, error: t.error, invalid: t.invalid, off: t.notConnected, sending: t.sending }[state] || ''
  return (
    <section id={id} data-section className="panel">
      <div className="panel__inner contact">
        <div>
          <p className="eyebrow">{t.eyebrow}</p>
          <SplitText as="h2" className="display sm" text={title} />
        </div>
        <form onSubmit={submit} className="form" noValidate>
          <label>
            <span>{t.name}</span>
            <input name="name" type="text" autoComplete="name" required minLength={2} aria-invalid={state === 'invalid' || undefined} />
          </label>
          <label>
            <span>{t.email}</span>
            <input name="email" type="email" autoComplete="email" required aria-invalid={state === 'invalid' || undefined} />
          </label>
          <label>
            <span>{t.message}</span>
            <textarea name="message" rows="4" required minLength={5} aria-invalid={state === 'invalid' || undefined} />
          </label>
          <input className="hp" name="company" type="text" tabIndex={-1} autoComplete="off" aria-hidden="true" aria-label="Leave this field empty" />
          <button ref={btn} className="cta" type="submit" disabled={state === 'sending'}>
            {state === 'sending' ? t.sending : t.send}
          </button>
          <p role="status" aria-live="polite" className="form__status" data-state={state}>{msg}</p>
        </form>
      </div>
    </section>
  )
}

export function Footer({ as: Link = 'a', brand = 'STUDIO', links = [] }) {
  return (
    <footer data-section className="footer panel panel--tight">
      <div className="panel__inner footer__inner">
        <span className="footer__brand">{brand}</span>
        <nav aria-label="Footer">
          {links.map((l) => (
            <Link key={l.href + l.label} href={l.href}>{l.label}</Link>
          ))}
        </nav>
        <span className="footer__fine">&copy; {new Date().getFullYear()} {brand}</span>
      </div>
    </footer>
  )
}
