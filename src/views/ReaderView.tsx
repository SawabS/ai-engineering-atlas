import { useEffect, useLayoutEffect, useRef, type CSSProperties, type PointerEvent } from 'react'
import { CatPill, LevelBadge, Maker, Rich, SourceList } from '../components/bits'
import { Icon } from '../components/Icon'
import { kvars } from '../data/model'
import type { Category, Concept } from '../data/types'
import { buzz } from '../motion/haptics'
import { tick } from '../motion/tick'
import { useAtlas } from '../state/atlas'
import { writePos, type ReadPos } from '../state/progress'
import { showInGraph } from '../state/router'
import { getState, openPalette, setReading, setState, toast, useUI } from '../state/store'
import s from './ReaderView.module.css'

function copyLink(c: Concept) {
  const u = location.href.split('#')[0] + '#' + c.slug
  ;(navigator.clipboard?.writeText(u) ?? Promise.reject()).then(
    () => toast('Link copied'),
    () => toast('Copy is blocked here; the address bar has the link'),
  )
  history.replaceState(null, '', '#' + c.slug)
}

export function ReaderView() {
  const { data } = useAtlas()
  const view = useUI((st) => st.view)
  const chapter = useUI((st) => st.chapter)
  const active = useUI((st) => st.active)
  const side = useUI((st) => st.reading.side)
  const focus = useUI((st) => st.reading.focus)
  const art = useRef<HTMLElement>(null)
  const k = chapter != null ? data.cats[chapter] : null

  // the section being read: the last one whose top has passed 32% of the viewport (or the last, at the end).
  // While reading, the position is saved per chapter (debounced; flushed when the chapter or view changes).
  useEffect(() => {
    if (view !== 'read' || chapter == null) return
    const slug = data.cats[chapter].slug
    let pending: ReadPos | null = null
    let timer = 0
    const flush = () => {
      clearTimeout(timer)
      timer = 0
      if (pending) writePos(slug, pending)
      pending = null
    }
    const measure = (save: boolean) => {
      const secs = art.current?.querySelectorAll<HTMLElement>('section[data-concept]') ?? []
      let best = -1
      let bestTop = 0
      secs.forEach((el, n) => {
        const top = el.getBoundingClientRect().top
        if (top < innerHeight * 0.32) {
          best = n
          bestTop = top
        }
      })
      // at the very end the last section is the one being read, even if its top cannot reach the line
      const end = document.documentElement.scrollHeight - innerHeight
      if (secs.length && end > 0 && scrollY >= end - 2) {
        best = secs.length - 1
        bestTop = secs[best].getBoundingClientRect().top
      }
      if (best !== getState().active) setState({ active: best })
      if (!save) return
      pending = best >= 0 ? { s: secs[best].id, o: Math.round(-bestTop), p: end > 0 ? scrollY / end : 0 } : { o: Math.round(scrollY), p: end > 0 ? scrollY / end : 0 }
      if (!timer) timer = window.setTimeout(flush, 300)
    }
    const onScroll = () => measure(true)
    addEventListener('scroll', onScroll, { passive: true })
    addEventListener('pagehide', flush)
    measure(false)
    return () => {
      removeEventListener('scroll', onScroll)
      removeEventListener('pagehide', flush)
      flush()
    }
  }, [view, chapter, data])

  return (
    <section id="v-read" className={s.view} aria-label="Reader" hidden={view !== 'read'}>
      <aside className={s.side} id="side" aria-label="Chapters" hidden={!side || focus}>
        <div className={s.sideHead}>
          <p className="sh">Chapters</p>
          <button
            className={`btn ${s.sideBtn}`}
            type="button"
            id="sideBtn"
            aria-label="Hide chapters"
            aria-expanded="true"
            aria-controls="side"
            title="Hide chapters"
            onClick={() => {
              setReading({ side: false })
              requestAnimationFrame(() => document.getElementById('sideOpen')?.focus({ preventScroll: true }))
            }}
          >
            <Icon name="side" />
          </button>
        </div>
        <nav id="chapnav" aria-label="Chapters">
          {data.cats.map((c) => (
            <a
              key={c.slug}
              className={s.chap}
              href={'#read-' + c.slug}
              style={kvars(c.i)}
              aria-current={c.i === chapter ? 'page' : undefined}
            >
              <span className={s.d} />
              <span>{c.name}</span>
              <span className={s.c}>{c.items.length}</span>
            </a>
          ))}
        </nav>
        <div className={s.sideFoot}>
          <div className={s.legend2} aria-label="Levels" role="group">
            <LevelBadge level="F" />
            <LevelBadge level="C" />
            <LevelBadge level="A" />
          </div>
          <Maker />
        </div>
      </aside>
      {!side && !focus && (
        <button
          className={`btn ${s.sideOpen}`}
          type="button"
          id="sideOpen"
          aria-label="Show chapters"
          aria-expanded="false"
          aria-controls="side"
          title="Show chapters"
          onClick={() => {
            setReading({ side: true })
            requestAnimationFrame(() => document.getElementById('sideBtn')?.focus({ preventScroll: true }))
          }}
        >
          <Icon name="side" />
        </button>
      )}
      {focus && (
        <button className={`btn ${s.exitFocus}`} type="button" id="exitFocus" onClick={() => setReading({ focus: false })}>
          <Icon name="exitfocus" />
          Exit focus
          <kbd>Esc</kbd>
        </button>
      )}
      <article className={s.article} id="article" ref={art} style={k ? kvars(k.i) : undefined}>
        {k && <Chapter k={k} cats={data.cats} />}
      </article>
      {k && <Rail k={k} active={active} />}
    </section>
  )
}

