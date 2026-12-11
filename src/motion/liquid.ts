import { SPRING, springStep } from './spring'

/**
 * Liquid fill for the search capsule (Task 2).
 *
 * State is coupled, so it runs on springStep in one rAF loop that stops when everything settles:
 * - level `l` (0..1) springs on `gentle` toward scroll progress. Fast scrolls hand the level some
 *   of their velocity, so a flick overshoots slightly and settles in about 600 ms.
 * - wave `a` (px, signed) springs on `dots` toward a target set by the level's velocity, so the
 *   surface ripples while the level moves and sloshes once as it stops. Its sign follows the
 *   direction of travel: reversing sends the wave back.
 *
 * Painting writes only SVG transforms and opacity (plus `--p` for tests); sizes are read on resize.
 */
export interface LiquidEls {
  /** container that carries `--p` */
  wrap: HTMLElement
  svg: SVGSVGElement
  /** the slider thumb, moved with transform */
  thumb?: HTMLElement | null
}

const clamp = (x: number, a: number, b: number) => Math.max(a, Math.min(b, x))
const frac = (x: number) => ((x % 1) + 1) % 1
/** meniscus bow: the surface bulges this many px at the middle */
const BOW = 2.5

export class Liquid {
  private o = { l: 0, vl: 0, tl: 0, a: 0, va: 0, ta: 0 }
  private phase = 0
  private dir = 1
  private W = 0
  private H = 0
  private lambda = 1
  private frame = 0
  private last = 0
  private lastTarget = { p: 0, t: 0 }
  private q: Record<string, SVGGraphicsElement | null>

  constructor(
    private els: LiquidEls,
    /** reduced motion: a flat fill that jumps to the target, no wave */
    private flat: boolean,
  ) {
    const $ = (k: string) => els.svg.querySelector<SVGGraphicsElement>(`[data-lq=${k}]`)
    this.q = {
      root: $('root'), front: $('front'), back: $('back'), bodyF: $('bodyF'), bodyB: $('bodyB'),
      waveF: $('waveF'), waveB: $('waveB'), rim: $('rim'), flat: $('flat'), grad: $('grad'), glint: $('glint'),
    }
  }

  get level() {
    return this.o.l
  }
  get running() {
    return this.frame !== 0
  }

  size(W: number, H: number) {
    if (!W || !H || (W === this.W && H === this.H)) return
    this.W = W
    this.H = H
    this.lambda = H * 0.9
    const far = -W - 24
    const { bodyF, bodyB, waveF, waveB, flat, grad, rim, glint } = this.q
    const body = (x0: number) => `M${x0} 0H${-BOW}Q${BOW * 3} ${H / 2} ${-BOW} ${H}H${x0}Z`
    bodyF?.setAttribute('d', body(far))
    // the back layer is a deeper band just behind the meniscus, so the body keeps its 20% to 46% tints
    bodyB?.setAttribute('d', body(-22))
    rim?.setAttribute('d', `M${-BOW - 1} 5Q${BOW * 3 - 1} ${H / 2} ${-BOW - 1} ${H - 5}`)
    // specular glint on the upper curve of the meniscus
    glint?.setAttribute('cx', String(-BOW - 2.5))
    glint?.setAttribute('cy', String(H * 0.3))
    glint?.setAttribute('ry', String(H * 0.16))
    // one unit of amplitude, a little more than one wavelength above and below so it can travel
    const L = this.lambda
    let w = `M-1 ${-L}`
    for (let y = -L; y <= H + L + 0.01; y += L / 10) w += `L${Math.sin((2 * Math.PI * y) / L).toFixed(4)} ${y.toFixed(2)}`
    w += `L-1 ${H + L}Z`
    waveF?.firstElementChild?.setAttribute('d', w)
    waveB?.firstElementChild?.setAttribute('d', w)
    if (flat) {
      flat.setAttribute('x', String(-W))
      flat.setAttribute('width', String(W))
      flat.setAttribute('height', String(H))
    }
    grad?.setAttribute('y2', String(H))
    this.paint()
  }

