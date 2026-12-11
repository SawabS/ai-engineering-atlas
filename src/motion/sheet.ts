import { nearest, project, rubber, SPRING, SpringValue } from './spring'

/**
 * Draggable bottom sheet with detents (v1 Motion.Sheet). Height lives in --sheet on the box.
 * Drag the `.grab` handle; release projects the velocity and springs to the nearest detent.
 */
export class Sheet {
  at = 0
  readonly h: SpringValue
  private drag: { id: number; y: number; h: number; on: boolean; last: [number, number]; v: number } | null = null
  private skip = false
  private off: (() => void)[] = []

  constructor(
    private box: HTMLElement,
    private stops: () => number[],
    private opts: { close?: () => void; onChange?: (i: number) => void } = {},
  ) {
    this.h = new SpringValue(0, (v) => box.style.setProperty('--sheet', `${Math.max(0, v)}px`), SPRING.snappy)
    const grab = box.querySelector<HTMLElement>('[data-grab]')
    const down = (e: PointerEvent) => {
      if (e.button || !(e.target as Element).closest('[data-grab]')) return
      this.h.stop()
      this.skip = false
      this.drag = { id: e.pointerId, y: e.clientY, h: this.h.value, on: false, last: [e.clientY, performance.now()], v: 0 }
      try {
        grab?.setPointerCapture(e.pointerId)
      } catch {
        /* capture is best effort */
      }
    }
    const move = (e: PointerEvent) => {
      const d = this.drag
      if (!d || d.id !== e.pointerId) return
      if (!d.on && Math.abs(e.clientY - d.y) < 6) return
      d.on = this.skip = true
      const now = performance.now()
      const hs = this.heights()
      d.v = 0.6 * d.v + 0.4 * ((d.last[0] - e.clientY) / Math.max(1, now - d.last[1])) * 1000
      d.last = [e.clientY, now]
      this.h.set(rubber(d.h + d.y - e.clientY, this.opts.close ? 0 : hs[0], hs[hs.length - 1]))
    }
    const end = (e: PointerEvent) => {
      const d = this.drag
      if (!d || d.id !== e.pointerId) return
      this.drag = null
      if (!d.on) return
      const v = performance.now() - d.last[1] > 90 ? 0 : d.v
      const aim = project(this.h.value, v)
      const hs = this.heights()
      if (this.opts.close && aim < hs[0] * 0.6) return this.opts.close()
      this.go(nearest(hs, aim), { velocity: v })
    }
    const click = () => {
      if (this.skip) {
        this.skip = false
        return
      }
      this.go(this.at > 0 ? 0 : 1)
    }
    const key = (e: KeyboardEvent) => {
      const k = ({ ArrowUp: 1, ArrowDown: -1 } as Record<string, number>)[e.key]
      if (k) {
        e.preventDefault()
        this.go(Math.max(0, Math.min(this.stops().length - 1, this.at + k)))
      }
    }
    box.addEventListener('pointerdown', down)
    addEventListener('pointermove', move)
    addEventListener('pointerup', end)
    addEventListener('pointercancel', end)
    grab?.addEventListener('click', click)
    grab?.addEventListener('keydown', key)
    this.off.push(
      () => box.removeEventListener('pointerdown', down),
      () => removeEventListener('pointermove', move),
      () => removeEventListener('pointerup', end),
      () => removeEventListener('pointercancel', end),
      () => grab?.removeEventListener('click', click),
      () => grab?.removeEventListener('keydown', key),
    )
  }

  heights() {
    return this.stops().map((h) => Math.round(Math.min(h, innerHeight - 96)))
  }

  go(i: number, { velocity, now = false }: { velocity?: number; now?: boolean } = {}) {
    const was = this.at
    this.at = i
    this.box.querySelector('[data-grab]')?.setAttribute('aria-expanded', String(i > 0))
    this.h.to(this.heights()[i], { velocity, now })
    if (was !== i) this.opts.onChange?.(i)
  }

  destroy() {
    this.h.stop()
    this.off.forEach((f) => f())
  }
}
