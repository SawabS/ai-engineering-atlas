import { useEffect, useLayoutEffect, useRef, type CSSProperties, type KeyboardEvent, type RefObject } from 'react'
import { useAtlas } from '../state/atlas'
import { go } from '../state/router'
import { getState, openPalette, setIntroMin, setReading, setState, setTheme, useUI, type Mode, type ThemeId, type View } from '../state/store'
import { THEMES, themeInfo } from '../state/theme'
import { spreadTheme } from '../motion/theme'
import { still } from '../motion/spring'
import { Maker, Segmented, ThemeIcon } from './bits'
import { BrandMark } from './BrandMark'
import { Icon } from './Icon'
import { ScrollTrace } from './ScrollTrace'
import s from './TopBar.module.css'

const cx = (...c: (string | false | undefined)[]) => c.filter(Boolean).join(' ')

export function TopBar() {
  const { data } = useAtlas()
  const view = useUI((st) => st.view)
  const chapter = useUI((st) => st.chapter)
  const active = useUI((st) => st.active)
  const theme = useUI((st) => st.theme)
  const mode = useUI((st) => st.mode)
  const moreOpen = useUI((st) => st.moreOpen)
  const themeOpen = useUI((st) => st.themeOpen)
  const readOpen = useUI((st) => st.readOpen)
  const focus = useUI((st) => st.reading.focus)
  const bar = useRef<HTMLElement>(null)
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

  // focus reading: the bar steps aside while you read down and comes back when you scroll up, point at
  // the top edge, or move keyboard focus into it (a partially persistent header, 300-400 ms slide)
  useEffect(() => {
    const el = bar.current
    if (!el) return
    if (!focus || view !== 'read') return void delete el.dataset.hide
    let last = scrollY
    let acc = 0
    const set = (hide: boolean) => {
      // only keyboard focus keeps the bar out: a mouse click leaves focus on a button without meaning to
      if (hide && (el.querySelector(':focus-visible') || getState().readOpen || getState().themeOpen || getState().moreOpen)) return
      if (hide) el.dataset.hide = ''
      else delete el.dataset.hide
    }
    const onScroll = () => {
      const y = scrollY
      const dy = y - last
      last = y
      if (y < 80) return set(false)
      if (dy && Math.sign(dy) !== Math.sign(acc)) acc = 0
      acc += dy
      if (acc > 48) set(true)
      else if (acc < -36) set(false)
    }
    const onMove = (e: MouseEvent) => {
      if (e.clientY < 28) set(false)
    }
    const onFocus = () => set(false)
    set(scrollY > 80)
    addEventListener('scroll', onScroll, { passive: true })
    addEventListener('mousemove', onMove, { passive: true })
    el.addEventListener('focusin', onFocus)
    return () => {
      removeEventListener('scroll', onScroll)
      removeEventListener('mousemove', onMove)
      el.removeEventListener('focusin', onFocus)
      delete el.dataset.hide
    }
  }, [focus, view])

  const now = mode
  const modeLabel = now === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'
  const info = themeInfo(theme)

  return (
    <>
      <header className={cx(s.topbar, 'glass thick')} ref={bar}>
        <a className={cx(s.isle, s.brand)} href="#graph">
          <BrandMark />
          <span>
            AI Engineering Atlas
            <small>
              {data.concepts.length} concepts · {data.cats.length} communities
            </small>
          </span>
        </a>
        <div className={cx(s.isle, s.views)}>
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
          className={cx(s.isle, s.grow)}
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
          <ScrollTrace capsule={capsule} view={view} cat={cat} active={active} />
        </div>
        <div className={cx(s.isle, s.acts)}>
          {view === 'read' && (
            <button
              className={cx('btn', s.readBtn)}
              type="button"
              id="readBtn"
              aria-label="Reading settings"
              aria-haspopup="menu"
              aria-expanded={readOpen}
              aria-controls="readMenu"
              data-on={focus || undefined}
              onClick={() => setState({ readOpen: !readOpen, themeOpen: false, moreOpen: false })}
            >
              <Icon name="reader" />
            </button>
          )}
          <button
            className={cx('btn', s.pickBtn)}
            type="button"
            id="themePick"
            aria-label={`Theme: ${info.label}`}
            aria-haspopup="menu"
            aria-expanded={themeOpen}
            aria-controls="themeMenu"
            onClick={() => setState({ themeOpen: !themeOpen, moreOpen: false, readOpen: false })}
          >
            <img className={s.ticon} src={info.icon[mode]} alt="" width={20} height={20} />
            <span className={s.pickLbl} aria-hidden="true">
              {info.label}
            </span>
            <Icon name="chev" />
          </button>
          <button
            ref={themeBtn}
            className={cx('btn', s.themeBtn)}
            type="button"
            id="themeBtn"
            data-now={now}
            aria-label={modeLabel}
            onClick={() => spreadTheme(themeBtn.current, () => setTheme({ mode: now === 'dark' ? 'light' : 'dark' }))}
          >
            <ThemeIcon />
          </button>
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
            className={cx('btn', s.morebtn)}
            type="button"
            id="moreBtn"
            aria-label="More"
            aria-haspopup="menu"
            aria-expanded={moreOpen}
            aria-controls="moreMenu"
            onClick={() => setState({ moreOpen: !moreOpen, themeOpen: false, readOpen: false })}
          >
            <Icon name="more" />
          </button>
        </div>
      </header>
      <ThemeMenu theme={theme} mode={mode} />
      <ReadMenu />
      <MoreMenu />
      <div className={cx(s.edgefx, s.top)} aria-hidden="true" />
      <div className={cx(s.edgefx, s.bot)} aria-hidden="true" />
    </>
  )
}