  /** Spring toward progress p (0..1). */
  to(p: number) {
    const o = this.o
    const now = performance.now()
    const dt = (now - this.lastTarget.t) / 1000
    if (this.flat) {
      o.l = o.tl = p
      o.vl = o.a = o.va = o.ta = 0
      this.lastTarget = { p, t: now }
      return this.paint()
    }
    // a fast scroll gives the level some of its velocity: momentum, then a slight overshoot
    if (dt > 0 && dt < 0.1) {
      const sv = (p - this.lastTarget.p) / dt
      if (Math.abs(sv) > Math.abs(o.vl)) o.vl += (sv - o.vl) * 0.4
    }
    this.lastTarget = { p, t: now }
    o.tl = p
    this.run()
  }

  /** Jump without animation (view switches). */
  jump(p: number) {
    const o = this.o
    o.l = o.tl = p
    o.vl = o.a = o.va = o.ta = 0
    this.lastTarget = { p, t: performance.now() }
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

  private tick = (t: number) => {
    const dt = Math.min(0.05, Math.max(0, (t - this.last) / 1000))
    this.last = t
    const o = this.o
    const edgeV = o.vl * this.W
    if (Math.abs(edgeV) > 4) this.dir = Math.sign(edgeV)
    o.ta = clamp(edgeV * 0.03, -5, 5)
    const m1 = springStep(o, [['l', 'vl', 'tl']], SPRING.gentle, dt)
    let m2 = springStep(o, [['a', 'va', 'ta']], SPRING.dots, dt)
    // the wave is in px: under a twentieth of a pixel it is still, so the loop can stop in about 600 ms
    if (m2 && !o.ta && Math.abs(o.a) < 0.05 && Math.abs(o.va) < 0.5) {
      o.a = o.va = 0
      m2 = false
    }
    this.phase += this.dir * dt * (0.9 + Math.min(2.4, Math.abs(edgeV) / 80))
    this.paint()
    this.frame = m1 || m2 ? requestAnimationFrame(this.tick) : 0
  }

  private paint() {
    const { W, H, o, q } = this
    const p = clamp(o.l, -0.04, 1.04)
    const x = p * W
    this.els.wrap.style.setProperty('--p', clamp(o.l, 0, 1).toFixed(4))
    // the thumb (24 px wide) stays inside the capsule
    if (this.els.thumb) this.els.thumb.style.transform = `translateX(${(clamp(x, 12, Math.max(12, W - 12)) - 12).toFixed(2)}px)`
    // hidden at 0 so no sliver shows in the capsule's corner
    q.root?.setAttribute('opacity', clamp(o.l * 14, 0, 1).toFixed(3))
    if (this.flat) {
      q.flat?.setAttribute('transform', `translate(${x.toFixed(2)} 0)`)
      return
    }
    const A = Math.abs(o.a)
    // surface tilts with the slosh; the back layer lags behind the front in proportion to speed
    const tilt = clamp(-o.a * 1.4, -8, 8)
    const lean = (dx: number, k: number) => `translate(${(x + dx).toFixed(2)} ${H / 2}) skewX(${(tilt * k).toFixed(2)}) translate(0 ${-H / 2})`
    q.front?.setAttribute('transform', lean(0, 1))
    q.back?.setAttribute('transform', lean(clamp(-o.vl * W * 0.025, -6, 6), 0.7))
    q.bodyF?.setAttribute('transform', `translate(${(-A).toFixed(2)} 0)`)
    q.bodyB?.setAttribute('transform', `translate(${(-A * 0.8).toFixed(2)} 0)`)
    const ph = this.phase + (o.a < 0 ? 0.5 : 0)
    const L = this.lambda
    q.waveF?.setAttribute('transform', `translate(0 ${(frac(ph) * L - L).toFixed(2)}) scale(${A.toFixed(3)} 1)`)
    q.waveB?.setAttribute('transform', `translate(0 ${(frac(ph + 0.35) * L - L).toFixed(2)}) scale(${(A * 0.8).toFixed(3)} 1)`)
    const calm = clamp(1 - A / 3, 0, 1).toFixed(3)
    q.rim?.setAttribute('opacity', calm)
    q.glint?.setAttribute('opacity', calm)
  }
}
