import { springStep, type SpringPreset } from './spring'

/**
 * Scroll-progress fill for the search capsule.
 *
 * The level `l` (0..1) follows scroll progress on a critically damped spring, so it glides and never
 * overshoots or wobbles. Its edge is a soft line of light. While the page moves, a glow is pushed out
 * ahead of the edge in the direction of travel: longer and brighter the faster you scroll. When the
 * page stops, the glow draws back into the edge and the loop ends.
 *
 * One rAF loop runs while anything moves. Painting writes one transform, the glow's width and opacity,
 * and `--p` (for tests); sizes are read on resize.
 */
export interface LiquidEls {
  /** container that carries `--p` */
  wrap: HTMLElement
  svg: SVGSVGElement
  /** the slider thumb, moved with transform */
  thumb?: HTMLElement | null
}

const clamp = (x: number, a: number, b: number) => Math.max(a, Math.min(b, x))
/** critically damped: k 120, c = 2 * sqrt(120) */
const GLIDE: SpringPreset = [120, 22]
/** scroll speed (page px/s) that counts as full momentum: a brisk flick */
const FAST = 2400
/** glow ahead of the edge: length in px at rest and at full momentum, and its opacity */
const REACH = [0, 46] as const
const SHINE = [0, 0.85] as const

export class Liquid {
  private o = { l: 0, vl: 0, tl: 0 }
  /** smoothed page scroll speed (px/s), momentum 0..1, direction of travel */
  private vs = 0
  private mo = 0
  private dir = 1
  private sample = { y: 0, t: 0 }
  private W = 0
  private H = 0
  private frame = 0
  private last = 0
  private q: Record<string, SVGGraphicsElement | null>

  constructor(
    private els: LiquidEls,
    /** reduced motion: a flat fill that jumps to the target, no glow */
    private flat: boolean,
  ) {
    const $ = (k: string) => els.svg.querySelector<SVGGraphicsElement>(`[data-lq=${k}]`)
    this.q = { root: $('root'), front: $('front'), body: $('body'), rim: $('rim'), glow: $('glow'), ahead: $('ahead'), behind: $('behind'), flat: $('flat'), grad: $('grad') }
  }

  get level() {
    return this.o.l
  }
  get running() {
    return this.frame !== 0
  }
  /** 0..1, how far the glow is pushed out (tests) */
  get momentum() {
    return this.mo
  }

  size(W: number, H: number) {
    if (!W || !H || (W === this.W && H === this.H)) return
    this.W = W
    this.H = H
    const { flat, grad, body, glow, rim } = this.q
    for (const el of [flat, body]) {
      el?.setAttribute('x', String(-W - 24))
      el?.setAttribute('width', String(W + 24))
      el?.setAttribute('height', String(H))
    }
    glow?.setAttribute('height', String(H))
    rim?.setAttribute('y2', String(H))
    grad?.setAttribute('y2', String(H))
    this.paint()
  }

  /** Glide toward progress p (0..1). `y` is the page scroll position; its speed pushes the glow. */
  to(p: number, y?: number) {
    const o = this.o
    const now = performance.now()
    if (this.flat) {
      o.l = o.tl = p
      o.vl = 0
      return this.paint()
    }
    if (y != null) {
      const dt = (now - this.sample.t) / 1000
      if (dt > 0 && dt < 0.12) {
        const v = (y - this.sample.y) / dt
        this.vs += (v - this.vs) * 0.35
      }
      this.sample = { y, t: now }
    }
    o.tl = p
    this.run()
  }

  /** Jump without animation (view switches). */
  jump(p: number) {
    const o = this.o
    o.l = o.tl = p
    o.vl = 0
    this.vs = this.mo = 0
    this.sample = { y: scrollY, t: performance.now() }
    this.stop()
    this.paint()
  }

  stop() {
    cancelAnimationFrame(this.frame)
    this.frame = 0
  }

  private run() {
    if (this.frame) return
    this.last = performance.now()
    this.frame = requestAnimationFrame(this.tick)
  }

  private tick = (now: number) => {
    const dt = Math.min(0.05, Math.max(0, (now - this.last) / 1000))
    this.last = now
    // no scroll event for a moment means the page stopped: the speed falls away
    if (now - this.sample.t > 70) this.vs *= Math.exp(-dt * 12)
    if (Math.abs(this.vs) < 4) this.vs = 0
    if (Math.abs(this.vs) > 30) this.dir = Math.sign(this.vs)
    // an ease-out of speed, so a slow read-scroll still shows a little light
    const u = Math.min(1, Math.abs(this.vs) / FAST)
    const want = u ? (1 - Math.exp(-3 * u)) / (1 - Math.exp(-3)) : 0
    // the glow reaches out quickly and draws back slowly
    this.mo += (want - this.mo) * (1 - Math.exp(-dt * (want > this.mo ? 9 : 3.5)))
    if (this.mo < 0.003 && !want) this.mo = 0
    const moving = springStep(this.o, [['l', 'vl', 'tl']], GLIDE, dt)
    this.paint()
    this.frame = moving || this.mo ? requestAnimationFrame(this.tick) : 0
  }

  private paint() {
    const { W, H, o, q } = this
    if (!W || !H) return
    const x = clamp(o.l, 0, 1) * W
    this.els.wrap.style.setProperty('--p', clamp(o.l, 0, 1).toFixed(4))
    // the thumb (24 px wide) stays inside the capsule
    if (this.els.thumb) this.els.thumb.style.transform = `translateX(${(clamp(x, 12, Math.max(12, W - 12)) - 12).toFixed(2)}px)`
    // hidden at 0 so no sliver shows in the capsule's corner
    q.root?.setAttribute('opacity', clamp(o.l * 14, 0, 1).toFixed(3))
    if (this.flat) {
      q.flat?.setAttribute('transform', `translate(${x.toFixed(2)} 0)`)
      return
    }
    q.front?.setAttribute('transform', `translate(${x.toFixed(2)} 0)`)
    // the glow leads in the direction of travel and fades near the ends of the capsule
    const room = this.dir > 0 ? W - x : x
    const reach = Math.min(room, REACH[0] + (REACH[1] - REACH[0]) * this.mo)
    const g = q.glow
    if (g) {
      g.setAttribute('width', Math.max(0, reach).toFixed(2))
      g.setAttribute('x', this.dir > 0 ? '0' : (-reach).toFixed(2))
      const lead = this.dir > 0 ? q.ahead : q.behind
      if (lead) g.setAttribute('fill', `url(#${lead.id})`)
      g.setAttribute('opacity', (SHINE[0] + (SHINE[1] - SHINE[0]) * this.mo).toFixed(3))
    }
    q.rim?.setAttribute('opacity', (0.55 + 0.45 * this.mo).toFixed(3))
  }
}