/**
 * "On this page": a rail of ticks at the middle right. Pointing at it magnifies like a dock: the
 * ticks near the pointer swell and their titles fade in beside them, with a quiet detent tick as
 * the pointer moves from one topic to the next; a click goes to the topic under the lens. On touch
 * screens a finger slides along it the same way (with a light haptic tick) and lifting goes there.
 * Each tick's length follows how long its section is. No card opens. It is a pointer aid: the
 * chapter's list of concepts at the top is the accessible way in.
 */
function Rail({ k, active }: { k: Category; active: number }) {
  const nav = useRef<HTMLDivElement>(null)
  const near = useRef(-1)
  const touching = useRef(false)
  // each section's length, from the chapter's shortest (0) to its longest (1)
  const len = (c: Concept) => c.summary.length + c.body.length
  const lo = Math.min(...k.items.map(len))
  const span = Math.max(1, Math.max(...k.items.map(len)) - lo)
  const lens = (y: number | null) => {
    const el = nav.current
    if (!el) return
    const rows = [...el.querySelectorAll<HTMLElement>('[data-slug]')]
    let best = -1
    let bd = Infinity
    rows.forEach((r, i) => {
      const b = r.getBoundingClientRect()
      const d = y == null ? Infinity : Math.abs(b.top + b.height / 2 - y)
      if (d < bd) {
        bd = d
        best = i
      }
      // a gaussian lens about three rows wide
      r.style.setProperty('--m', (y == null ? 0 : Math.exp(-((d / 40) ** 2))).toFixed(3))
    })
    // open, every row gets a line of its own: as tall as the screen allows, 13 to 17 px
    // leave room for the top bar (and the phone dock), the lens's swell and a margin
    const room = innerHeight - (innerWidth <= 860 ? 300 : 250)
    el.style.setProperty('--rh', Math.max(13, Math.min(17, room / rows.length)).toFixed(1) + 'px')
    el.toggleAttribute('data-lens', y != null)
    if (y != null && best !== near.current && near.current !== -1) {
      tick()
      if (touching.current) buzz(4)
    }
    near.current = y == null ? -1 : best
  }
  const go = () => {
    const row = nav.current?.querySelectorAll<HTMLElement>('[data-slug]')[near.current]
    if (row) location.hash = row.dataset.slug!
  }
  return (
    <div
      ref={nav}
      className={s.rail}
      id="toc"
      aria-hidden="true"
      style={kvars(k.i)}
      onPointerDown={(e: PointerEvent) => {
        if (e.pointerType === 'mouse') return
        touching.current = true
        ;(e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId)
        lens(e.clientY)
      }}
      onPointerMove={(e: PointerEvent) => (e.pointerType === 'mouse' || touching.current) && lens(e.clientY)}
      onPointerUp={(e: PointerEvent) => {
        if (!touching.current) return
        touching.current = false
        go()
        lens(null)
        e.preventDefault()
      }}
      onPointerCancel={() => {
        touching.current = false
        lens(null)
      }}
      onPointerLeave={(e: PointerEvent) => e.pointerType === 'mouse' && lens(null)}
      onClick={go}
    >
      {k.items.map((c, n) => (
        <span key={c.slug} data-slug={c.slug} className={n === active ? s.on : undefined} style={{ '--w': ((len(c) - lo) / span).toFixed(3) } as CSSProperties}>
          <span className={s.lt}>{c.name}</span>
          <i />
        </span>
      ))}
    </div>
  )
}

