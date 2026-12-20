import { Fragment, useId, useLayoutEffect, useRef, type CSSProperties, type KeyboardEvent, type ReactNode } from 'react'
import { useFavicons } from '../data/load'
import { host, kvars } from '../data/model'
import { LEVELS, type Category, type Concept, type Level, type Source } from '../data/types'
import { Icon } from './Icon'

/** Inline `code` spans from backticks, without innerHTML. */
export function Rich({ text }: { text: string }) {
  const parts = text.split(/`([^`]+)`/g)
  return (
    <>
      {parts.map((p, i) => (i % 2 ? <code key={i}>{p}</code> : <Fragment key={i}>{p}</Fragment>))}
    </>
  )
}

export function CatPill({ cat, label, children }: { cat: Category; label?: string; children?: ReactNode }) {
  return (
    <span className="pill" style={kvars(cat.i)}>
      <i />
      {label ?? cat.name}
      {children}
    </span>
  )
}

export function LevelBadge({ level }: { level: Level }) {
  return (
    <span className="badge lv" data-l={level}>
      <i />
      {LEVELS[level]}
    </span>
  )
}

export function Fav({ url, size = 18 }: { url: string; size?: number }) {
  const favs = useFavicons()
  const h = host(url)
  const d = favs[h] || favs[h.split('.').slice(-2).join('.')]
  if (d)
    return (
      <span className="fav" aria-hidden="true">
        <img src={d} alt="" width={size} height={size} loading="lazy" decoding="async" />
      </span>
    )
  let x = 0
  for (const ch of h) x = (x * 31 + ch.charCodeAt(0)) >>> 0
  return (
    <span className="fav" aria-hidden="true">
      <b style={{ '--mono-bg': `hsl(${x % 360} 45% 42%)` } as CSSProperties}>{h[0]?.toUpperCase()}</b>
    </span>
  )
}

export function FavStack({ c }: { c: Concept }) {
  return (
    <span className="favs" aria-hidden="true">
      {c.sources.slice(0, 4).map((s) => (
        <Fav key={s.u} url={s.u} size={14} />
      ))}
    </span>
  )
}

export function SourceList({ c }: { c: Concept }) {
  return <SourceLinks list={c.sources} />
}

export function SourceLinks({ list }: { list: Source[] }) {
  return (
    <ul className="srcs">
      {list.map((s) => (
        <li key={s.u}>
          <a className="src" href={s.u} target="_blank" rel="noopener noreferrer">
            <Fav url={s.u} />
            <span>
              <span className="st">{s.t}</span>
              <span className="sd">
                <span>{host(s.u)}</span>
                {s.w ? (
                  <span className="web" title="Surfaced by the live web search for this concept">
                    web
                  </span>
                ) : null}
              </span>
            </span>
            <span className="go">
              <Icon name="link" />
            </span>
          </a>
        </li>
      ))}
    </ul>
  )
}

const GH =
  'M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0 0 16 8c0-4.42-3.58-8-8-8z'

/** Credit line required on every page. */
/** The credit: one line of text, with the GitHub handle as an inline link carrying its mark. */
export function Maker({ className = 'maker', style }: { className?: string; style?: CSSProperties }) {
  return (
    <p className={className} style={style}>
      Designed and built by <b>Sawab Sarkavri</b>
      <span aria-hidden="true"> · </span>
      <a className="gh" href="https://github.com/SawabS" target="_blank" rel="noopener noreferrer">
        <svg viewBox="0 0 16 16" aria-hidden="true">
          <path d={GH} />
        </svg>
        <span className="vh">GitHub: </span>@SawabS
      </a>
    </p>
  )
}

/** Sun that turns into a moon (v1 themeIcon). The parent sets data-now on itself. */
export function ThemeIcon() {
  const id = 'moon-cut-' + useId().replace(/[^a-z0-9]/gi, '')
  return (
    <svg viewBox="0 0 24 24" className="sunmoon" aria-hidden="true">
      <mask id={id}>
        <rect x="0" y="0" width="24" height="24" fill="#fff" />
        <circle className="cut" cx="12" cy="12" r="6.3" fill="#000" />
      </mask>
      <circle className="disc" cx="12" cy="12" r="8.4" mask={`url(#${id})`} />
      <g className="rays">
        {Array.from({ length: 8 }, (_, i) => (
          <line key={i} x1="12" y1="1.9" x2="12" y2={i % 2 ? 3.6 : 4.2} transform={`rotate(${i * 45} 12 12)`} />
        ))}
      </g>
    </svg>
  )
}

/**
 * Segmented switch with a sliding thumb (v1 Motion.segmented).
 * Arrow keys move between options; the thumb follows the pressed button's box.
 */
export function Segmented<V extends string>({
  options,
  value,
  onChange,
  label,
  className = '',
  id,
}: {
  options: { v: V; label: ReactNode }[]
  value: V
  onChange: (v: V) => void
  label: string
  className?: string
  id?: string
}) {
  const box = useRef<HTMLDivElement>(null)
  const thumb = useRef<HTMLElement>(null)
  const first = useRef(true)
  useLayoutEffect(() => {
    const sw = box.current
    const th = thumb.current
    if (!sw || !th) return
    const place = () => {
      const on = sw.querySelector<HTMLElement>('.swb[aria-pressed=true]')
      if (on && on.offsetWidth) {
        th.style.width = `${on.offsetWidth}px`
        th.style.transform = `translateX(${on.offsetLeft}px)`
      }
    }
    if (first.current) {
      first.current = false
      th.style.transition = 'none'
      place()
      void th.offsetWidth
      th.style.transition = ''
    } else place()
    const ro = new ResizeObserver(place)
    ro.observe(sw)
    document.fonts?.ready.then(place)
    return () => ro.disconnect()
  }, [value])
  const onKey = (e: KeyboardEvent) => {
    const k = ({ ArrowRight: 1, ArrowLeft: -1 } as Record<string, number>)[e.key]
    if (!k) return
    const btns = [...(box.current?.querySelectorAll<HTMLButtonElement>('.swb') ?? [])]
    const i = btns.indexOf(document.activeElement as HTMLButtonElement)
    if (i < 0) return
    e.preventDefault()
    const n = (i + k + btns.length) % btns.length
    btns[n].focus()
    onChange(options[n].v)
  }
  return (
    <div ref={box} className={`switch ${className}`} role="group" aria-label={label} id={id} onKeyDown={onKey}>
      <i ref={thumb} className="thumb" aria-hidden="true" />
      {options.map((o) => (
        <button
          key={o.v}
          className="swb"
          type="button"
          data-v={o.v}
          aria-pressed={o.v === value}
          onClick={() => onChange(o.v)}
        >
          {o.label}
        </button>
      ))}
    </div>
  )
}
