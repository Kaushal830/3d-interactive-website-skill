import { useEffect, useState } from 'react'
import { enableTilt, disableTilt, input } from '../3d/input'

/**
 * TiltToggle: opt-in device-tilt control. Renders only on touch devices that
 * have motion sensors. iOS requires a tap to grant permission, so tilt is
 * never started silently. Needs the `.toggle` styles in index.css.
 *   <TiltToggle label="Tilt" />
 */
export default function TiltToggle({ label = 'Tilt' }) {
  const [show, setShow] = useState(false)
  const [on, setOn] = useState(false)
  useEffect(() => {
    setShow(window.matchMedia('(hover: none) and (pointer: coarse)').matches && 'DeviceOrientationEvent' in window)
  }, [])
  if (!show) return null
  const toggle = async () => {
    if (input.tilt) {
      disableTilt()
      setOn(false)
    } else setOn(await enableTilt())
  }
  return (
    <button type="button" className="toggle toggle--tilt" aria-pressed={on} onClick={toggle}>
      {label} {on ? 'on' : 'off'}
    </button>
  )
}
