import s from './BrandMark.module.css'

/** Satellites at the four diagonals of the 64-unit grid: chapter colours, clockwise from top left. */
const SATS = [
  { x: 17.2, y: 17.2, k: 'var(--k4)' },
  { x: 46.8, y: 17.2, k: 'var(--k5)' },
  { x: 46.8, y: 46.8, k: 'var(--k2)' },
  { x: 17.2, y: 46.8, k: 'var(--k6)' },
]

/**
 * The Atlas mark: a hub with four satellites on one orbit. At rest a signal leaves the hub along
 * each spoke in turn and the node it reaches blinks; pointing at the brand spins the satellites a
 * quarter turn round the orbit on a spring. Colours are the theme's chapter colours. Motion stops
 * for people who ask for reduced motion.
 */
export function BrandMark({ className = '' }: { className?: string }) {
  return (
    <svg className={`${s.mark} ${className}`} viewBox="0 0 64 64" aria-hidden="true">
      <circle className={s.orbit} cx="32" cy="32" r="21" />
      <g className={s.spin}>
        {SATS.map((p, i) => (
          <g key={i} style={{ '--i': i } as React.CSSProperties}>
            <path className={s.spoke} d={`M32 32L${p.x} ${p.y}`} />
            {/* the signal: a short bright dash that runs out along the spoke */}
            <path className={s.signal} d={`M32 32L${p.x} ${p.y}`} pathLength={1} style={{ stroke: p.k }} />
            <circle className={s.sat} cx={p.x} cy={p.y} r="5.5" style={{ fill: p.k, transformOrigin: `${p.x}px ${p.y}px` }} />
          </g>
        ))}
      </g>
      <circle className={s.hub} cx="32" cy="32" r="9" />
    </svg>
  )
}
