import { useEffect, useRef, useState } from 'react'
import { go } from '../state/router'
import { useUI, type View } from '../state/store'
import { Icon, type IconName } from './Icon'
import s from './Dock.module.css'

const TABS: [View, IconName, string][] = [
  ['graph', 'graph', 'Graph'],
  ['table', 'table', 'Table'],
  ['read', 'book', 'Read'],
]

/**
 * Tab bar on phones. It minimises to the leading corner while scrolling down and returns on
 * scroll up, near the top, at the end, on tap, or when it receives focus.
 */
export function Dock() {
  const view = useUI((st) => st.view)
  const [min, setMin] = useState(false)
  const minRef = useRef(false)
  minRef.current = min

  useEffect(() => setMin(false), [view])

  useEffect(() => {
    const root = document.documentElement
    let last = scrollY
    let acc = 0
    const onScroll = () => {
      const y = scrollY
      const dy = y - last
      last = y
      root.toggleAttribute('data-scrolled', y > 6)
      if (view === 'graph' || y < 90 || y + innerHeight >= root.scrollHeight - 120) {
        acc = 0
        return setMin(false)
      }
      if (dy && Math.sign(dy) !== Math.sign(acc)) acc = 0
      acc += dy
      if (acc > 40) setMin(true)
      else if (acc < -24) setMin(false)
    }
    addEventListener('scroll', onScroll, { passive: true })
    return () => removeEventListener('scroll', onScroll)
  }, [view])

  return (
    <nav
      className={`${s.dock} ${min ? s.min : ''} glass thick`}
      aria-label="Views"
      data-min={min || undefined}
      onClickCapture={(e) => {
        if (minRef.current) {
          e.preventDefault()
          e.stopPropagation()
          setMin(false)
        }
      }}
      onFocus={() => setMin(false)}
    >
      {TABS.map(([v, icon, label]) => (
        <button key={v} className="btn" type="button" data-go={v} aria-pressed={view === v} onClick={() => go(v)}>
          <Icon name={icon} />
          <span className={s.t}>{label}</span>
        </button>
      ))}
    </nav>
  )
}
