import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type PointerEvent } from 'react'
import { Icon } from '../components/Icon'
import { kvars } from '../data/model'
import { LEVELS } from '../data/types'
import { GraphEngine } from '../graph/engine'
import { fetchGraph, fetchPath, graphApi, type RelType } from '../graph/neo4j'
import type { NvlGraph } from '../graph/nvl'
import { graphRef, type AtlasGraph, type GraphHooks, type Target } from '../graph/types'
import { buzz } from '../motion/haptics'
import { SPRING, SpringValue, still } from '../motion/spring'
import { useAtlas } from '../state/atlas'
import { clearPath, closePane, getState, openConcept, openHub, openSite, openSource, pickPathEnd, setIntroMin, setPathResult, toast, useUI } from '../state/store'
import s from './GraphView.module.css'

/** chips for node labels (not communities) use a neutral tone */
const NEUTRAL = { '--k': 'var(--ink3)' } as CSSProperties

const cx = (...c: (string | false | undefined)[]) => c.filter(Boolean).join(' ')

/** A count that springs to its new value (snappy) instead of jumping. */
function Count({ value, className }: { value: number; className?: string }) {
  const el = useRef<HTMLSpanElement>(null)
  const sp = useRef<SpringValue | null>(null)
  useLayoutEffect(() => {
    const e = el.current!
    const top = Math.max(value, 1)
    sp.current = new SpringValue(value, (v) => (e.textContent = String(Math.max(0, Math.min(top, Math.round(v))))), SPRING.snappy)
    return () => sp.current?.stop()
    // the spring is created once; later values go through `to`
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  useEffect(() => sp.current?.to(value), [value])
  return <span ref={el} className={className} />
}

/** One node of a path: a chip that opens its inspector. */
function PathChip({ g, id }: { g: NvlGraph; id: string }) {
  const d = g.describe(id)
  if (!d) return null
  const community = d.kind === 'Concept' || d.kind === 'Category'
  return (
    <button
      className="pill"
      type="button"
      style={community ? kvars(d.ci ?? 0) : NEUTRAL}
      title={`:${d.kind}`}
      onClick={() => {
        g.open(id)
        g.focus(id, 'pan')
      }}
    >
      <i />
      {d.label}
    </button>
  )
}

/** The shortest-path card: picking the destination, then the path step by step. */
function PathCard({ g }: { g: NvlGraph }) {
  const path = useUI((st) => st.path)
  if (!path) return null
  const hops = (path.nodes?.length ?? 1) - 1
  return (
    <section id="pathCard" className={cx(s.path, 'glass thick')} aria-label="Shortest path" aria-live="polite">
      <div className={s.pathHead}>
        <p className="eyebrow">Shortest path</p>
        {path.status === 'done' && (
          <span className="note" id="pathMeta">
            {hops} {hops === 1 ? 'step' : 'steps'} · {path.via === 'browser' ? 'found in the browser, Neo4j unreachable' : 'Neo4j shortestPath'}
          </span>
        )}
        <button className={cx('btn', s.pathX)} type="button" id="pathClose" aria-label="Close path" onClick={() => clearPath()}>
          <Icon name="close" />
        </button>
      </div>
      {path.status === 'pick' && (
        <div className={s.pathMsg}>
          <span>From</span>
          <PathChip g={g} id={path.from} />
          <span>to a node you click, or one you search for.</span>
        </div>
      )}
      {path.status === 'loading' && <p className={s.pathMsg}>Asking Neo4j for the shortest path</p>}
      {path.status === 'none' && (
        <div className={s.pathMsg}>
          <span>No path within 10 steps between</span>
          <PathChip g={g} id={path.from} />
          <span>and</span>
          {path.to && <PathChip g={g} id={path.to} />}
        </div>
      )}
      {path.status === 'done' && path.nodes && path.types && (
        <ol className={s.pathList} id="pathList">
          {path.nodes.map((id, i) => (
            <li key={id}>
              {i > 0 && <span className={s.relType}>{path.types![i - 1]}</span>}
              <PathChip g={g} id={id} />
            </li>
          ))}
        </ol>
      )}
    </section>
  )
}

/** Long-press (480 ms, as in the design guide) without stealing the tap that follows. */
const LONG_PRESS = 480

export function GraphView() {
  const svc = useAtlas()
  const { data } = svc
  const view = useUI((st) => st.view)
  const pane = useUI((st) => st.pane)
  const theme = useUI((st) => st.theme)
  const introMin = useUI((st) => st.introMin)
  const cv = useRef<HTMLCanvasElement>(null)
  const nvlBox = useRef<HTMLDivElement>(null)
  const mini = useRef<HTMLDivElement>(null)
  const zRead = useRef<HTMLSpanElement>(null)
  const [engine, setEngine] = useState<AtlasGraph | null>(null)
  // "wait" while the Neo4j graph loads; "canvas" is the built-in engine (no API, or Neo4j unreachable)
  const [mode, setMode] = useState<'wait' | 'canvas' | 'neo4j'>(() => (graphApi() ? 'wait' : 'canvas'))
  const [neo, setNeo] = useState<{ nodes: number; rels: number; at: string } | null>(null)
  const [showSrc, setShowSrc] = useState(true)
  const [showSite, setShowSite] = useState(true)
  const [relX, setRelX] = useState<Record<'CITES' | 'HOSTED_ON', boolean>>({ CITES: true, HOSTED_ON: true })
  const nvlg = mode === 'neo4j' ? (engine as NvlGraph | null) : null
  const path = useUI((st) => st.path)

  // shortest path: Neo4j answers through the graph API; if it cannot, the browser searches the same graph
  useEffect(() => {
    if (!nvlg) return
    if (!path) return nvlg.clearPath()
    if (path.status === 'loading' && path.to) {
      const { from, to } = path
      let live = true
      fetchPath(from, to)
        .then((r) => {
          if (!Array.isArray(r.nodes) || !Array.isArray(r.types)) throw new Error('unexpected path payload')
          return { nodes: r.nodes, types: r.types, via: 'neo4j' as const }
        })
        .catch(() => ({ ...nvlg.localPath(from, to), via: 'browser' as const }))
        .then((r) => {
          if (live) setPathResult({ from, to, ...r, status: r.nodes.length > 1 ? 'done' : 'none' })
        })
      return () => {
        live = false
      }
    }
    if (path.status === 'done' && path.nodes && path.types) nvlg.showPath(path.nodes, path.types)
    else nvlg.clearPath()
  }, [nvlg, path])
  const [hidden, setHidden] = useState<Set<number>>(() => new Set())
  const [labels, setLabels] = useState(false)
  const [showM, setShowM] = useState(true)
  const [showR, setShowR] = useState(true)

  // hover card: React renders the content, positioning is imperative to keep pointermove cheap
  const [hov, setHov] = useState<Target | null>(null)
  const hovRef = useRef<Target | null>(null)
  const pos = useRef({ x: 0, y: 0 })
  const card = useRef<HTMLDivElement>(null)
  const place = () => {
    const el = card.current
    if (!el) return
    const { x, y } = pos.current
    const w = el.offsetWidth
    const h = el.offsetHeight
    // centred above the pointer like a heading for the node; below it when the top bar is in the way
    el.style.left = `${Math.min(innerWidth - w - 8, Math.max(8, x - w / 2))}px`
    el.style.top = `${y - h - 22 < 70 ? y + 24 : y - h - 22}px`
  }
  const unhover = () => {
    hovRef.current = null
    setHov(null)
  }
  useLayoutEffect(() => {
    if (hov) place()
  }, [hov])

  useEffect(() => {
    const canvas = cv.current
    if (!canvas) return
    let g: AtlasGraph | null = null
    let dead = false
    const hooks: GraphHooks = {
      isActive: () => getState().view === 'graph',
      covers: () => {
        const p = getState().pane
        // a search pick on a phone opens the sheet at its 46% detent: frame the node above it
        const sheet = innerWidth <= 680 && p?.kind === 'concept' && p.peek ? Math.round(innerHeight * 0.46) : 0
        const card = document.getElementById('pathCard')?.getBoundingClientRect()
        const legend = innerWidth > 860 ? document.getElementById('legend')?.getBoundingClientRect() : undefined
        return { intro: !getState().introMin, pane: !!p, sheet, top: card?.bottom, bottom: legend ? innerHeight - legend.top : undefined }
      },
      // a click opens the inspector, so the hover header steps aside
      onConcept: (n) => (unhover(), n.c && openConcept(n.c, 'graph')),
      onHub: (n) => (unhover(), n.k && openHub(n.k)),
      onSource: (n) => (unhover(), n.src && openSource(n.src.url)),
      onSite: (n) => (unhover(), n.site && openSite(n.site)),
      onBackground: () => closePane(),
      onHover: (n, x, y) => {
        pos.current = { x, y }
        if (n !== hovRef.current && (n?.c !== hovRef.current?.c || n?.k !== hovRef.current?.k || n?.src?.url !== hovRef.current?.src?.url || n?.site !== hovRef.current?.site)) {
          hovRef.current = n
          setHov(n)
        } else if (n) place()
      },
      onZoom: (z) => {
        if (zRead.current) zRead.current.textContent = Math.round(z * 100) + '%'
      },
      onReveal: (ci) => reveal.current(ci),
      onPick: (id) => {
        const p = getState().path
        if (p?.status !== 'pick') return false
        if (id !== p.from) pickPathEnd(id)
        return true
      },
    }
    const mount = (x: AtlasGraph) => {
      g = x
      graphRef.current = x
      setEngine(x)
      const w = window as unknown as { __atlas?: Record<string, unknown> }
      w.__atlas = { ...w.__atlas, Graph: x }
    }
    const builtIn = () => {
      setMode('canvas')
      mount(new GraphEngine(canvas, data, hooks))
    }
    const base = graphApi()
    if (!base) builtIn()
    else
      Promise.all([fetchGraph(base), import('../graph/nvl')])
        .then(([api, { NvlGraph }]) => {
          if (dead || !nvlBox.current) return
          const x = new NvlGraph(nvlBox.current, data, api, hooks, mini.current)
          setNeo({ ...x.counts, at: api.at })
          setMode('neo4j')
          mount(x)
          x.setHidden(hiddenRef.current)
        })
        .catch((e: unknown) => {
          if (dead) return
          console.warn('Neo4j graph unavailable:', e instanceof Error ? e.message : e)
          builtIn()
          toast('Neo4j is not reachable right now. Showing the built-in graph.')
        })
    const mq = matchMedia('(prefers-color-scheme: light)')
    const colors = () => g?.readColors()
    mq.addEventListener?.('change', colors)
    const esc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        hovRef.current = null
        setHov(null)
        if (getState().path) clearPath()
      }
    }
    addEventListener('keydown', esc)
    return () => {
      dead = true
      mq.removeEventListener?.('change', colors)
      removeEventListener('keydown', esc)
      g?.destroy()
      if (graphRef.current === g) graphRef.current = null
    }
  }, [data])

  useEffect(() => engine?.readColors(), [engine, theme])
  useEffect(() => {
    if (view === 'graph') engine?.resize()
    else {
      hovRef.current = null
      setHov(null)
    }
  }, [engine, view])
  // the inspector and the selection move together
  useEffect(() => {
    if (!engine) return
    if (pane?.kind === 'concept') engine.select(pane.c)
    else if (pane?.kind === 'hub') engine.select(pane.k)
    else if (nvlg && pane?.kind === 'source') nvlg.selectId(nvlg.idFor('source', pane.url))
    else if (nvlg && pane?.kind === 'site') nvlg.selectId(nvlg.idFor('site', pane.host))
    else engine.select(null)
  }, [engine, nvlg, pane])
  useEffect(() => nvlg?.setNodeLabel('Source', showSrc), [nvlg, showSrc])
  useEffect(() => nvlg?.setNodeLabel('Website', showSite), [nvlg, showSite])
  useEffect(() => {
    if (!nvlg) return
    for (const t of ['CITES', 'HOSTED_ON'] as RelType[]) nvlg.setRelType(t, relX[t as 'CITES'])
    // after every filter effect of this commit has run
    queueMicrotask(() => setNeo((n) => n && { ...n, ...nvlg.counts }))
  }, [nvlg, relX, showSrc, showSite, hidden, showM, showR])
  useEffect(() => engine?.setRelationships(showM, showR), [engine, showM, showR])
  useEffect(() => engine?.setLabels(labels), [engine, labels])

  const apply = (next: Set<number>) => {
    hiddenRef.current = next
    setHidden(next)
    graphRef.current?.setHidden(next)
  }
  const toggleCat = (i: number) => {
    const next = new Set(hidden)
    if (next.has(i)) next.delete(i)
    else next.add(i)
    apply(next)
  }
  /** focus a community: only it stays visible and the camera fits it; again restores every community */
  const soloCat = (i: number) => {
    const others = svc.categoryIndexes().filter((j) => j !== i)
    const solo = hidden.size === others.length && others.every((j) => hidden.has(j))
    apply(solo ? new Set() : new Set(others))
    toast(solo ? 'Showing every community' : `Showing ${data.cats[i].name} only`)
    setTimeout(() => graphRef.current?.fit(), still() ? 0 : 500)
  }
  // a search pick in a hidden community shows it again (the engine asks through onReveal)
  const hiddenRef = useRef(hidden)
  const reveal = useRef((ci: number) => {
    const next = new Set(hiddenRef.current)
    next.delete(ci)
    apply(next)
  })
  const press = useRef<{ i: number; x: number; y: number; timer: number; fired: boolean } | null>(null)
  const pressStart = (i: number, e: PointerEvent) => {
    if (e.button) return
    const p = { i, x: e.clientX, y: e.clientY, fired: false, timer: 0 }
    p.timer = window.setTimeout(() => {
      p.fired = true
      buzz()
      soloCat(i)
    }, LONG_PRESS)
    press.current = p
  }
  const pressMove = (e: PointerEvent) => {
    const p = press.current
    if (p && !p.fired && Math.hypot(e.clientX - p.x, e.clientY - p.y) > 8) {
      clearTimeout(p.timer)
      press.current = null
    }
  }
  const pressEnd = () => {
    const p = press.current
    if (p && !p.fired) {
      clearTimeout(p.timer)
      press.current = null
    }
  }
  const chipClick = (i: number) => {
    // the click that ends a long-press does not toggle the chip
    if (press.current?.fired) {
      press.current = null
      return
    }
    toggleCat(i)
  }

  return (
    <section id="v-graph" className={s.view} aria-label="Concept graph" hidden={view !== 'graph'}>
      <canvas
        ref={cv}
        id="gcv"
        className={s.cv}
        tabIndex={0}
        role="img"
        aria-label={`Force-directed graph of ${data.concepts.length} AI engineering concepts grouped into ${data.cats.length} category communities. Use the Table view for an accessible list of every concept.`}
        hidden={mode === 'neo4j'}
      />
      <div
        ref={nvlBox}
        id="nvl"
        className={cx(s.cv, s.nvl)}
        hidden={mode === 'canvas'}
        role="img"
        aria-label={`Neo4j graph of ${data.concepts.length} AI engineering concepts, their ${data.cats.length} categories, the source pages they cite and the websites those pages are on. Use the Table view for an accessible list of every concept.`}
      />
      <div ref={mini} className={cx(s.mini, 'glass thick')} id="minimap" hidden={mode !== 'neo4j'} aria-hidden="true" />
      {mode === 'wait' && (
        <p className={cx(s.loading, 'glass thick')} role="status">
          Loading the graph from Neo4j
        </p>
      )}
      <div className={cx(s.intro, introMin && s.min, 'glass thick')} id="intro">
        <button className={cx('btn glass thick', s.reopen)} type="button" id="introOpen" onClick={() => setIntroMin(false)}>
          <Icon name="info" />
          About this map
        </button>
        <button
          className={cx('btn', s.x)}
          type="button"
          id="introClose"
          aria-label="Collapse introduction"
          onClick={() => {
            setIntroMin(true)
            engine?.fit()
          }}
        >
          <Icon name="close" />
        </button>
        <p className="eyebrow">Knowledge graph</p>
        <h1 className="display">
          {data.concepts.length} concepts. <span className="dim">Nine communities.</span>
        </h1>
        {nvlg ? (
          <p className="lead">
            Served live from Neo4j: every concept, its category, the pages it cites and the websites they live on. Hover to
            preview, click to open, double-click to focus, drag to pin, scroll or pinch to zoom.
          </p>
        ) : (
          <p className="lead">
            Every node is a concept you meet building AI products. Large nodes are categories; dashed lines link ideas that
            depend on each other across categories. Hover to preview, click to open, drag to rearrange, scroll or pinch to
            zoom.
          </p>
        )}
        {neo && (
          <p className="note" id="neoStat">
            Live from Neo4j: {neo.nodes} nodes and {neo.rels} relationships on screen, including source pages and websites.
          </p>
        )}
        <div className={s.stats}>
          <div>
            <b id="stC">{data.concepts.length}</b>
            <span className="note">concepts</span>
          </div>
          <div>
            <b id="stS">{data.sourceCount}</b>
            <span className="note">checked sources</span>
          </div>
          <div>
            <b id="stR">{data.relPairs.length}</b>
            <span className="note">cross-links</span>
          </div>
        </div>
        <div className={s.row}>
          <a className="btn pri" href="#read-python">
            <Icon name="book" />
            Start reading
          </a>
          <a className="btn soft" href="#table">
            <Icon name="table" />
            Open table
          </a>
        </div>
      </div>
      {nvlg && path && <PathCard g={nvlg} />}
      <div className={cx(s.legend, 'glass thick')} id="legend" aria-label="Communities" role="group">
        <div className="chips" id="legendChips">
          {data.cats.map((k) => (
            <button
              key={k.slug}
              className="pill"
              type="button"
              style={kvars(k.i)}
              aria-pressed={!hidden.has(k.i)}
              title={`Show or hide ${k.name}. Long-press to focus it`}
              onClick={() => chipClick(k.i)}
              onDoubleClick={() => soloCat(k.i)}
              onPointerDown={(e) => pressStart(k.i, e)}
              onPointerMove={pressMove}
              onPointerUp={pressEnd}
              onPointerCancel={pressEnd}
              onPointerLeave={pressEnd}
              onContextMenu={(e) => e.preventDefault()}
            >
              <i />
              {k.name}
              <Count className={cx('num', s.cnt)} value={hidden.has(k.i) ? 0 : k.items.length} />
            </button>
          ))}
          {nvlg && (
            <>
              <button className={cx('pill', s.compactOnly)} type="button" id="chipSource" style={NEUTRAL} aria-pressed={showSrc} onClick={() => setShowSrc(!showSrc)}>
                <i />
                Sources
              </button>
              <button
                className={cx('pill', s.compactOnly)}
                type="button"
                id="chipWebsite"
                style={NEUTRAL}
                aria-pressed={showSrc && showSite}
                disabled={!showSrc}
                onClick={() => setShowSite(!showSite)}
              >
                <i />
                Websites
              </button>
            </>
          )}
        </div>
        <div className={s.rel}>
          <span className={cx('sh', s.relLabel)}>Relationships</span>
          <button className={s.rbtn} type="button" id="relMem" aria-pressed={showM} onClick={() => setShowM(!showM)}>
            <svg viewBox="0 0 22 8" aria-hidden="true">
              <path d="M1 4h20" stroke="currentColor" strokeWidth="1.6" />
            </svg>
            PART_OF
          </button>
          <button className={s.rbtn} type="button" id="relRel" aria-pressed={showR} onClick={() => setShowR(!showR)}>
            <svg viewBox="0 0 22 8" aria-hidden="true">
              <path d="M1 4h20" stroke="currentColor" strokeWidth="1.6" strokeDasharray={nvlg ? undefined : '3 3'} />
            </svg>
            RELATED_TO
          </button>
          {nvlg && (
            <>
              <button className={s.rbtn} type="button" id="relCites" aria-pressed={relX.CITES} onClick={() => setRelX({ ...relX, CITES: !relX.CITES })}>
                <svg viewBox="0 0 22 8" aria-hidden="true">
                  <path d="M1 4h20" stroke="currentColor" strokeWidth="1" opacity=".6" />
                </svg>
                CITES
              </button>
              <button className={s.rbtn} type="button" id="relHosted" aria-pressed={relX.HOSTED_ON} onClick={() => setRelX({ ...relX, HOSTED_ON: !relX.HOSTED_ON })}>
                <svg viewBox="0 0 22 8" aria-hidden="true">
                  <path d="M1 4h20" stroke="currentColor" strokeWidth="1" opacity=".4" />
                </svg>
                HOSTED_ON
              </button>
            </>
          )}
        </div>
        {nvlg && (
          <div className={s.rel}>
            <span className={cx('sh', s.relLabel)}>Nodes</span>
            <button className={s.rbtn} type="button" id="lblSource" aria-pressed={showSrc} onClick={() => setShowSrc(!showSrc)}>
              <i className={cx(s.dot, s.dSrc)} aria-hidden="true" />
              Source
            </button>
            <button className={s.rbtn} type="button" id="lblWebsite" aria-pressed={showSrc && showSite} disabled={!showSrc} onClick={() => setShowSite(!showSite)}>
              <i className={cx(s.dot, s.dSite)} aria-hidden="true" />
              Website
            </button>
          </div>
        )}
      </div>
      <div className={cx(s.tools, 'glass thick')} aria-label="Graph tools" role="toolbar">
        <button className={cx('btn', s.wideOnly)} type="button" id="zIn" aria-label="Zoom in" onClick={() => engine?.zoomBy(1.35)}>
          <Icon name="plus" />
        </button>
        <span className={cx(s.zoomread, s.wideOnly)} id="zRead" ref={zRead}>
          100%
        </span>
        <button className={cx('btn', s.wideOnly)} type="button" id="zOut" aria-label="Zoom out" onClick={() => engine?.zoomBy(1 / 1.35)}>
          <Icon name="minus" />
        </button>
        <span className={cx(s.gsep, s.wideOnly)} />
        <button className="btn" type="button" id="zFit" aria-label="Fit graph to screen" onClick={() => engine?.fit()}>
          <Icon name="fit" />
        </button>
        <button
          className="btn wide"
          type="button"
          id="labelsBtn"
          aria-pressed={labels}
          aria-label="Show all labels"
          onClick={() => {
            setLabels(!labels)
            toast(!labels ? 'Showing every label' : 'Labels follow zoom')
          }}
        >
          <Icon name="text" />
        </button>
        <button
          className={cx('btn wide', s.wideOnly)}
          type="button"
          id="relayout"
          aria-label="Release pinned nodes and re-run layout"
          onClick={() => {
            engine?.relayout()
            toast('Pinned nodes released')
          }}
        >
          <Icon name="spark" />
        </button>
      </div>
      {/* hover: a node header (its label and name), not a card; the inspector holds the details */}
      <div ref={card} className={cx(s.gcard, !!hov && s.on)} id="gcard" role="tooltip" aria-hidden="true">
        {hov?.hub && hov.k && (
          <>
            <span className={s.lab} style={kvars(hov.k.i) as CSSProperties}>:Category</span>
            <h3>{hov.k.head}</h3>
            <span className={s.sub}>{hov.k.items.length} concepts</span>
          </>
        )}
        {hov && !hov.hub && hov.c && (
          <>
            <span className={s.lab} style={kvars(hov.c.ci) as CSSProperties}>:{data.cats[hov.c.ci].name.replace(/\s/g, '')}</span>
            <h3>{hov.c.name}</h3>
            <span className={s.sub}>{LEVELS[hov.c.level]}</span>
          </>
        )}
        {hov?.src && (
          <>
            <span className={s.lab} style={NEUTRAL}>:Source</span>
            <h3>{hov.src.title}</h3>
            <span className={s.sub}>{hov.src.host}</span>
          </>
        )}
        {hov?.site && (
          <>
            <span className={s.lab} style={NEUTRAL}>:Website</span>
            <h3>{hov.site}</h3>
            <span className={s.sub}>{svc.site(hov.site)?.sources.length ?? 0} pages</span>
          </>
        )}
      </div>
    </section>
  )
}
