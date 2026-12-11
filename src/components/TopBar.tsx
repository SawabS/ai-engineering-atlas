import { useEffect, useLayoutEffect, useRef, type CSSProperties, type KeyboardEvent } from 'react'
import { useAtlas } from '../state/atlas'
import { go } from '../state/router'
import { openPalette, setIntroMin, setState, setTheme, useUI, type View } from '../state/store'
import { still } from '../motion/spring'
import { spreadTheme } from '../motion/theme'
import { Maker, Segmented, ThemeIcon } from './bits'
import { Icon } from './Icon'
import { LiquidFill } from './LiquidFill'
import s from './TopBar.module.css'

const cx = (...c: (string | false | undefined)[]) => c.filter(Boolean).join(' ')

export function TopBar() {
  const { data } = useAtlas()
  const view = useUI((st) => st.view)
  const chapter = useUI((st) => st.chapter)
  const active = useUI((st) => st.active)
  const theme = useUI((st) => st.theme)
  const moreOpen = useUI((st) => st.moreOpen)
  const capsule = useRef<HTMLDivElement>(null)
  const ctxS = useRef<HTMLElement>(null)
  const lastCtx = useRef({ label: '', j: -1 })
  const themeBtn = useRef<HTMLButtonElement>(null)

  const cat = chapter != null ? data.cats[chapter] : null
  const big = cat && active >= 0 && cat.items[active] ? cat.items[active].name : 'Chapter overview'

  // section label slides in from the reading direction
  useLayoutEffect(() => {
    const el = ctxS.current
    const prev = lastCtx.current
    if (!el || big === prev.label) return
    const dir = active >= prev.j ? 1 : -1
    lastCtx.current = { label: big, j: active }
    if (!still() && view === 'read')
      el.animate(
        [
          { transform: `translateY(${dir * 10}px)`, opacity: 0, filter: 'blur(3px)' },
          { transform: 'none', opacity: 1, filter: 'blur(0)' },
        ],
        { duration: 460, easing: 'cubic-bezier(.16,1,.3,1)' },
      )
  }, [big, active, view])

  const now = theme === 'light' ? 'light' : 'dark'
  const themeLabel = now === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'
  const flipTheme = (b: HTMLElement | null, after?: () => void) =>
    spreadTheme(b, () => {
      setTheme(now === 'dark' ? 'light' : 'dark')
      after?.()
    })

  return (
    <>
      <header className={s.topbar}>
        <a className={cx(s.isle, s.brand, 'glass thick')} href="#graph">
          <svg viewBox="0 0 26 26" aria-hidden="true">
            <circle cx="13" cy="13" r="5.2" fill="var(--k1)" />
            <circle cx="4.2" cy="6" r="2.6" fill="var(--k4)" />
            <circle cx="21.6" cy="5.4" r="2.6" fill="var(--k5)" />
            <circle cx="22" cy="20.6" r="2.6" fill="var(--k8)" />
            <circle cx="4.6" cy="20.4" r="2.6" fill="var(--k7)" />
            <path
              d="M6.4 7.4 9.2 10M19.6 6.9l-2.8 3M19.9 19 16.8 16M6.7 19l2.6-2.4"
              stroke="currentColor"
              strokeOpacity=".45"
              strokeWidth="1.3"
              strokeLinecap="round"
            />
          </svg>
          <span>
            AI Engineering Atlas
            <small>
              {data.concepts.length} concepts · {data.cats.length} communities
            </small>
          </span>
        </a>
        <div className={cx(s.isle, s.views, 'glass thick')}>
          <Segmented<View>
            label="View"
            value={view}
            onChange={go}
            options={[
              { v: 'graph', label: <><Icon name="graph" />Graph</> },
              { v: 'table', label: <><Icon name="table" />Table</> },
              { v: 'read', label: <><Icon name="book" />Read</> },
            ]}
          />
        </div>
        <div
          ref={capsule}
          className={cx(s.isle, s.grow, 'glass thick')}
          style={cat ? ({ '--fk': `var(--k${cat.i + 1})` } as CSSProperties) : undefined}
        >
          <button
            className={s.sbtn}
            type="button"
            id="openSearch"
            aria-haspopup="dialog"
            onClick={() => openPalette()}
          >
            <Icon name="search" />
            <span className={s.lbl}>
              <span className={s.lg}>Search concepts, chapters, sources</span>
              <span className={s.sm}>Search concepts</span>
              <span className={s.xs}>Search</span>
            </span>
            {/* the accessible name is the visible text, so speech users can say what they see */}
            {view === 'read' && cat && <span className="vh">Search and jump. Reading </span>}
            <span className={s.ctx}>
              <small id="ctxK">{cat ? `${cat.num} · ${cat.name}` : ''}</small>{' '}
              <b id="ctxS" ref={ctxS}>
                {cat ? big : ''}
              </b>
            </span>
            <span className={s.chev}>
              <Icon name="chev" />
            </span>
            <kbd>/</kbd>
          </button>
          <LiquidFill capsule={capsule} view={view} cat={cat} active={active} />
        </div>
        <div className={cx(s.isle, 'glass thick')}>
          <button
            className={cx('btn', s.infoBtn)}
            type="button"
            id="infoBtn"
            aria-label="About this atlas"
            onClick={() => setState({ aboutOpen: true })}
          >
            <Icon name="info" />
          </button>
          <button
            ref={themeBtn}
            className={cx('btn', s.themeBtn)}
            type="button"
            id="themeBtn"
            data-now={now}
            aria-label={themeLabel}
            onClick={() => flipTheme(themeBtn.current)}
          >
            <ThemeIcon />
          </button>
          <button
            className={cx('btn', s.morebtn)}
            type="button"
            id="moreBtn"
            aria-label="More"
            aria-haspopup="menu"
            aria-expanded={moreOpen}
            aria-controls="moreMenu"
            onClick={() => setState({ moreOpen: !moreOpen })}
          >
            <Icon name="more" />
          </button>
        </div>
      </header>
      <MoreMenu now={now} themeLabel={themeLabel} flipTheme={flipTheme} />
      <div className={cx(s.edgefx, s.top)} aria-hidden="true" />
      <div className={cx(s.edgefx, s.bot)} aria-hidden="true" />
    </>
  )
}

