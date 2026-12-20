import { useEffect, useLayoutEffect } from 'react'
import { Dock } from './components/Dock'
import { Inspector } from './components/Inspector'
import { About, Palette } from './components/Palette'
import { TopBar } from './components/TopBar'
import { startLight } from './motion/light'
import { still } from './motion/spring'
import { useAtlas } from './state/atlas'
import { readPos } from './state/progress'
import { applyTheme } from './state/theme'
import { applyRoute, go } from './state/router'
import { closePane, getState, openPalette, setReading, setState, toast, useUI } from './state/store'
import { GraphView } from './views/GraphView'
import { ReaderView } from './views/ReaderView'
import { TableView } from './views/TableView'

export function App() {
  const { data } = useAtlas()
  const view = useUI((s) => s.view)
  const scroll = useUI((s) => s.scroll)
  const toasts = useUI((s) => s.toasts)

  // the head script already set the theme; this stores it in the current format and sets the browser's theme colour
  useLayoutEffect(() => {
    const { theme, mode } = getState()
    applyTheme(theme, mode)
  }, [])

  // routing: hash routes from v1
  useEffect(() => {
    applyRoute()
    addEventListener('hashchange', applyRoute)
    return () => removeEventListener('hashchange', applyRoute)
  }, [])

  // document state the CSS keys off
  useLayoutEffect(() => {
    document.documentElement.dataset.view = view
    document.body.style.overflow = view === 'graph' ? 'hidden' : ''
    // focus reading belongs to the reader
    if (view !== 'read' && getState().reading.focus) setReading({ focus: false })
  }, [view])

  // scroll after the route has rendered
  useLayoutEffect(() => {
    if (!scroll) return
    if (scroll.to === 'top') {
      scrollTo(0, 0)
      return
    }
    if (scroll.to === 'resume') {
      // read the saved position before any scroll event of the new chapter can overwrite it
      const pos = readPos(scroll.chapter)
      const el = pos?.s ? document.getElementById(pos.s) : null
      if (el && pos) {
        scrollTo(0, Math.max(0, el.getBoundingClientRect().top + scrollY + pos.o))
        const c = data.bySlug.get(pos.s!)
        if (c) toast(`Resumed at ${c.name}`)
      } else scrollTo(0, pos && !pos.s ? pos.o : 0)
      return
    }
    const id = scroll.slug
    const raf = requestAnimationFrame(() => {
      const el = document.getElementById(id)
      if (!el) return
      el.scrollIntoView({ block: 'start' })
      const c = data.bySlug.get(id)
      if (c && !still())
        el.animate(
          [{ background: `color-mix(in srgb,var(--k${c.ci + 1}) 12%,transparent)` }, { background: 'transparent' }],
          { duration: 1400, easing: 'cubic-bezier(.16,1,.3,1)' },
        )
    })
    return () => cancelAnimationFrame(raf)
  }, [scroll, data])

  // keys: "/" or Ctrl/Cmd+K search, 1/2/3 views, Esc closes. A layout effect: passive effects
  // can run a few hundred ms after the first paint, and a shortcut pressed then was lost.
  useLayoutEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as Element | null
      const typing = t?.closest?.('input,textarea,select,[contenteditable]')
      const dialogOpen = !!document.querySelector('dialog[open]')
      if ((e.key === 'k' && (e.metaKey || e.ctrlKey)) || (e.key === '/' && !typing)) {
        e.preventDefault()
        openPalette()
        return
      }
      if (e.key === 'Escape' && !dialogOpen) {
        const st = getState()
        // Escape closes the innermost thing first: a menu, the inspector, then focus reading
        if (st.moreOpen || st.themeOpen || st.readOpen || st.pane) {
          setState({ moreOpen: false, themeOpen: false, readOpen: false })
          closePane()
        } else if (st.reading.focus) setReading({ focus: false })
        return
      }
      if (typing || e.metaKey || e.ctrlKey || e.altKey || dialogOpen) return
      if (e.key === '1') go('graph')
      else if (e.key === '2') go('table')
      else if (e.key === '3') go('read')
      else if ((e.key === 'f' || e.key === 'F') && getState().view === 'read') setReading({ focus: !getState().reading.focus })
    }
    addEventListener('keydown', onKey)
    return () => removeEventListener('keydown', onKey)
  }, [])

  useEffect(() => startLight({ cards: '.card,[data-card]', glass: '.glass' }), [])

  // test and console hooks, same names as v1
  useEffect(() => {
    const w = window as unknown as { __atlas?: Record<string, unknown> }
    w.__atlas = { ...w.__atlas, Pane: { isOpen: () => !!getState().pane }, store: { getState } }
  }, [])

  return (
    <>
      <a className="skip" href="#main" onClick={(e) => { e.preventDefault(); document.getElementById('main')?.focus() }}>
        Skip to content
      </a>
      <TopBar />
      <main id="main" tabIndex={-1}>
        <GraphView />
        <TableView />
        <ReaderView />
      </main>
      <Inspector />
      <Dock />
      <Palette />
      <About />
      <div className="toasts" role="status" aria-live="polite">
        {toasts.map((t) => (
          <div key={t.id} className="toast">
            {t.text}
          </div>
        ))}
      </div>
    </>
  )
}
