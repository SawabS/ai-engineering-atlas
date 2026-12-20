import { useEffect, useId, useRef, useSyncExternalStore, type KeyboardEvent, type RefObject } from 'react'
import type { Category } from '../data/types'
import { buzz } from '../motion/haptics'
import { Trace } from '../motion/trace'
import { project, SPRING, SpringValue } from '../motion/spring'
import { getState, type View } from '../state/store'
import s from './TopBar.module.css'

const clamp01 = (x: number) => Math.max(0, Math.min(1, x))

const reduceMq = typeof matchMedia === 'function' ? matchMedia('(prefers-reduced-motion: reduce)') : null
const useReducedMotion = () =>
  useSyncExternalStore(
    (f) => {
      reduceMq?.addEventListener?.('change', f)
      return () => reduceMq?.removeEventListener?.('change', f)
    },
    () => !!reduceMq?.matches,
  )

/** How far the document can scroll; read on resize, never per frame. */
const maxScroll = () => Math.max(0, document.documentElement.scrollHeight - innerHeight)
const scrollToP = (p: number, H: number) => window.scrollTo({ top: Math.round(clamp01(p) * H), behavior: 'instant' })

/**
 * The search field's scroll progress, traced along its border, and its scrubber.
 *
 * Drag horizontally anywhere on the capsule to scrub the chapter (8 px threshold, so a tap still
 * opens the navigator); release with velocity to glide. The slider (role="slider") is the thumb under
 * the light's head: it takes the arrow keys, Home and End, and steps by section.
 */
