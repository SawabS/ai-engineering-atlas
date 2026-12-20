import { springStep, type SpringPreset } from './spring'

/**
 * Scroll progress drawn on the search field's border.
 *
 * Two strokes start together at the field's leading end and run along its top and bottom edges,
 * meeting at the trailing end when the page is read to the bottom, so the light's position along
 * the field reads like a progress bar. Each stroke has a bright head (a point of light) and a soft
 * blurred glow trailing behind it.
 *
 * The level `l` (0..1) follows scroll progress on a critically damped spring, so it glides and never
 * overshoots. Scrolling down stretches the glow and brightens the head, more the faster you go;
 * when the page stops the glow settles back to a short ember and the loop ends. Scrolling up only
 * draws the stroke back; no light is pushed backwards.
 *
 * One rAF loop runs while anything moves. Sizes and path lengths are read on resize, not per frame.
 */
export interface TraceEls {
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
/** glow length behind the head, in px, at rest and at full momentum */
export const TAIL = [14, 90] as const
/** glow opacity at rest and at full momentum */
const SHINE = [0.7, 1] as const
/** the stroke sits this far inside the field's edge */
const INSET = 0.75

export class Trace {
  private o = { l: 0, vl: 0, tl: 0 }
  private vs = 0
  private mo = 0
  private sample = { y: 0, t: 0 }
  private W = 0
  private H = 0
  private len = 0
  private frame = 0
  private last = 0
  private paths: SVGPathElement[]
  private lines: SVGPathElement[]
  private glows: SVGPathElement[]
  private heads: SVGGElement[]
  private root: SVGGElement | null

  constructor(
    private els: TraceEls,
    /** reduced motion: the stroke jumps to the target, with no glow and no head */
    private flat: boolean,
  ) {
    const all = <T extends Element>(k: string) => [...els.svg.querySelectorAll<T>(`[data-tr=${k}]`)]
    this.lines = all<SVGPathElement>('line')
    this.glows = all<SVGPathElement>('glow')
    this.heads = all<SVGGElement>('head')
    this.paths = [...this.lines, ...this.glows, ...all<SVGPathElement>('track')]
    this.root = els.svg.querySelector<SVGGElement>('[data-tr=root]')
  }

  get level() {
    return this.o.l
  }
  get running() {
    return this.frame !== 0
  }
  /** 0..1, how far the glow is stretched (tests) */
  get momentum() {
    return this.mo
  }

  size(W: number, H: number) {
    if (!W || !H || (W === this.W && H === this.H)) return
    this.W = W
    this.H = H
    const i = INSET
    const r = H / 2
    const ri = r - i
    const mid = H / 2
    // top: leading end, over the top edge, down to the trailing end; bottom mirrors it
    const top = `M${i} ${mid}A${ri} ${ri} 0 0 1 ${r} ${i}L${W - r} ${i}A${ri} ${ri} 0 0 1 ${W - i} ${mid}`
    const bot = `M${i} ${mid}A${ri} ${ri} 0 0 0 ${r} ${H - i}L${W - r} ${H - i}A${ri} ${ri} 0 0 0 ${W - i} ${mid}`
    for (const p of this.paths) p.setAttribute('d', p.dataset.side === 'b' ? bot : top)
    this.len = this.lines[0]?.getTotalLength() ?? 0
    this.paint()
  }

  /** Glide toward progress p (0..1). `y` is the page scroll position; its speed stretches the glow. */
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
    // only forward travel stretches the light; an ease-out of speed so a slow read-scroll still shows some
    const u = Math.min(1, Math.max(0, this.vs) / FAST)
    const want = u ? (1 - Math.exp(-3 * u)) / (1 - Math.exp(-3)) : 0
    // the glow reaches out quickly and draws back slowly
    this.mo += (want - this.mo) * (1 - Math.exp(-dt * (want > this.mo ? 9 : 3.5)))
    if (this.mo < 0.003 && !want) this.mo = 0
    const moving = springStep(this.o, [['l', 'vl', 'tl']], GLIDE, dt)
    this.paint()
    this.frame = moving || this.mo ? requestAnimationFrame(this.tick) : 0
  }

  private paint() {
    const { W, H, len, o } = this
    if (!W || !H || !len) return
    const p = clamp(o.l, 0, 1)
    const at = p * len
    this.els.wrap.style.setProperty('--p', p.toFixed(4))
    // the thumb (24 px wide) rides the light's position along the field
    if (this.els.thumb) {
      const x = this.lines[0].getPointAtLength(at).x
      this.els.thumb.style.transform = `translateX(${(clamp(x, 12, Math.max(12, W - 12)) - 12).toFixed(2)}px)`
    }
    // nothing at all at the very top, so no dot sits on the field's end before reading starts
    this.root?.setAttribute('opacity', clamp(p * 40, 0, 1).toFixed(3))
    const dash = `${at.toFixed(2)} ${(len + 2).toFixed(2)}`
    for (const l of this.lines) l.style.strokeDasharray = dash
    if (this.flat) return
    const tail = Math.min(at, TAIL[0] + (TAIL[1] - TAIL[0]) * this.mo)
    const shine = (SHINE[0] + (SHINE[1] - SHINE[0]) * this.mo).toFixed(3)
    for (const g of this.glows) {
      g.style.strokeDasharray = `0 ${(at - tail).toFixed(2)} ${tail.toFixed(2)} ${(len + 2).toFixed(2)}`
      g.setAttribute('opacity', shine)
      g.dataset.tail = tail.toFixed(2)
    }
    const top = this.lines[0].getPointAtLength(at)
    const bot = (this.lines[1] ?? this.lines[0]).getPointAtLength(at)
    const k = (1 + 0.45 * this.mo).toFixed(3)
    this.heads.forEach((h, n) => {
      const pt = n ? bot : top
      h.setAttribute('transform', `translate(${pt.x.toFixed(2)} ${pt.y.toFixed(2)}) scale(${k})`)
      h.setAttribute('opacity', shine)
    })
  }
}
