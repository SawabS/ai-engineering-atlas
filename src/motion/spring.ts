/**
 * Glass & Spring physics, typed port of v1 motion.js.
 *
 * Presets are [stiffness, damping] with unit mass. Everything that follows a finger
 * (sheets, dock, camera, progress fill) runs on these springs, never on fixed-duration tweens.
 * The integrator sub-steps at 8 ms so results match v1 at any frame rate.
 */
export type SpringPreset = readonly [stiffness: number, damping: number]

export const SPRING = {
  gentle: [120, 20],
  snappy: [260, 26],
  dots: [70, 13.5],
} as const satisfies Record<string, SpringPreset>

const reduceMq = typeof matchMedia === 'function' ? matchMedia('(prefers-reduced-motion: reduce)') : null
/** true when the user prefers reduced motion: springs jump straight to their target */
export const still = () => !!reduceMq?.matches

type Key<T> = readonly [pos: keyof T, vel: keyof T, target: keyof T]

/** Advance one or more [position, velocity, target] triples on `o`. Returns true while moving. */
export function springStep<T extends Record<string, number>>(
  o: T,
  keys: readonly Key<T>[],
  [k, c]: SpringPreset,
  dt: number,
): boolean {
  let moving = false
  const n = Math.max(1, Math.ceil(dt / 0.008))
  const h = dt / n
  const r = o as Record<keyof T, number>
  for (const [p, v, t] of keys) {
    for (let i = 0; i < n; i++) {
      r[v] += (k * (r[t] - r[p]) - c * r[v]) * h
      r[p] += r[v] * h
    }
    if (Math.abs(r[v]) < 0.0005 && Math.abs(r[t] - r[p]) < 0.0005) {
      r[p] = r[t]
      r[v] = 0
    } else moving = true
  }
  return moving
}

/** One animated number with its own rAF loop that stops when settled. */
export class SpringValue {
  private s = { p: 0, v: 0, t: 0 }
  private frame = 0
  constructor(
    value: number,
    private apply: (v: number) => void,
    public preset: SpringPreset = SPRING.snappy,
  ) {
    this.s = { p: value, v: 0, t: value }
    apply(value)
  }
  get value() {
    return this.s.p
  }
  get target() {
    return this.s.t
  }
  to(t: number, { velocity, now = false }: { velocity?: number; now?: boolean } = {}) {
    this.s.t = t
    if (velocity != null) this.s.v = velocity
    if (now || still()) return this.set(t)
    this.run()
  }
  set(v: number) {
    this.stop()
    this.s.p = this.s.t = v
    this.s.v = 0
    this.apply(v)
  }
  stop() {
    cancelAnimationFrame(this.frame)
    this.frame = 0
  }
  private run() {
    if (this.frame) return
    let last = performance.now()
    const tick = (t: number) => {
      const dt = Math.min(0.05, (t - last) / 1000)
      last = t
      const on = springStep(this.s, [['p', 'v', 't']], this.preset, dt)
      this.apply(this.s.p)
      this.frame = on ? requestAnimationFrame(tick) : 0
    }
    this.frame = requestAnimationFrame(tick)
  }
}

/** iOS-style rubber band past the limits. */
export const rubber = (x: number, min: number, max: number, k = 0.22) =>
  x > max ? max + (x - max) * k : x < min ? min - (min - x) * k : x
/** Where a released gesture would come to rest. */
export const project = (pos: number, v: number, t = 0.18) => pos + v * t
/** Index of the stop closest to `aim`. */
export const nearest = (stops: number[], aim: number) =>
  stops.reduce((b, s, i) => (Math.abs(s - aim) < Math.abs(stops[b] - aim) ? i : b), 0)

/**
 * Graph camera: spring toward a target (x, y and log-zoom on `gentle`), or a decaying glide after a fling.
 */
export class Camera {
  x = 0
  y = 0
  z = 1
  vx = 0
  vy = 0
  vz = 0
  tx = 0
  ty = 0
  /** target zoom, stored as log(z) */
  tz = 0
  /** current log(z) */
  l = 0
  min = 0.02
  max = 40
  private frame = 0
  private glide: { vx: number; vy: number } | null = null
  constructor(private redraw: () => void) {}

  to(x: number, y: number, z: number, now = still()) {
    z = Math.max(this.min, Math.min(this.max, z))
    this.glide = null
    this.tx = x
    this.ty = y
    this.tz = Math.log(z)
    this.l = Math.log(this.z)
    if (now) {
      cancelAnimationFrame(this.frame)
      this.frame = 0
      this.x = x
      this.y = y
      this.z = z
      this.l = this.tz
      this.vx = this.vy = this.vz = 0
      this.redraw()
    } else this.run()
  }
  hold() {
    cancelAnimationFrame(this.frame)
    this.frame = 0
    this.glide = null
    this.vx = this.vy = this.vz = 0
  }
  fling(vx: number, vy: number) {
    if (still() || Math.hypot(vx, vy) * this.z < 60) return
    this.glide = { vx, vy }
    this.run()
  }
  get running() {
    return this.frame !== 0
  }
  private run() {
    if (this.frame) return
    let last = performance.now()
    const tick = (t: number) => {
      const dt = Math.min(0.05, (t - last) / 1000)
      last = t
      let on: boolean
      if (this.glide) {
        const f = Math.exp(-4.2 * dt)
        this.x += this.glide.vx * dt
        this.y += this.glide.vy * dt
        this.glide.vx *= f
        this.glide.vy *= f
        on = Math.hypot(this.glide.vx, this.glide.vy) * this.z > 6
        if (!on) {
          this.glide = null
          this.tx = this.x
          this.ty = this.y
          this.tz = Math.log(this.z)
        }
      } else {
        // screen-space spring so pans feel the same at every zoom
        const s = this.z
        const o = {
          x: this.x * s, y: this.y * s, tx: this.tx * s, ty: this.ty * s,
          vx: this.vx, vy: this.vy, l: this.l * 400, tl: this.tz * 400, vz: this.vz,
        }
        on = springStep(o, [['x', 'vx', 'tx'], ['y', 'vy', 'ty'], ['l', 'vz', 'tl']], SPRING.gentle, dt)
        this.x = o.x / s
        this.y = o.y / s
        this.vx = o.vx
        this.vy = o.vy
        this.vz = o.vz
        this.l = o.l / 400
        this.z = Math.exp(this.l)
        if (!on) {
          this.x = this.tx
          this.y = this.ty
          this.z = Math.exp(this.tz)
        }
      }
      this.redraw()
      this.frame = on ? requestAnimationFrame(tick) : 0
    }
    this.frame = requestAnimationFrame(tick)
  }
}
