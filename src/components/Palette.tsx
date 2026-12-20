import { useEffect, useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent } from 'react'
import { kvars } from '../data/model'
import type { Category, Concept } from '../data/types'
import { graphRef } from '../graph/types'
import { project, rubber, still } from '../motion/spring'
import { useAtlas } from '../state/atlas'
import { useReadProgress } from '../state/progress'
import { scrollToConcept } from '../state/router'
import { closePalette, getState, openConcept, pickPathEnd, setState, useUI, type NavTab } from '../state/store'
import { Maker, Segmented } from './bits'
import { Icon } from './Icon'
import s from './Palette.module.css'

interface Item {
  k?: Category
  c?: Concept
  label: string
  sub: string
  ci: number
  tag?: string
  /** furthest reading progress of a chapter, 0..1 */
  read?: number
}

const phone = () => innerWidth <= 680
const coarse = () => matchMedia('(pointer:coarse)').matches

/** What a pick does depends on the current view, as in v1. */
function pick(it: Item) {
  const { view, chapter } = getState()
  if (it.k) {
    if (view === 'read' && chapter === it.k.i) scrollTo({ top: 0, behavior: still() ? 'auto' : 'smooth' })
    else location.hash = 'read-' + it.k.slug
    return
  }
  const c = it.c!
  if (view === 'graph' && getState().path?.status === 'pick' && graphRef.current) {
    // picking a shortest path's destination: the search result is the destination
    pickPathEnd(c.slug)
    return
  }
  if (view === 'graph') {
    // as in Neo4j Browser: the node joins the scene next to a neighbour, selected, with its properties
    graphRef.current?.show(c)
  } else if (view === 'table') openConcept(c, 'table')
  else if (location.hash === '#' + c.slug) scrollToConcept(c)
  else location.hash = c.slug
}

