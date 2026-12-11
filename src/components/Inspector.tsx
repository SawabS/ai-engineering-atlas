import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { kvars } from '../data/model'
import { LEVELS, LEVEL_ORDER, type Category, type Concept } from '../data/types'
import { graphRef } from '../graph/engine'
import { Sheet } from '../motion/sheet'
import { still } from '../motion/spring'
import { useAtlas } from '../state/atlas'
import { showInGraph } from '../state/router'
import { closePane, openConcept, openSite, startPath, useUI, type PaneState } from '../state/store'
import type { NvlGraph } from '../graph/nvl'
import { CatPill, Fav, LevelBadge, Rich, SourceLinks, SourceList } from './bits'
import { Icon } from './Icon'
import s from './Inspector.module.css'

const phone = () => innerWidth <= 680

/** Neo4j-like inspector for a concept or a community hub. */
export function Inspector() {
  const pane = useUI((st) => st.pane)
  const view = useUI((st) => st.view)
  const box = useRef<HTMLElement>(null)
  const sheet = useRef<Sheet | null>(null)
  // keep the last content while the phone sheet slides away
  const [shown, setShown] = useState<PaneState>(null)
  const [on, setOn] = useState(false)
  const wasOpen = useRef(false)

  useEffect(() => {
    const el = box.current
    if (!el) return
    const sh = new Sheet(el, () => [Math.round(innerHeight * 0.46), Math.round(innerHeight * 0.86)], {
      close: () => closePane(),
    })
    sheet.current = sh
    const resize = () => {
      if (el.getAttribute('aria-hidden') === 'false' && phone()) sh.go(sh.at || 1, { now: true })
    }
    addEventListener('resize', resize)
    return () => {
      removeEventListener('resize', resize)
      sh.destroy()
      sheet.current = null
    }
  }, [])

  useLayoutEffect(() => {
    const sh = sheet.current
    const root = document.documentElement
    if (pane) {
      setShown(pane)
      setOn(true)
      root.dataset.pane = ''
      if (phone() && sh) {
        const peek = pane.kind === 'concept' && !!pane.peek
        if (!wasOpen.current) {
          sh.h.set(0)
          sh.go(peek ? 0 : 1)
        } else if (peek) sh.go(0)
      }
      wasOpen.current = true
      if (box.current) box.current.scrollTop = 0
      return
    }
    delete root.dataset.pane
    wasOpen.current = false
    if (phone() && sh) {
      sh.h.to(0)
      sh.at = 0
      const t = setTimeout(() => setOn(false), still() ? 0 : 360)
      return () => clearTimeout(t)
    }
    setOn(false)
  }, [pane])

  return (
    <aside
      ref={box}
      className={`${s.pane} ${on ? s.on : ''} glass thick`}
      id="pane"
      aria-label="Concept details"
      aria-hidden={!pane}
    >
      <button className={s.grab} type="button" data-grab aria-label="Resize details" aria-expanded="false">
        <i />
      </button>
      <div className={s.body}>
        {shown?.kind === 'concept' && <ConceptBody c={shown.c} view={view} />}
        {shown?.kind === 'hub' && <HubBody k={shown.k} />}
        {shown?.kind === 'source' && <SourceBody url={shown.url} />}
        {shown?.kind === 'site' && <SiteBody host={shown.host} />}
      </div>
    </aside>
  )
}

/** Start a shortest path at this node (Neo4j graph only). */
function PathButton({ id }: { id: string | null | undefined }) {
  const view = useUI((st) => st.view)
  if (view !== 'graph' || graphRef.current?.kind !== 'neo4j' || !id) return null
  return (
    <button className="btn soft" type="button" id="pathStart" onClick={() => startPath(id)}>
      <Icon name="route" />
      Shortest path
    </button>
  )
}

function Head({ chips, title }: { chips: ReactNode; title: ReactNode }) {
  return (
    <div className={s.ph}>
      <div style={{ display: 'grid', gap: 10 }}>
        <div className="chips">{chips}</div>
        <h2>{title}</h2>
      </div>
      <button className="btn" type="button" aria-label="Close details" onClick={() => closePane()}>
        <Icon name="close" />
      </button>
    </div>
  )
}

function Props({ rows }: { rows: [string, string][] }) {
  return (
    <dl className={s.props}>
      {rows.map(([k, v]) => (
        <div key={k} style={{ display: 'contents' }}>
          <dt>{k}</dt>
          <dd>{v}</dd>
        </div>
      ))}
    </dl>
  )
}

