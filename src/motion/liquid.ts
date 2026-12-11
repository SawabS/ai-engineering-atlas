import { SPRING, springStep } from './spring'

/**
 * Liquid fill for the search capsule.
 *
 * The level `l` (0..1) follows scroll progress on the `gentle` spring. The surface is 25 points
 * down the liquid's edge, so it can bend in many places at once. Three things move them, all
 * driven by the reader's scroll speed in page pixels (not by the edge's own speed, which on a
 * long chapter is a few px per flick):
 * - ripples: three waves of different lengths and speeds, one running against the others, so the
 *   edge breaks into many small moving bends while the page moves;
 * - drops: small impulses that land at random points while scrolling and run along the edge as
 *   real waves, because the points form a chain (the usual model for a 2D water surface: each
 *   point springs back, is damped, and is pulled by its neighbours);
 * - a bulge that leans the middle of the surface the way the level is moving. When the page stops
 *   the bulge's target falls away and the under-damped chain sloshes back before it settles.
 * At rest the surface is a meniscus bow. All motion fades near empty and full, so nothing pokes
 * past the capsule's ends.
 *
 * One rAF loop runs while anything moves and stops when everything settles. One layer: painting
 * writes the surface's path `d` and its rim, one transform and opacity (plus `--p` for tests); sizes are read on resize.
 */
export interface LiquidEls {
  /** container that carries `--p` */
  wrap: HTMLElement
  svg: SVGSVGElement
  /** the slider thumb, moved with transform */
  thumb?: HTMLElement | null
}

const clamp = (x: number, a: number, b: number) => Math.max(a, Math.min(b, x))
/** speed response: an ease-out from 0 to 1, so a slow read-scroll still stirs the surface a little */
const stir = (u: number) => Math.sign(u) * ((1 - Math.exp(-3 * Math.abs(u))) / (1 - Math.exp(-3)))
/** surface points down the edge: about one every 2 px on a phone capsule */
const N = 25
/** meniscus: the middle of the surface bulges this many px ahead of its ends */
const BOW = 2.5
/** ripples at full agitation: [amplitude px, wavelength as a share of the height, speed and direction] */
const RIPPLES = [
  [2.0, 1.1, 1],
  [1.1, 0.5, 1.6],
  [0.6, 0.3, -2.4],
] as const
/** bulge of the middle (px) at full speed */
const LEAD = 4.5
/** scroll speed (page px/s) that counts as full agitation: a brisk flick */
const FAST = 2400
/** surface chain: spring to target, damping (under-damped, so it sloshes), neighbour coupling.
 *  S sets how fast a drop's wave runs along the edge: about 60 points a second. */
const K = 150
const C = 8
const S = 3600
/** drops per second while scrolling, at rest speed and at full agitation */
const DROPS = [3, 30] as const
const DROP_SHAPE = [0.25, 0.6, 1, 0.6, 0.25] as const

export class Liquid {
  private o = { l: 0, vl: 0, tl: 0 }
  /** surface displacement, velocity and target per point, px */
  private d = new Float64Array(N)
  private v = new Float64Array(N)
  private t = new Float64Array(N)
  /** the ripples, painted on top of the chain */
  private r = new Float64Array(N)
  /** smoothed page scroll speed (px/s), agitation 0..1, ripple phase, direction of travel */
  private vs = 0
  private agi = 0
  private phase = 0
  private dir = 1
  private sample = { y: 0, t: 0 }
  private W = 0
  private H = 0
  private ys = new Float64Array(N)
  private bow = new Float64Array(N)
  private far = -24
  private frame = 0
  private last = 0
  private q: Record<string, SVGGraphicsElement | null>

  constructor(
    private els: LiquidEls,
    /** reduced motion: a flat fill that jumps to the target, no surface */
    private flat: boolean,
  ) {
    const $ = (k: string) => els.svg.querySelector<SVGGraphicsElement>(`[data-lq=${k}]`)
    this.q = { root: $('root'), front: $('front'), body: $('body'), rim: $('rim'), flat: $('flat'), grad: $('grad') }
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
    this.far = -W - 24
    for (let i = 0; i < N; i++) {
      const u = i / (N - 1)
      this.ys[i] = u * H
      this.bow[i] = BOW * (8 * u * (1 - u) - 1)
    }
    const { flat, grad } = this.q
    if (flat) {
      flat.setAttribute('x', String(-W))
      flat.setAttribute('width', String(W))
      flat.setAttribute('height', String(H))
    }
    grad?.setAttribute('y2', String(H))
    this.paint()
  }

  /** Spring toward progress p (0..1). `y` is the page scroll position, which stirs the surface. */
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
    this.vs = this.agi = 0
    this.d.fill(0)
    this.v.fill(0)
    this.r.fill(0)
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

  /** ripple and bulge fade near empty and full */
  private env() {
    const x = this.o.l * this.W
    return clamp(Math.min(x, this.W - x) / 16, 0, 1)
  }