function Chapter({ k, cats }: { k: Category; cats: Category[] }) {
  const svc = useAtlas()
  const pv = cats[(k.i + cats.length - 1) % cats.length]
  const nx = cats[(k.i + 1) % cats.length]
  const hero = useRef<HTMLElement>(null)
  // replay the hero entrance when the chapter changes, as v1 re-rendered it
  useLayoutEffect(() => {
    const el = hero.current
    if (!el) return
    el.style.animation = 'none'
    void el.offsetWidth
    el.style.animation = ''
  }, [k])
  return (
    <>
      <header className={s.ahero} ref={hero}>
        <p className="eyebrow">
          Chapter {k.num} · {k.name}
        </p>
        <h1 className="h1">
          {k.head} <span className="dim">{k.dim}</span>
        </h1>
        <p className={s.intro2}>{k.intro}</p>
        <div className={s.meta}>
          <CatPill cat={k} />
          <span className="badge num">{k.items.length} concepts</span>
          <span className="badge num">{k.nsrc} sources</span>
          <span className="badge num">About {svc.minutes(k)} min read</span>
        </div>
        <nav className={s.minimap} aria-label="Concepts in this chapter">
          {k.items.map((c) => (
            <a key={c.slug} href={'#' + c.slug}>
              {c.name}
            </a>
          ))}
        </nav>
        <button className={`btn soft ${s.browse}`} type="button" onClick={() => openPalette({ tab: 'page' })}>
          <Icon name="list" />
          Browse {k.items.length} concepts
        </button>
      </header>
      {k.items.map((c) => (
        <ConceptSection key={c.slug} c={c} cats={cats} />
      ))}
      <nav className={s.pager} aria-label="Chapters">
        <a className="card" href={'#read-' + pv.slug}>
          <span className="note">Previous chapter</span>
          <b>{pv.name}</b>
        </a>
        <a className={`card ${s.nx}`} href={'#read-' + nx.slug}>
          <span className="note">Next chapter</span>
          <b>{nx.name}</b>
        </a>
      </nav>
      <footer className="endcredit">
        <Maker />
        <p className="note">Sources found with Firecrawl web search and checked on 11 December 2026.</p>
      </footer>
    </>
  )
}

const readTime = (sec: number) => (sec < 60 ? `${sec} sec read` : `${Math.round(sec / 60)} min read`)

function ConceptSection({ c, cats }: { c: Concept; cats: Category[] }) {
  const svc = useAtlas()
  return (
    <section className={s.concept} id={c.slug} data-concept aria-labelledby={c.slug + '-h'}>
      <div className={s.top}>
        <span className="eyebrow num">{c.code}</span>
        <LevelBadge level={c.level} />
        <span className={`note num ${s.mins}`}>{readTime(svc.seconds(c))}</span>
      </div>
      <h2 id={c.slug + '-h'}>
        <a href={'#' + c.slug}>
          {c.name}
          <span className={s.anchor} aria-hidden="true">
            #
          </span>
        </a>
      </h2>
      <p className={s.sum} data-card>
        {c.summary}
      </p>
      <p className={s.body}>
        <Rich text={c.body} />
      </p>
      {c.rel.length > 0 && (
        <>
          <p className={`sh ${s.lbl}`}>Connected concepts</p>
          <div className="chips">
            {c.rel.map((o) => (
              <a key={o.slug} className="pill" href={'#' + o.slug} style={kvars(o.ci)} title={cats[o.ci].name}>
                <i />
                {o.name}
              </a>
            ))}
          </div>
        </>
      )}
      <p className={`sh ${s.lbl}`}>Study it at the source</p>
      <SourceList c={c} />
      <div className={s.actions}>
        <button className="btn soft" type="button" onClick={() => showInGraph(c, { delay: 80 })}>
          <Icon name="graph" />
          See it in the graph
        </button>
        <button className="btn" type="button" onClick={() => copyLink(c)}>
          <Icon name="copy" />
          Copy link
        </button>
      </div>
    </section>
  )
}
