import { useEffect, useSyncExternalStore } from 'react'
import gsap from 'gsap'
import { sound } from '../3d/Sound'
import { story } from '../3d/ScrollStory'

/**
 * SoundToggle: the visitor-facing switch AND the wiring that makes sound
 * react to the site: pad mood follows the preset, chapter changes whoosh,
 * links and buttons tick and click. Off until the visitor opts in.
 *
 *   <SoundToggle preset={preset} />      once, anywhere outside the Canvas
 */
export default function SoundToggle({ preset, labelOn = 'Sound on', labelOff = 'Sound off' }) {
  const on = useSyncExternalStore(sound.subscribe, () => sound.enabled)

  useEffect(() => {
    if (preset?.name) sound.setMood(preset.name)
    if (new URLSearchParams(window.location.search).has('debug')) window.__sound = sound // for tests
  }, [preset])

  useEffect(() => {
    // Remembered "on" still needs a gesture to start (autoplay policy).
    const first = () => sound.wantsOn() && !sound.enabled && sound.enable().catch(() => {})
    window.addEventListener('pointerdown', first, { once: true })

    let last = story.chapter
    const watch = () => {
      if (story.chapter !== last) {
        last = story.chapter
        sound.setChapter(last)
        sound.whoosh()
      }
    }
    gsap.ticker.add(watch)

    const hit = (e) => e.target.closest?.('a, button, [data-cursor]')
    const over = (e) => hit(e) && sound.enabled && sound.tick()
    const down = (e) => hit(e) && sound.enabled && sound.click()
    const vis = () => (document.hidden ? sound.suspend() : sound.resume())
    document.addEventListener('pointerover', over)
    document.addEventListener('pointerdown', down)
    document.addEventListener('visibilitychange', vis)
    return () => {
      window.removeEventListener('pointerdown', first)
      gsap.ticker.remove(watch)
      document.removeEventListener('pointerover', over)
      document.removeEventListener('pointerdown', down)
      document.removeEventListener('visibilitychange', vis)
    }
  }, [])

  return (
    <button type="button" className="toggle toggle--sound" aria-pressed={on} onClick={() => sound.toggle()}>
      <span className="toggle__bars" aria-hidden="true"><i /><i /><i /></span>
      {on ? labelOn : labelOff}
    </button>
  )
}