/** Arrow keys, Escape and Tab for a menu that hangs from a top-bar button. */
function useMenu(open: boolean, close: () => void, btnId: string, ref: RefObject<HTMLDivElement | null>) {
  useEffect(() => {
    if (!open) return
    const items = ref.current?.querySelectorAll<HTMLElement>('[role^=menuitem]')
    const on = ref.current?.querySelector<HTMLElement>('[aria-checked=true]')
    ;(on ?? items?.[0])?.focus({ preventScroll: true })
    const down = (e: PointerEvent) => {
      const b = document.getElementById(btnId)
      if (!ref.current?.contains(e.target as Node) && !b?.contains(e.target as Node)) close()
    }
    addEventListener('pointerdown', down, true)
    return () => removeEventListener('pointerdown', down, true)
  }, [open])
  return (e: KeyboardEvent) => {
    const its = [...(ref.current?.querySelectorAll<HTMLElement>('[role^=menuitem]') ?? [])].filter((x) => x.offsetParent)
    const i = its.indexOf(document.activeElement as HTMLElement)
    if (e.key === 'Escape') {
      e.stopPropagation()
      close()
      document.getElementById(btnId)?.focus()
    } else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault()
      its[(i + (e.key === 'ArrowDown' ? 1 : -1) + its.length) % its.length]?.focus()
    } else if (e.key === 'Home' || e.key === 'End') {
      e.preventDefault()
      its[e.key === 'Home' ? 0 : its.length - 1]?.focus()
    } else if (e.key === 'Tab') close()
  }
}

/** The theme picker: the three official themes with their icons. Light or dark stays on the sun/moon
 *  button (which spreads the new mode from its icon); a theme keeps whichever mode is on. A pick applies
 *  at once and closes the menu. */
function ThemeMenu({ theme, mode }: { theme: ThemeId; mode: Mode }) {
  const open = useUI((st) => st.themeOpen)
  const m = useRef<HTMLDivElement>(null)
  const close = () => setState({ themeOpen: false })
  const onKey = useMenu(open, close, 'themePick', m)
  const pick = (id: ThemeId) => {
    setTheme({ theme: id })
    close()
    // keyboard users land back on the button they opened the menu from
    if (m.current?.contains(document.activeElement)) document.getElementById('themePick')?.focus({ preventScroll: true })
  }
  return (
    <div className={cx(s.menu, s.tmenu)} id="themeMenu" role="menu" aria-label="Theme" hidden={!open} ref={m} onKeyDown={onKey}>
      {THEMES.map((t) => (
        <button
          key={t.id}
          className={s.mi}
          role="menuitemradio"
          aria-checked={t.id === theme}
          type="button"
          data-theme-id={t.id}
          onClick={() => pick(t.id)}
        >
          <img className={s.ticon} src={t.icon[mode]} alt="" width={20} height={20} />
          <span className={s.mt}>{t.label}</span>
          <span className={s.check} aria-hidden="true" />
        </button>
      ))}
    </div>
  )
}

