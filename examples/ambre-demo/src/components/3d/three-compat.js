/**
 * three-compat.js — deprecation shim, wired via a Vite alias (see SKILL.md).
 *
 * three r183+ deprecated THREE.Clock (constructor logs a warning), but
 * @react-three/fiber 9.8 still constructs one for every Canvas, so every
 * site logged "THREE.Clock: This module has been deprecated" on load.
 * This module re-exports all of three, replacing Clock with a Timer-backed
 * adapter exposing the Clock API fiber/drei actually use. Remove the alias
 * and this file once fiber ships Timer support.
 *
 * vite.config.js:
 *   resolve: { alias: [{ find: /^three$/, replacement: '<abs path>/three-compat.js' }] }
 * The relative node_modules import below (this file lives at
 * src/components/3d/three-compat.js after copying) avoids aliasing this
 * module to itself; three's exports map blocks the bare build-file subpath.
 */
export * from '../../../node_modules/three/build/three.module.js'
import { Timer } from '../../../node_modules/three/build/three.module.js'

export class Clock extends Timer {
  constructor(autoStart = true) {
    super()
    this.autoStart = autoStart
    this.running = false
    this.oldTime = 0
    if (typeof document !== 'undefined') this.connect(document)
    if (autoStart) this.start()
  }

  get elapsedTime() {
    return this.getElapsed()
  }

  set elapsedTime(seconds) {
    this._elapsed = seconds * 1000
  }

  start() {
    this.reset()
    this._elapsed = 0
    this.oldTime = 0
    this.running = true
  }

  stop() {
    this.update()
    this.running = false
  }

  getDelta() {
    if (!this.running) {
      if (!this.autoStart) return 0
      this.start()
    }
    this.update()
    return super.getDelta()
  }

  getElapsedTime() {
    this.getDelta()
    return this.getElapsed()
  }
}
