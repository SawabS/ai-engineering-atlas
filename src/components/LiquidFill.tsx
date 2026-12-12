import { useEffect, useId, useRef, useSyncExternalStore, type KeyboardEvent, type RefObject } from 'react'
import type { Category } from '../data/types'
import { buzz } from '../motion/haptics'
import { Liquid } from '../motion/liquid'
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
 * The capsule's liquid scroll-progress fill and its scrubber.
 *
 * Drag horizontally anywhere on the capsule to scrub the chapter (8 px threshold, so a tap still
 * opens the navigator); release with velocity to glide. The slider (role="slider") is the thumb at
 * the liquid's edge: it takes the arrow keys, Home and End, and steps by section.
 */
export function LiquidFill({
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
  const liquid = useRef<Liquid | null>(null)
  /** true while a scrub or its glide is moving the page: section changes then buzz */
  const gesture = useRef(false)
  const glide = useRef<SpringValue | null>(null)
  const gid = 'lq' + useId().replace(/[^a-zA-Z0-9_-]/g, '')
  const reading = view === 'read' && !!cat

  // the liquid itself: size from a ResizeObserver, level from scroll progress
  useEffect(() => {
    const w = wrap.current
    const v = svg.current
    if (!w || !v) return
    const lq = new Liquid({ wrap: w, svg: v, thumb: thumb.current }, reduced)
    liquid.current = lq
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
      liquid.current = null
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
        <svg ref={svg} className={s.liquid} width="100%" height="100%">
          <defs>
            <linearGradient id={gid} data-lq="grad" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="40">
              <stop offset="0" className={s.tintTop} />
              <stop offset="1" className={s.tintDeep} />
            </linearGradient>
            {/* the edge: no line, the fill fades out over a few pixels; a glow stretches that fade forward */}
            <linearGradient id={gid + 'f'} data-lq="feather" gradientUnits="userSpaceOnUse" x1="-14" y1="0" x2="0" y2="0">
              <stop offset="0" stopColor="#fff" />
              <stop offset="1" stopColor="#fff" stopOpacity="0" />
            </linearGradient>
            <mask id={gid + 'm'} maskUnits="userSpaceOnUse" x="-9999" y="-50" width="20000" height="200">
              <rect x="-9999" y="-50" width="20000" height="200" fill={`url(#${gid}f)`} />
            </mask>
            <linearGradient id={gid + 'a'} data-lq="ahead" gradientUnits="objectBoundingBox" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0" className={s.glowCold} />
              <stop offset=".55" className={s.glowHot} />
              <stop offset="1" className={s.glowHot} />
            </linearGradient>
          </defs>
          <g data-lq="root" opacity="0">
            {reduced ? (
              <rect data-lq="flat" className={s.flat} x="0" y="0" width="0" height="0" />
            ) : (
              <g data-lq="front" mask={`url(#${gid}m)`}>
                <rect data-lq="body" x="0" y="0" width="0" height="0" fill={`url(#${gid})`} />
                <rect data-lq="glow" x="0" y="0" width="0" height="0" opacity="0" fill={`url(#${gid}a)`} />
              </g>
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