/** Reading settings: focus reading, the chapter sidebar, and the text width. Changes apply at once;
 *  the menu stays open so the effect can be seen and undone. */
function ReadMenu() {
  const open = useUI((st) => st.readOpen)
  const r = useUI((st) => st.reading)
  const m = useRef<HTMLDivElement>(null)
  const close = () => setState({ readOpen: false })
  const onKey = useMenu(open, close, 'readBtn', m)
  return (
    <div className={cx(s.menu, s.rmenu)} id="readMenu" role="menu" aria-label="Reading settings" hidden={!open} ref={m} onKeyDown={onKey}>
      <button className={s.mi} role="menuitemcheckbox" aria-checked={r.focus} type="button" id="focusMi" onClick={() => {
          // turning focus on means reading now: the menu gets out of the way
          if (!r.focus) close()
          setReading({ focus: !r.focus })
        }}>
        <Icon name="reader" />
        <span className={s.mt}>
          Focus reading
          <small>Only the text; the bar returns when you scroll up</small>
        </span>
        <kbd aria-hidden="true">F</kbd>
      </button>
      <button className={cx(s.mi, s.wideOnly)} role="menuitemcheckbox" aria-checked={r.side} type="button" id="sideMi" onClick={() => setReading({ side: !r.side })}>
        <Icon name="side" />
        <span className={s.mt}>Chapters sidebar</span>
        <span className={s.tog} aria-hidden="true" />
      </button>
      <div className={cx(s.msep, s.wideOnly)} role="separator" />
      <p className={cx(s.mh, s.wideOnly)} id="widthH" aria-hidden="true">
        Text width
      </p>
      {(
        [
          ['centre', 'wcentre', 'Centred', 'About 68 characters a line'],
          ['full', 'wfull', 'Full width', 'Fills the space beside the sidebar'],
        ] as const
      ).map(([v, icon, label, note]) => (
        <button
          key={v}
          className={cx(s.mi, s.wideOnly)}
          role="menuitemradio"
          aria-checked={r.width === v}
          type="button"
          data-width={v}
          onClick={() => setReading({ width: v })}
        >
          <Icon name={icon} />
          <span className={s.mt}>
            {label}
            <small>{note}</small>
          </span>
          <span className={s.check} aria-hidden="true" />
        </button>
      ))}
    </div>
  )
}

function MoreMenu() {
  const open = useUI((st) => st.moreOpen)
  const view = useUI((st) => st.view)
  const focus = useUI((st) => st.reading.focus)
  const m = useRef<HTMLDivElement>(null)
  const set = (v: boolean) => setState({ moreOpen: v })
  const onKey = useMenu(open, () => set(false), 'moreBtn', m)

  useEffect(() => {
    if (!open) return
    const resize = () => innerWidth > 860 && set(false)
    addEventListener('resize', resize)
    return () => removeEventListener('resize', resize)
  }, [open])

  return (
    <div className={s.menu} id="moreMenu" role="menu" aria-label="More" hidden={!open} ref={m} onKeyDown={onKey}>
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
      {view === 'read' && (
        <button
          className={cx(s.mi, s.phoneOnly)}
          role="menuitemcheckbox"
          aria-checked={focus}
          type="button"
          id="focusMi2"
          onClick={() => {
            set(false)
            setReading({ focus: !focus })
          }}
        >
          <Icon name="reader" />
          <span className={s.mt}>
            Focus reading
            <small>Only the text; the bar returns when you scroll up</small>
          </span>
        </button>
      )}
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
