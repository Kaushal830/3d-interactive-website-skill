import { createContext, useCallback, useContext, useEffect, useRef } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { sound } from '../3d/Sound'
import { story } from '../3d/ScrollStory'

gsap.registerPlugin(ScrollTrigger)

/**
 * Transition.jsx: animated page changes for a multi-page site.
 * The 3D canvas lives in the layout, so it persists across routes (no
 * re-init, no flash); only the DOM pages swap behind a curtain.
 *
 *   <TransitionProvider labels={{ '/work': 'Work' }}>   inside <BrowserRouter>
 *     ...layout...
 *   </TransitionProvider>
 *
 *   <TLink href="/work">Work</TLink>     drop-in <a>; hash links and ctrl/cmd-clicks behave normally
 *   usePageReveal(ref)                   fades [data-reveal] in once the curtain opens
 *
 * Reduced motion: navigates instantly, no curtain. Browser back/forward
 * navigate without the curtain (expected; pages still reveal).
 */

const Ctx = createContext(() => {})
let busy = false
export const isTransitioning = () => busy

const reduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches
const frame = () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))

export function TransitionProvider({ children, labels = {} }) {
  const navigate = useNavigate()
  const location = useLocation()
  const curtain = useRef(null)
  const label = useRef(null)
  const here = useRef(location.pathname)
  here.current = location.pathname

  const go = useCallback(
    async (to) => {
      const path = to.split('#')[0].split('?')[0] || '/'
      const hash = to.includes('#') ? to.slice(to.indexOf('#')) : ''
      const toHash = () => hash && document.querySelector(hash)?.scrollIntoView({ behavior: reduced() ? 'auto' : 'smooth' })
      if (busy) return
      if (path === here.current) {
        toHash()
        return
      }
      if (reduced()) {
        navigate(to)
        window.scrollTo(0, 0)
        requestAnimationFrame(toHash)
        return
      }
      busy = true
      sound.whoosh()
      label.current.textContent = labels[path] || path.replace(/\W+/g, ' ').trim() || 'Home'
      await gsap.timeline()
        .set(curtain.current, { yPercent: 0, y: '101%' })
        .to(curtain.current, { y: 0, duration: 0.65, ease: 'power3.inOut' })
        .to(label.current, { opacity: 1, duration: 0.25 }, '-=0.2')
        .then()
      navigate(to)
      await frame()
      window.scrollTo(0, 0)
      ScrollTrigger.refresh()
      toHash()
      window.dispatchEvent(new CustomEvent('page:enter'))
      await gsap.timeline()
        .to(label.current, { opacity: 0, duration: 0.2 })
        .to(curtain.current, { y: '-101%', duration: 0.7, ease: 'power3.inOut' }, '-=0.05')
        .then()
      gsap.set(curtain.current, { y: '101%' })
      busy = false
    },
    [navigate, labels]
  )

  return (
    <Ctx.Provider value={go}>
      {children}
      <div ref={curtain} className="curtain" aria-hidden="true">
        <span ref={label} className="curtain__label" />
      </div>
    </Ctx.Provider>
  )
}

export const useTransitionNav = () => useContext(Ctx)

export function TLink({ href, onClick, children, ...rest }) {
  const go = useTransitionNav()
  const internal = href?.startsWith('/') && !href.startsWith('//')
  const click = (e) => {
    onClick?.(e)
    if (e.defaultPrevented || !internal || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0 || rest.target) return
    e.preventDefault()
    go(href)
  }
  return (
    <a href={href} onClick={click} {...rest}>
      {children}
    </a>
  )
}

/** Reveal [data-reveal] elements inside ref when the page is actually visible. */
export function usePageReveal(ref) {
  useEffect(() => {
    const root = ref.current
    if (!root) return undefined
    const items = root.querySelectorAll('[data-reveal]')
    if (!items.length) return undefined
    gsap.set(items, { y: 40, opacity: 0 })
    const play = () => gsap.to(items, { y: 0, opacity: 1, duration: 0.9, ease: 'power3.out', stagger: 0.08, overwrite: true })
    let off = () => {}
    if (busy) {
      window.addEventListener('page:enter', play, { once: true })
      off = () => window.removeEventListener('page:enter', play)
    } else if (story.ready) play()
    else {
      window.addEventListener('story:ready', play, { once: true })
      off = () => window.removeEventListener('story:ready', play)
    }
    return () => {
      off()
      gsap.killTweensOf(items)
    }
  }, [ref])
}