export function ScrollTrace({
  capsule,
  view,
  cat,
  active,
}: {
  capsule: RefObject<HTMLDivElement | null>
  view: View
  cat: Category | null
  active: number
}) {
  const reduced = useReducedMotion()
  const wrap = useRef<HTMLSpanElement>(null)
  const svg = useRef<SVGSVGElement>(null)
  const thumb = useRef<HTMLDivElement>(null)
  const trace = useRef<Trace | null>(null)
  /** true while a scrub or its glide is moving the page: section changes then buzz */
  const gesture = useRef(false)
  const glide = useRef<SpringValue | null>(null)
  const gid = 'lq' + useId().replace(/[^a-zA-Z0-9_-]/g, '')
  const reading = view === 'read' && !!cat

  // the trace itself: size from a ResizeObserver, level from scroll progress
  useEffect(() => {
    const w = wrap.current
    const v = svg.current
    if (!w || !v) return
    const lq = new Trace({ wrap: w, svg: v, thumb: thumb.current }, reduced)
    trace.current = lq
    let H = maxScroll()
    const want = () => (view === 'graph' ? 0 : H > 8 ? clamp01(scrollY / H) : 0)
    const onScroll = () => lq.to(want(), scrollY)
    const ro = new ResizeObserver(() => {
      const r = w.getBoundingClientRect()
      lq.size(r.width, r.height)
      H = maxScroll()
      lq.to(want())
    })
    ro.observe(w)
    ro.observe(document.body)
    addEventListener('scroll', onScroll, { passive: true })
    lq.jump(want())
    return () => {
      ro.disconnect()
      removeEventListener('scroll', onScroll)
      lq.stop()
      trace.current = null
    }
  }, [view, reduced, cat])

  // scrubbing: pointer on the whole capsule, so the edge never has to be found first
  useEffect(() => {
    const el = capsule.current
    if (!el || !reading) return
    let g: { id: number; x0: number; y0: number; p0: number; on: boolean; W: number; H: number; v: number; last: [number, number]; p: number } | null = null
    let swallow = false
    const stopGlide = () => {
      glide.current?.stop()
      gesture.current = !!g?.on
    }
    const down = (e: PointerEvent) => {
      if (e.button) return
      stopGlide()
      swallow = false
      const H = maxScroll()
      const p = H > 0 ? clamp01(scrollY / H) : 0
      g = { id: e.pointerId, x0: e.clientX, y0: e.clientY, p0: p, on: false, W: el.getBoundingClientRect().width, H, v: 0, last: [e.clientX, performance.now()], p }
    }
    const move = (e: PointerEvent) => {
      if (!g || g.id !== e.pointerId) return
      const dx = e.clientX - g.x0
      const dy = e.clientY - g.y0
      if (!g.on) {
        if (Math.abs(dy) >= 8 && Math.abs(dy) > Math.abs(dx)) return void (g = null)
        if (Math.abs(dx) < 8) return
        g.on = gesture.current = true
        // start from here so the page does not jump by the threshold
        g.x0 = e.clientX
        g.last = [e.clientX, performance.now()]
        el.dataset.scrub = ''
        try {
          el.setPointerCapture(e.pointerId)
        } catch {
          /* capture is best effort */
        }
      }
      e.preventDefault()
      const now = performance.now()
      const p = clamp01(g.p0 + (e.clientX - g.x0) / g.W)
      const sample = ((e.clientX - g.last[0]) / g.W / Math.max(1, now - g.last[1])) * 1000
      g.v = 0.6 * g.v + 0.4 * sample
      g.last = [e.clientX, now]
      g.p = p
      scrollToP(p, g.H)
    }
    const end = (e: PointerEvent) => {
      if (!g || g.id !== e.pointerId) return
      const d = g
      g = null
      if (!d.on) return
      delete el.dataset.scrub
      swallow = true
      // a release with velocity keeps gliding to where the flick would land, as the sheet does
      const v = e.type === 'pointercancel' || performance.now() - d.last[1] > 90 ? 0 : d.v
      const aim = clamp01(project(d.p, v))
      if (Math.abs(aim - d.p) * d.H < 2) return void (gesture.current = false)
      const H = d.H
      glide.current = new SpringValue(d.p, (x) => {
        scrollToP(x, H)
        // the spring lands exactly on its target
        if (x === aim) gesture.current = false
      }, SPRING.gentle)
      glide.current.to(aim, { velocity: v })
    }
    // a drag must not also open the navigator: eat the click that follows it
    const click = (e: MouseEvent) => {
      if (!swallow) return
      swallow = false
      e.stopPropagation()
      e.preventDefault()
    }
    const interrupt = () => stopGlide()
    el.addEventListener('pointerdown', down)
    addEventListener('pointermove', move, { passive: false })
    addEventListener('pointerup', end)
    addEventListener('pointercancel', end)
    el.addEventListener('click', click, true)
    addEventListener('wheel', interrupt, { passive: true })
    addEventListener('touchstart', interrupt, { passive: true })
    return () => {
      el.removeEventListener('pointerdown', down)
      removeEventListener('pointermove', move)
      removeEventListener('pointerup', end)
      removeEventListener('pointercancel', end)
      el.removeEventListener('click', click, true)
      removeEventListener('wheel', interrupt)
      removeEventListener('touchstart', interrupt)
      glide.current?.stop()
      delete el.dataset.scrub
    }
  }, [capsule, reading])

  // light haptics at section boundaries while scrubbing or gliding
  const prev = useRef(active)
  useEffect(() => {
    if (prev.current !== active && gesture.current) buzz()
    prev.current = active
  }, [active])

  const n = cat?.items.length ?? 0
  const name = cat && active >= 0 && cat.items[active] ? cat.items[active].name : 'Chapter overview'
  const onKey = (e: KeyboardEvent) => {
    if (!cat) return
    const step = ({ ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1, PageDown: 5, PageUp: -5 } as Record<string, number>)[e.key]
    const cur = getState().active
    let j: number
    if (step) j = cur + step
    else if (e.key === 'Home') j = -1
    else if (e.key === 'End') j = n - 1
    else return
    e.preventDefault()
    glide.current?.stop()
    j = Math.max(-1, Math.min(n - 1, j))
    if (j === cur) return
    if (j < 0) window.scrollTo({ top: 0, behavior: 'instant' })
    else document.getElementById(cat.items[j].slug)?.scrollIntoView({ block: 'start', behavior: 'instant' })
  }

  return (
    <>
      <span className={s.fillWrap} ref={wrap} id="fillwrap" aria-hidden="true">
        <svg ref={svg} className={s.trace} width="100%" height="100%">
          <defs>
            {/* the glow behind each head: the stroke, blurred */}
            <filter id={gid + 'b'} x="-50%" y="-200%" width="200%" height="500%">
              <feGaussianBlur stdDeviation="2.4" />
            </filter>
            <radialGradient id={gid + 'h'}>
              <stop offset="0" className={s.hotCore} />
              <stop offset=".35" className={s.hotMid} />
              <stop offset="1" className={s.hotEdge} />
            </radialGradient>
          </defs>
          {/* the whole border, faint, so the light reads as filling it */}
          <g data-tr="root" opacity="0">
            <path data-tr="track" data-side="t" className={s.track} />
            <path data-tr="track" data-side="b" className={s.track} />
            <path data-tr="line" data-side="t" className={s.line} />
            <path data-tr="line" data-side="b" className={s.line} />
            {!reduced && (
              <>
                <path data-tr="glow" data-side="t" className={s.glow} filter={`url(#${gid}b)`} opacity="0" />
                <path data-tr="glow" data-side="b" className={s.glow} filter={`url(#${gid}b)`} opacity="0" />
                {[0, 1].map((n) => (
                  <g key={n} data-tr="head" opacity="0">
                    <circle r="7" fill={`url(#${gid}h)`} />
                    <circle r="1.6" className={s.spark} />
                  </g>
                ))}
              </>
            )}
          </g>
        </svg>
      </span>
      {reading && (
        <div
          ref={thumb}
          className={s.thumb}
          id="scrub"
          role="slider"
          tabIndex={0}
          aria-label="Reading position"
          aria-orientation="horizontal"
          aria-valuemin={0}
          aria-valuemax={n}
          aria-valuenow={active + 1}
          aria-valuetext={name}
          onKeyDown={onKey}
        >
          <i />
        </div>
      )}
    </>
  )
}