function ConceptBody({ c, view }: { c: Concept; view: string }) {
  const cats = useCats()
  return (
    <>
      <Head chips={<><CatPill cat={cats[c.ci]} /><LevelBadge level={c.level} /></>} title={c.name} />
      <Props
        rows={[
          ['id', c.code],
          ['label', ':' + cats[c.ci].name.replace(/\s/g, '')],
          ['level', LEVELS[c.level]],
          ['sources', String(c.sources.length)],
          ['degree', String(c.rel.length + 1)],
        ]}
      />
      <p className={s.sum}>{c.summary}</p>
      <p className={s.text}>
        <Rich text={c.body} />
      </p>
      <p className="sh">Connected concepts</p>
      {c.rel.length ? (
        <div className="chips">
          {c.rel.map((o) => (
            <button key={o.slug} className="pill" type="button" style={kvars(o.ci)} title={'Open ' + o.name} onClick={() => openConcept(o)}>
              <i />
              {o.name}
            </button>
          ))}
        </div>
      ) : (
        <p className="note">No cross-links yet.</p>
      )}
      <p className="sh">Official sources</p>
      <SourceList c={c} />
      <div className={s.foot}>
        <a className="btn pri" href={'#' + c.slug}>
          <Icon name="book" />
          Read in chapter
        </a>
        {view === 'graph' ? (
          <>
            <button className="btn soft" type="button" onClick={() => graphRef.current?.focus(c, true)}>
              <Icon name="focus" />
              Focus
            </button>
            <PathButton id={c.slug} />
          </>
        ) : (
          <button className="btn soft" type="button" onClick={() => showInGraph(c)}>
            <Icon name="graph" />
            Show in graph
          </button>
        )}
      </div>
    </>
  )
}

function HubBody({ k }: { k: Category }) {
  return (
    <>
      <Head
        chips={<><CatPill cat={k} /><span className="badge num">Chapter {k.num}</span></>}
        title={<>{k.head} <span className="dim">{k.dim}</span></>}
      />
      <Props
        rows={[
          ['label', ':Category'],
          ['name', k.name],
          ['concepts', String(k.items.length)],
          ['sources', String(k.nsrc)],
          ['levels', LEVEL_ORDER.map((l) => LEVELS[l][0] + ' ' + k.items.filter((c) => c.level === l).length).join(' · ')],
        ]}
      />
      <p className={s.text}>{k.intro}</p>
      <p className="sh">Concepts in this community</p>
      <div className="chips">
        {k.items.map((c) => (
          <button key={c.slug} className="pill" type="button" style={kvars(k.i)} onClick={() => openConcept(c, 'graph')}>
            <i />
            {c.name}
          </button>
        ))}
      </div>
      <div className={s.foot}>
        <a className="btn pri" href={'#read-' + k.slug}>
          <Icon name="book" />
          Read the chapter
        </a>
        <PathButton id={'k:' + k.slug} />
      </div>
    </>
  )
}

function ConceptPills({ list }: { list: Concept[] }) {
  return (
    <div className="chips">
      {list.map((c) => (
        <button key={c.slug} className="pill" type="button" style={kvars(c.ci)} title={'Open ' + c.name} onClick={() => openConcept(c, 'graph')}>
          <i />
          {c.name}
        </button>
      ))}
    </div>
  )
}

/** A cited page (Neo4j :Source node). */
function SourceBody({ url }: { url: string }) {
  const x = useAtlas().source(url)
  if (!x) return null
  return (
    <>
      <Head
        chips={
          <>
            <span className="badge num">:Source</span>
            {x.web ? <span className="badge" title="Surfaced by the live web search for a concept">web</span> : null}
          </>
        }
        title={x.title}
      />
      <Props
        rows={[
          ['label', ':Source'],
          ['host', x.host],
          ['cited by', `${x.concepts.length} concept${x.concepts.length === 1 ? '' : 's'}`],
          ['degree', String(x.concepts.length + 1)],
        ]}
      />
      <p className="sh">Cited by</p>
      <ConceptPills list={x.concepts} />
      <p className="sh">Website</p>
      <div className="chips">
        <button className="pill" type="button" onClick={() => openSite(x.host)}>
          <Fav url={x.url} size={14} />
          {x.host}
        </button>
      </div>
      <div className={s.foot}>
        <a className="btn pri" href={x.url} target="_blank" rel="noopener noreferrer">
          <Icon name="link" />
          Open page
        </a>
        <PathButton id={(graphRef.current as NvlGraph | null)?.idFor?.('source', x.url)} />
      </div>
    </>
  )
}

/** A website (Neo4j :Website node): its cited pages and the concepts that cite them. */
function SiteBody({ host }: { host: string }) {
  const w = useAtlas().site(host)
  if (!w) return null
  return (
    <>
      <Head chips={<span className="badge num">:Website</span>} title={w.host} />
      <Props
        rows={[
          ['label', ':Website'],
          ['host', w.host],
          ['pages', String(w.sources.length)],
          ['concepts', String(w.concepts.length)],
        ]}
      />
      <p className="sh">Cited pages</p>
      <SourceLinks list={w.sources.map((x) => ({ t: x.title, u: x.url, w: x.web ? 1 : undefined }))} />
      <p className="sh">Concepts citing it</p>
      <ConceptPills list={w.concepts} />
      <div className={s.foot}>
        <PathButton id={'w:' + w.host} />
      </div>
    </>
  )
}

function useCats() {
  return useAtlas().data.cats
}