  private tick = (now: number) => {
    const dt = Math.min(0.05, Math.max(0, (now - this.last) / 1000))
    this.last = now
    const o = this.o
    // no scroll event for a moment means the page stopped: the speed falls away quickly
    if (now - this.sample.t > 70) this.vs *= Math.exp(-dt * 14)
    if (Math.abs(this.vs) < 4) this.vs = 0
    const u = stir(clamp(this.vs / FAST, -1, 1))
    if (Math.abs(this.vs) > 30) this.dir = Math.sign(this.vs)
    // agitation rises fast and settles a little slower, so the ripple outlives the flick briefly
    const ak = Math.abs(u) > this.agi ? 10 : 4
    this.agi += (Math.abs(u) - this.agi) * (1 - Math.exp(-dt * ak))
    if (this.agi < 0.002 && !u) this.agi = 0
    this.phase += this.dir * dt * (0.8 + 2.6 * this.agi)

    const moving = springStep(o, [['l', 'vl', 'tl']], SPRING.gentle, dt)

    // the chain's target is the bulge; ripples ride on top, so short waves show at once
    const e = this.env()
    const { d, v, t, r, ys, H } = this
    for (let i = 0; i < N; i++) {
      t[i] = e * u * LEAD * Math.sin((Math.PI * i) / (N - 1))
      let w = 0
      for (let k = 0; k < RIPPLES.length; k++) {
        const [a, lam, sp] = RIPPLES[k]
        w += a * Math.sin(2 * Math.PI * (ys[i] / (lam * H) - sp * this.phase) + k * 1.7)
      }
      r[i] = e * this.agi * w
    }
    // drops: while the page moves, small impulses land at random points and run along the edge
    if (u && e) {
      let k = dt * (DROPS[0] + (DROPS[1] - DROPS[0]) * this.agi)
      while (k > 0) {
        if (Math.random() < Math.min(1, k)) {
          // a rounded drop over 5 points, so it makes a ripple rather than a kink
          const i = 2 + Math.floor(Math.random() * (N - 4))
          const j = (Math.random() < 0.5 ? -1 : 1) * (25 + 35 * Math.random()) * (0.3 + this.agi) * e
          for (let k2 = -2; k2 <= 2; k2++) v[i + k2] += j * DROP_SHAPE[k2 + 2]
        }
        k -= 1
      }
    }
    // the chain, in fixed 8 ms sub-steps
    const n = Math.max(1, Math.ceil(dt / 0.008))
    const h = dt / n
    for (let s = 0; s < n; s++) {
      for (let i = 0; i < N; i++) {
        const lap = (i > 0 ? d[i - 1] - d[i] : 0) + (i < N - 1 ? d[i + 1] - d[i] : 0)
        v[i] += (K * (t[i] - d[i]) - C * v[i] + S * lap) * h
      }
      for (let i = 0; i < N; i++) d[i] += v[i] * h
    }
    let still = !moving && !this.agi && !u
    for (let i = 0; i < N && still; i++) if (Math.abs(d[i] - t[i]) > 0.03 || Math.abs(v[i]) > 0.3) still = false
    if (still) {
      d.fill(0)
      v.fill(0)
      r.fill(0)
    }
    this.paint()
    this.frame = still ? 0 : requestAnimationFrame(this.tick)
  }

  /** a smooth curve down the edge through x[i], as cubic Béziers (Catmull-Rom) */
  private curve(x: ArrayLike<number>) {
    const { ys } = this
    let s = `L${x[0].toFixed(2)} 0`
    for (let i = 0; i < N - 1; i++) {
      const a = Math.max(0, i - 1)
      const b = Math.min(N - 1, i + 2)
      const c1x = x[i] + (x[i + 1] - x[a]) / 6
      const c1y = ys[i] + (ys[i + 1] - ys[a]) / 6
      const c2x = x[i + 1] - (x[b] - x[i]) / 6
      const c2y = ys[i + 1] - (ys[b] - ys[i]) / 6
      s += `C${c1x.toFixed(2)} ${c1y.toFixed(2)} ${c2x.toFixed(2)} ${c2y.toFixed(2)} ${x[i + 1].toFixed(2)} ${ys[i + 1].toFixed(2)}`
    }
    return s
  }

  private paint() {
    const { W, H, o, q } = this
    if (!W || !H) return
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
    const front = new Float64Array(N)
    for (let i = 0; i < N; i++) front[i] = this.bow[i] + this.d[i] + this.r[i]
    const far = this.far
    const edge = this.curve(front)
    q.front?.setAttribute('transform', `translate(${x.toFixed(2)} 0)`)
    q.body?.setAttribute('d', `M${far} 0${edge}L${far} ${H}Z`)
    q.rim?.setAttribute('d', 'M' + edge.slice(1))
    q.rim?.setAttribute('opacity', (1 - this.agi * 0.5).toFixed(3))
  }
}
