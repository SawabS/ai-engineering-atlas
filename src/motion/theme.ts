import { still } from './spring'

/**
 * Theme change revealed as a circle growing out of the sun/moon icon (View Transitions), as in v1.
 * The circle starts at the icon's own size and centre, so it reads as the icon spreading over the
 * page, whether the switch was pressed in the top bar or in the More menu. The reveal is quick but soft:
 * it leaves the icon at once and eases into a gentle landing, timed to the distance it has to cover
 * (about 0.45 to 0.65 s).
 */
export function spreadTheme(button: HTMLElement | null, change: () => void) {
  const doc = document as Document & {
    startViewTransition?: (cb: () => void) => { ready: Promise<void> }
  }
  if (!button || still() || !doc.startViewTransition || document.querySelector('dialog[open]')) return change()
  const icon = button.querySelector<SVGElement>('.sunmoon') ?? button
  const r = icon.getBoundingClientRect()
  const x = r.left + r.width / 2
  const y = r.top + r.height / 2
  const r0 = Math.max(r.width, r.height) / 2
  const R = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y))
  const duration = Math.round(Math.min(650, Math.max(450, 380 + R * 0.15)))
  doc
    .startViewTransition(change)
    .ready.then(() =>
      document.documentElement.animate(
        { clipPath: [`circle(${r0}px at ${x}px ${y}px)`, `circle(${R}px at ${x}px ${y}px)`] },
        { duration, easing: 'cubic-bezier(.25,.6,.2,1)', pseudoElement: '::view-transition-new(root)' },
      ),
    )
    .catch(() => {})
}
