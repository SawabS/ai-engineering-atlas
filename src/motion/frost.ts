import { springStep, type SpringPreset } from './spring'

/**
 * Scroll progress as frost spreading through the search field.
 *
 * The engine only moves one number: the level `l` (0..1), which follows scroll progress on a
 * critically damped spring so it glides and never overshoots. It writes the level to `--p` on the
 * wrapper; CSS draws the rest (TopBar.module.css): a frost layer clipped to the level with a
 * feathered front, denser where it has been longest, and one fine line along the field's bottom
 * edge. One rAF loop runs while the level moves and stops when it settles. Reduced motion jumps.
 */
export interface FrostEls {
  /** container that carries `--p` */
  wrap: HTMLElement
  /** the slider thumb, moved with transform */
  thumb?: HTMLElement | null
}

const clamp = (x: number, a: number, b: number) => Math.max(a, Math.min(b, x))
/** critically damped: k 120, c = 2 * sqrt(120) */
const GLIDE: SpringPreset = [120, 22]

export class Frost {
  private o = { l: 0, vl: 0, tl: 0 }
  private W = 0
  private frame = 0
  private last = 0

  constructor(
    private els: FrostEls,
    /** reduced motion: the frost jumps to the target */
    private flat: boolean,
  ) {}

  get level() {
    return this.o.l
  }
  get running() {
    return this.frame !== 0
  }

  size(W: number) {
    if (!W || W === this.W) return
    this.W = W
    this.paint()
  }

  /** Glide toward progress p (0..1). */
  to(p: number) {
    const o = this.o
    o.tl = p
    if (this.flat) {
      o.l = p
      o.vl = 0
      return this.paint()
    }
    if (this.frame) return
    this.last = performance.now()
    this.frame = requestAnimationFrame(this.tick)
  }

  /** Jump without animation (view switches). */
  jump(p: number) {
    const o = this.o
    o.l = o.tl = p
    o.vl = 0
    this.stop()
    this.paint()
  }

  stop() {
    cancelAnimationFrame(this.frame)
    this.frame = 0
  }

  private tick = (now: number) => {
    const dt = Math.min(0.05, Math.max(0, (now - this.last) / 1000))
    this.last = now
    const moving = springStep(this.o, [['l', 'vl', 'tl']], GLIDE, dt)
    this.paint()
    this.frame = moving ? requestAnimationFrame(this.tick) : 0
  }

  private paint() {
    const p = clamp(this.o.l, 0, 1)
    this.els.wrap.style.setProperty('--p', p.toFixed(4))
    // the thumb (24 px wide) rides the frost's front
    if (this.els.thumb && this.W) this.els.thumb.style.transform = `translateX(${(p * Math.max(0, this.W - 24)).toFixed(2)}px)`
  }
}
