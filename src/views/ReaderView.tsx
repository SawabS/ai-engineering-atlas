import { useEffect, useLayoutEffect, useRef } from 'react'
import { CatPill, LevelBadge, Maker, Rich, SourceList } from '../components/bits'
import { Icon } from '../components/Icon'
import { chapterMinutes, kvars } from '../data/model'
import type { Category, Concept } from '../data/types'
import { useAtlas } from '../state/atlas'
import { showInGraph } from '../state/router'
import { getState, openPalette, setState, toast, useUI } from '../state/store'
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
  const art = useRef<HTMLElement>(null)
  const k = chapter != null ? data.cats[chapter] : null

  // the section being read: the last one whose top has passed 32% of the viewport (or the last, at the end)
  useEffect(() => {
    if (view !== 'read') return
    const onScroll = () => {
      const secs = art.current?.querySelectorAll<HTMLElement>('section[data-concept]') ?? []
      let best = -1
      secs.forEach((el, n) => {
        if (el.getBoundingClientRect().top < innerHeight * 0.32) best = n
      })
      // at the very end the last section is the one being read, even if its top cannot reach the line
      const end = document.documentElement.scrollHeight - innerHeight
      if (secs.length && end > 0 && scrollY >= end - 2) best = secs.length - 1
      if (best !== getState().active) setState({ active: best })
    }
    addEventListener('scroll', onScroll, { passive: true })
    onScroll()
    return () => removeEventListener('scroll', onScroll)
  }, [view, chapter])

  return (
    <section id="v-read" className={s.view} aria-label="Reader" hidden={view !== 'read'}>
      <aside className={`${s.side} glass thick`} id="side" aria-label="Chapters">
        <p className="sh">Chapters</p>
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
        <div className={s.legend2}>
          <p className="sh">Levels</p>
          <div>
            <LevelBadge level="F" />
            <LevelBadge level="C" />
            <LevelBadge level="A" />
          </div>
        </div>
        <Maker />
      </aside>
      <article className={s.article} id="article" ref={art} style={k ? kvars(k.i) : undefined}>
        {k && <Chapter k={k} cats={data.cats} />}
      </article>
      {k && (
        <div className={s.toc} id="toc" style={kvars(k.i)}>
          <div className={s.rail} aria-hidden="true">
            {k.items.map((c, n) => (
              <i key={c.slug} className={n === active ? s.on : undefined} style={{ width: 10 + Math.min(16, c.name.length * 0.5) }} />
            ))}
          </div>
          <nav className={s.tocpop} aria-label="On this page">
            <p className="sh">On this page</p>
            {k.items.map((c, n) => (
              <a key={c.slug} href={'#' + c.slug} className={n === active ? s.on : undefined}>
                {c.name}
              </a>
            ))}
          </nav>
        </div>
      )}
    </section>
  )
}

function Chapter({ k, cats }: { k: Category; cats: Category[] }) {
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
          <span className="badge num">About {chapterMinutes(k)} min read</span>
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

function ConceptSection({ c, cats }: { c: Concept; cats: Category[] }) {
  return (
    <section className={s.concept} id={c.slug} data-concept aria-labelledby={c.slug + '-h'}>
      <div className={s.top}>
        <span className="eyebrow num">{c.code}</span>
        <LevelBadge level={c.level} />
      </div>
      <h2 id={c.slug + '-h'}>
        <a href={'#' + c.slug}>
          {c.name}
          <span className={s.anchor} aria-hidden="true">
            #
          </span>
        </a>
      </h2>
      <p className={s.sum}>{c.summary}</p>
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
        <button className="btn soft" type="button" onClick={() => showInGraph(c, { openPane: true, delay: 80 })}>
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
