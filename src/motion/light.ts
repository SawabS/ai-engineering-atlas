import { still } from './spring'

/**
 * Pointer rim light (v1 Motion.startLight): cards light and tilt under a mouse,
 * glass panels pick up a beam when the pointer comes within 130 px. Touch gets a short flash.
 * Returns a cleanup function.
 */
export function startLight({ cards = '.card', glass = '.glass', tiltMax = 520 } = {}): () => void {
  if (still()) return () => {}
  let lit: HTMLElement | null = null
  let frame = 0
  let ev: PointerEvent | null = null
  const off = (c: HTMLElement | null) => {
    if (!c) return
    c.classList.remove('lit', 'tilt')
    c.style.removeProperty('--rx')
    c.style.removeProperty('--ry')
  }
  const paint = () => {
    frame = 0
    if (!ev) return
    const { clientX: x, clientY: y } = ev
    const c = (ev.target as Element | null)?.closest?.<HTMLElement>(cards) ?? null
    if (c !== lit) {
      off(lit)
      lit = c
      if (c) {
        c.classList.toggle('tilt', c.offsetWidth < tiltMax)
        c.classList.add('lit')
      }
    }
    if (c) {
      const r = c.getBoundingClientRect()
      const px = x - r.left
      const py = y - r.top
      c.style.setProperty('--mx', `${px}px`)
      c.style.setProperty('--my', `${py}px`)
      if (c.classList.contains('tilt')) {
        c.style.setProperty('--ry', `${((px / r.width - 0.5) * 5).toFixed(2)}deg`)
        c.style.setProperty('--rx', `${(-(py / r.height - 0.5) * 5).toFixed(2)}deg`)
      }
    }
    for (const g of document.querySelectorAll<HTMLElement>(glass)) {
      if (!g.offsetParent && getComputedStyle(g).position !== 'fixed') continue
      const r = g.getBoundingClientRect()
      const dx = Math.max(r.left - x, 0, x - r.right)
      const dy = Math.max(r.top - y, 0, y - r.bottom)
      const near = Math.max(0, 1 - Math.hypot(dx, dy) / 130)
      if (near || +g.style.getPropertyValue('--lit') > 0) {
        g.style.setProperty('--gx', `${x - r.left}px`)
        g.style.setProperty('--gy', `${y - r.top}px`)
        g.style.setProperty('--lit', near.toFixed(2))
      }
    }
  }
  const move = (e: PointerEvent) => {
    if (e.pointerType !== 'mouse') return
    ev = e
    frame ||= requestAnimationFrame(paint)
  }
  const leave = () => {
    off(lit)
    lit = null
    document.querySelectorAll<HTMLElement>(glass).forEach((g) => g.style.setProperty('--lit', '0'))
  }
  const scroll = () => {
    if (lit && !lit.matches(':hover')) {
      off(lit)
      lit = null
    }
  }
  const down = (e: PointerEvent) => {
    if (e.pointerType === 'mouse') return
    const c = (e.target as Element | null)?.closest?.<HTMLElement>(`${cards},${glass}`)
    if (!c) return
    const r = c.getBoundingClientRect()
    const x = `${e.clientX - r.left}px`
    const y = `${e.clientY - r.top}px`
    for (const [k, v] of [['--mx', x], ['--my', y], ['--gx', x], ['--gy', y], ['--lit', '1']]) c.style.setProperty(k, v)
    c.classList.add('lit')
    setTimeout(() => {
      c.classList.remove('lit')
      c.style.setProperty('--lit', '0')
    }, 650)
  }
  addEventListener('pointermove', move, { passive: true })
  document.documentElement.addEventListener('pointerleave', leave)
  addEventListener('scroll', scroll, { passive: true, capture: true })
  addEventListener('pointerdown', down, { passive: true })
  return () => {
    cancelAnimationFrame(frame)
    removeEventListener('pointermove', move)
    document.documentElement.removeEventListener('pointerleave', leave)
    removeEventListener('scroll', scroll, { capture: true })
    removeEventListener('pointerdown', down)
  }
}