function MoreMenu({
  now,
  themeLabel,
  flipTheme,
}: {
  now: 'dark' | 'light'
  themeLabel: string
  flipTheme: (b: HTMLElement | null, after?: () => void) => void
}) {
  const open = useUI((st) => st.moreOpen)
  const m = useRef<HTMLDivElement>(null)
  const set = (v: boolean) => setState({ moreOpen: v })

  useEffect(() => {
    if (!open) return
    m.current?.querySelector<HTMLElement>('[role=menuitem]')?.focus({ preventScroll: true })
    const down = (e: PointerEvent) => {
      const b = document.getElementById('moreBtn')
      if (!m.current?.contains(e.target as Node) && !b?.contains(e.target as Node)) set(false)
    }
    const resize = () => innerWidth > 860 && set(false)
    addEventListener('pointerdown', down, true)
    addEventListener('resize', resize)
    return () => {
      removeEventListener('pointerdown', down, true)
      removeEventListener('resize', resize)
    }
  }, [open])

  const onKey = (e: KeyboardEvent) => {
    const its = [...(m.current?.querySelectorAll<HTMLElement>('[role=menuitem]') ?? [])].filter((x) => x.offsetParent)
    const i = its.indexOf(document.activeElement as HTMLElement)
    if (e.key === 'Escape') {
      set(false)
      document.getElementById('moreBtn')?.focus()
    } else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault()
      its[(i + (e.key === 'ArrowDown' ? 1 : -1) + its.length) % its.length]?.focus()
    } else if (e.key === 'Tab') set(false)
  }

  return (
    <div className={s.menu} id="moreMenu" role="menu" aria-label="More" hidden={!open} ref={m} onKeyDown={onKey}>
      <button
        className={s.mi}
        role="menuitem"
        type="button"
        id="themeMi"
        data-now={now}
        aria-label={themeLabel}
        onClick={(e) => {
          const b = e.currentTarget
          flipTheme(b, () => setTimeout(() => set(false), 420))
        }}
      >
        <ThemeIcon />
        <span className={s.mt}>Appearance</span>
        <span className={s.mv} id="themeVal">
          {now === 'dark' ? 'Dark' : 'Light'}
        </span>
      </button>
      <button
        className={cx(s.mi, s.introMi)}
        role="menuitem"
        type="button"
        id="introMi"
        onClick={() => {
          set(false)
          setIntroMin(false)
        }}
      >
        <Icon name="graph" />
        <span className={s.mt}>About this map</span>
      </button>
      <button
        className={s.mi}
        role="menuitem"
        type="button"
        id="aboutMi"
        onClick={() => {
          set(false)
          setState({ aboutOpen: true })
        }}
      >
        <Icon name="info" />
        <span className={s.mt}>About this atlas</span>
      </button>
      <div className={s.msep} role="separator" />
      <Maker />
    </div>
  )
}