export function Palette() {
  const svc = useAtlas()
  const { cats } = svc.data
  const pal = useUI((st) => st.palette)
  const view = useUI((st) => st.view)
  const chapter = useUI((st) => st.chapter)
  const active = useUI((st) => st.active)
  const dlg = useRef<HTMLDialogElement>(null)
  const inp = useRef<HTMLInputElement>(null)
  const res = useRef<HTMLDivElement>(null)
  const grab = useRef<HTMLDivElement>(null)
  const progress = useReadProgress()
  const [q, setQ] = useState('')
  const [at, setAt] = useState(0)
  const closing = useRef(false)
  // the store nonce the dialog was last shown for; a close event never cancels a newer open
  const shown = useRef(-1)
  const after = useRef<(() => void) | null>(null)

  const navMode = !q.trim() && view === 'read' && chapter != null
  const tab = pal.tab
  const { items, curI } = useMemo<{ items: Item[]; curI: number }>(() => {
    if (navMode) {
      const k = cats[chapter!]
      if (tab === 'page')
        return {
          items: k.items.map((c) => ({ c, label: c.name, sub: c.summary, ci: c.ci, tag: c.code })),
          curI: active,
        }
      return {
        items: cats.map((x) => {
          const read = progress[x.slug]?.p ?? 0
          const pct = Math.round(read * 100)
          return {
            k: x,
            label: x.name,
            sub: `${x.items.length} concepts · ${x.nsrc} sources` + (pct > 0 ? ` · ${pct}% read` : ''),
            ci: x.i,
            tag: x.num,
            read,
          }
        }),
        curI: chapter!,
      }
    }
    return { items: svc.search(q), curI: -1 }
  }, [navMode, tab, q, chapter, active, cats, svc, progress])

  // reset the highlight whenever the list changes
  useLayoutEffect(() => setAt(curI >= 0 ? curI : 0), [items, curI])

  const scrollCur = () => res.current?.querySelector(`.${s.cur}`)?.scrollIntoView({ block: 'center' })

  // open
  useEffect(() => {
    const d = dlg.current
    if (!d || !pal.open || d.open) return
    setQ('')
    const nav = getState().view === 'read' && getState().chapter != null
    const typing = pal.focus ?? !(coarse() && nav)
    shown.current = pal.nonce
    d.showModal()
    if (typing) inp.current?.focus()
    else d.querySelector<HTMLElement>('.swb[aria-pressed=true]')?.focus()
    requestAnimationFrame(scrollCur)
  }, [pal.open, pal.nonce, pal.focus])

  // close (store-driven, for Done and picks)
  useEffect(() => {
    if (!pal.open) close()
  }, [pal.open])

  function close(then?: () => void) {
    const d = dlg.current
    if (!d || !d.open || closing.current) return
    after.current = then ?? null
    if (phone() && !still()) {
      closing.current = true
      d.classList.add(s.closing)
      setTimeout(() => {
        closing.current = false
        d.classList.remove(s.closing)
        d.close()
      }, 250)
    } else d.close()
  }

  useEffect(() => {
    const d = dlg.current
    if (!d) return
    const onClose = () => {
      // the close event is queued: by now "/" or Ctrl+K may have asked for it again
      if (d.open) return
      d.style.transform = ''
      d.style.transition = ''
      const p = getState().palette
      if (p.open && p.nonce !== shown.current) return
      if (p.open) closePalette()
      document.getElementById('openSearch')?.focus({ preventScroll: true })
      const f = after.current
      after.current = null
      f?.()
    }
    const onCancel = (e: Event) => {
      if (phone() && !still()) {
        e.preventDefault()
        close()
      }
    }
    const onClick = (e: MouseEvent) => {
      if (e.target === d) close()
    }
    d.addEventListener('close', onClose)
    d.addEventListener('cancel', onCancel)
    d.addEventListener('click', onClick)
    return () => {
      d.removeEventListener('close', onClose)
      d.removeEventListener('cancel', onCancel)
      d.removeEventListener('click', onClick)
    }
  }, [])

  // drag the handle down to dismiss, with velocity projection like the details sheet
  useEffect(() => {
    const g = grab.current
    const d = dlg.current
    if (!g || !d) return
    let drag: { y: number; dy: number; v: number; t: number } | null = null
    const down = (e: PointerEvent) => {
      drag = { y: e.clientY, dy: 0, v: 0, t: performance.now() }
      d.style.transition = 'none'
      try {
        g.setPointerCapture(e.pointerId)
      } catch {
        /* best effort */
      }
    }
    const move = (e: PointerEvent) => {
      if (!drag) return
      const now = performance.now()
      const dy = Math.max(0, e.clientY - drag.y)
      drag.v = 0.6 * drag.v + 0.4 * ((dy - drag.dy) / Math.max(1, now - drag.t)) * 1000
      drag.t = now
      drag.dy = dy
      d.style.transform = `translateY(${rubber(dy, 0, 1e4)}px)`
    }
    const end = () => {
      if (!drag) return
      const { dy, v } = drag
      drag = null
      d.style.transition = 'transform .42s var(--ease)'
      if (project(dy, v) > d.offsetHeight * 0.28) close()
      else d.style.transform = ''
    }
    g.addEventListener('pointerdown', down)
    g.addEventListener('pointermove', move)
    g.addEventListener('pointerup', end)
    g.addEventListener('pointercancel', end)
    return () => {
      g.removeEventListener('pointerdown', down)
      g.removeEventListener('pointermove', move)
      g.removeEventListener('pointerup', end)
      g.removeEventListener('pointercancel', end)
    }
  }, [])

  const choose = (it: Item) => close(() => pick(it))
  const mark = (i: number, quiet = false) => {
    setAt(i)
    if (!quiet) requestAnimationFrame(() => document.getElementById('pr' + i)?.scrollIntoView({ block: 'nearest' }))
  }
  const onKey = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      mark(Math.min(items.length - 1, at + 1))
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      mark(Math.max(0, at - 1))
    } else if (e.key === 'Enter') {
      e.preventDefault()
      if (items[at]) choose(items[at])
    }
  }

  return (
    <dialog ref={dlg} className={s.pal} id="pal" aria-label="Search and navigate">
      <div className={s.palgrab} id="palgrab" ref={grab} aria-hidden="true">
        <i />
      </div>
      <div className={s.palin}>
        <Icon name="search" />
        <label className="vh" htmlFor="palq">
          Search
        </label>
        <input
          ref={inp}
          id="palq"
          type="text"
          placeholder="Search the atlas"
          autoComplete="off"
          enterKeyHint="go"
          role="combobox"
          aria-expanded="true"
          aria-controls="palres"
          aria-activedescendant={items.length ? 'pr' + at : undefined}
          value={q}
          onChange={(e) => setQ(e.target.value)}
          onKeyDown={onKey}
        />
        <kbd>esc</kbd>
        <button className={`btn ${s.done}`} type="button" id="palDone" onClick={() => close()}>
          Done
        </button>
      </div>
      <div className={s.paltabs} id="paltabs" hidden={!navMode}>
        <Segmented<NavTab>
          label="Browse"
          value={tab}
          onChange={(v) => {
            setState((st) => ({ palette: { ...st.palette, tab: v } }))
            requestAnimationFrame(() => {
              if (res.current) res.current.scrollTop = 0
              scrollCur()
            })
          }}
          options={[
            { v: 'page', label: 'On this page' },
            { v: 'chap', label: 'Chapters' },
          ]}
        />
      </div>
      <div className={s.palres} id="palres" role="listbox" ref={res} aria-label="Results">
        {items.length ? (
          items.map((it, i) => {
            const isCur = i === curI
            return (
              <button
                key={(it.k ? 'k' : 'c') + it.label}
                className={`${s.pr} ${isCur ? s.cur : ''}`}
                type="button"
                role="option"
                id={'pr' + i}
                aria-selected={i === at}
                aria-current={isCur || undefined}
                style={kvars(it.ci)}
                onClick={() => choose(it)}
                onMouseMove={() => i !== at && mark(i, true)}
              >
                {it.read != null ? <Ring p={it.read} /> : <span className={s.d} />}
                <span>
                  <b>{it.label}</b>
                  <small>{it.sub}</small>
                </span>
                <span className={s.tg}>{isCur ? 'Reading' : it.tag || (it.k ? 'Chapter' : cats[it.ci].name)}</span>
              </button>
            )
          })
        ) : (
          <p className={`note ${s.empty}`}>Nothing matches. Try a shorter word such as cache, memory or eval.</p>
        )}
      </div>
      <div className={s.palfoot}>
        <span>
          <kbd>↑</kbd> <kbd>↓</kbd> move
        </span>
        <span>
          <kbd>enter</kbd> open
        </span>
        <span>Opens in the current view</span>
      </div>
    </dialog>
  )
}

/** How far a chapter has been read: an arc in the chapter colour around its dot. */
function Ring({ p }: { p: number }) {
  const r = 8
  const len = 2 * Math.PI * r
  return (
    <svg className={s.ring} viewBox="0 0 20 20" aria-hidden="true">
      <circle cx="10" cy="10" r={r} className={s.ringBg} />
      {p > 0 && <circle cx="10" cy="10" r={r} className={s.ringFg} strokeDasharray={`${(len * p).toFixed(2)} ${len.toFixed(2)}`} />}
      <circle cx="10" cy="10" r="3.2" className={s.ringDot} />
    </svg>
  )
}

export function About() {
  const open = useUI((st) => st.aboutOpen)
  const { data } = useAtlas()
  const dlg = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const d = dlg.current
    if (!d) return
    if (open && !d.open) d.showModal()
    if (!open && d.open) d.close()
  }, [open])
  useEffect(() => {
    const d = dlg.current
    if (!d) return
    const onClose = () => setState({ aboutOpen: false })
    const onClick = (e: MouseEvent) => e.target === d && d.close()
    d.addEventListener('close', onClose)
    d.addEventListener('click', onClick)
    return () => {
      d.removeEventListener('close', onClose)
      d.removeEventListener('click', onClick)
    }
  }, [])
  return (
    <dialog ref={dlg} className={s.about} id="about" aria-labelledby="abT">
      <div className={s.g}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
          <p className="eyebrow">About</p>
          <button className="btn" type="button" id="aboutClose" aria-label="Close" onClick={() => dlg.current?.close()}>
            <Icon name="close" />
          </button>
        </div>
        <h2 className="h1" id="abT" style={{ fontSize: '1.9rem' }}>
          A map of AI engineering. <span className="dim">With the receipts.</span>
        </h2>
        <p className="lead" style={{ fontSize: 15 }}>
          Each of the {data.concepts.length} concepts has a short summary, a deeper explanation, links to related concepts in
          other categories, and three to four official sources: documentation, specifications, papers and engineering
          write-ups.
        </p>
        <ul>
          <li>
            Sources were found with a dedicated Firecrawl web search for every concept, then every link was fetched to
            confirm it resolves. Links tagged <b>web</b> were surfaced by that search.
          </li>
          <li>Levels: Foundation (learn first), Core (needed to ship), Advanced (needed to scale or specialise).</li>
          <li>
            Graph controls: drag a node to pin it, double-click to focus, scroll or pinch to zoom, drag the background to
            pan. Keys <kbd>+</kbd> <kbd>-</kbd> <kbd>0</kbd> zoom and fit.
          </li>
          <li>
            Shortcuts: <kbd>/</kbd> or <kbd>Ctrl K</kbd> search, <kbd>1</kbd> <kbd>2</kbd> <kbd>3</kbd> switch views,{' '}
            <kbd>esc</kbd> close. In the reader, <kbd>F</kbd> turns focus reading on and off.
          </li>
        </ul>
        <Maker style={{ marginBottom: 8 }} />
        <p className="note">Concept list from the "Learn the topics which get used across AI Engineering" collection.</p>
      </div>
    </dialog>
  )
}
