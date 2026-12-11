import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { CatPill, FavStack, LevelBadge } from '../components/bits'
import { Icon } from '../components/Icon'
import { kvars } from '../data/model'
import { GraphEngine, graphRef, type GNode } from '../graph/engine'
import { still } from '../motion/spring'
import { useAtlas } from '../state/atlas'
import { closePane, getState, openConcept, openHub, setIntroMin, toast, useUI } from '../state/store'
import s from './GraphView.module.css'

const cx = (...c: (string | false | undefined)[]) => c.filter(Boolean).join(' ')

export function GraphView() {
  const svc = useAtlas()
  const { data } = svc
  const view = useUI((st) => st.view)
  const pane = useUI((st) => st.pane)
  const theme = useUI((st) => st.theme)
  const introMin = useUI((st) => st.introMin)
  const cv = useRef<HTMLCanvasElement>(null)
  const zRead = useRef<HTMLSpanElement>(null)
  const [engine, setEngine] = useState<GraphEngine | null>(null)
  const [hidden, setHidden] = useState<Set<number>>(() => new Set())
  const [labels, setLabels] = useState(false)
  const [showM, setShowM] = useState(true)
  const [showR, setShowR] = useState(true)

  // hover card: React renders the content, positioning is imperative to keep pointermove cheap
  const [hov, setHov] = useState<GNode | null>(null)
  const hovRef = useRef<GNode | null>(null)
  const pos = useRef({ x: 0, y: 0 })
  const card = useRef<HTMLDivElement>(null)
  const place = () => {
    const el = card.current
    if (!el) return
    const { x, y } = pos.current
    const w = el.offsetWidth
    const h = el.offsetHeight
    el.style.left = `${Math.max(8, x + 18 + w > innerWidth - 8 ? x - w - 16 : x + 18)}px`
    el.style.top = `${Math.max(70, y + 18 + h > innerHeight - 8 ? y - h - 14 : y + 18)}px`
  }
  useLayoutEffect(() => {
    if (hov) place()
  }, [hov])

  useEffect(() => {
    const canvas = cv.current
    if (!canvas) return
    const g = new GraphEngine(canvas, data, {
      isActive: () => getState().view === 'graph',
      covers: () => ({ intro: !getState().introMin, pane: !!getState().pane }),
      onConcept: (n) => n.c && openConcept(n.c, 'graph'),
      onHub: (n) => n.k && openHub(n.k),
      onBackground: () => closePane(),
      onHover: (n, x, y) => {
        pos.current = { x, y }
        if (n !== hovRef.current) {
          hovRef.current = n
          setHov(n)
        } else if (n) place()
      },
      onZoom: (z) => {
        if (zRead.current) zRead.current.textContent = Math.round(z * 100) + '%'
      },
    })
    graphRef.current = g
    setEngine(g)
    const w = window as unknown as { __atlas?: Record<string, unknown> }
    w.__atlas = { ...w.__atlas, Graph: g }
    const mq = matchMedia('(prefers-color-scheme: light)')
    const colors = () => g.readColors()
    mq.addEventListener?.('change', colors)
    const esc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        hovRef.current = null
        setHov(null)
      }
    }
    addEventListener('keydown', esc)
    return () => {
      mq.removeEventListener?.('change', colors)
      removeEventListener('keydown', esc)
      g.destroy()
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
    else engine.select(null)
  }, [engine, pane])
  useEffect(() => engine?.setRelationships(showM, showR), [engine, showM, showR])
  useEffect(() => engine?.setLabels(labels), [engine, labels])

  const toggleCat = (i: number) => {
    const next = new Set(hidden)
    if (next.has(i)) next.delete(i)
    else next.add(i)
    setHidden(next)
    engine?.setHidden(next)
  }
  const soloCat = (i: number) => {
    const next = new Set(data.cats.map((k) => k.i).filter((j) => j !== i))
    setHidden(next)
    engine?.setHidden(next)
    setTimeout(() => engine?.fit(), still() ? 0 : 500)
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
      />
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
        <p className="lead">
          Every node is a concept you meet building AI products. Large nodes are categories; dashed lines link ideas that
          depend on each other across categories. Hover to preview, click to open, drag to rearrange, scroll or pinch to
          zoom.
        </p>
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
      <div className={cx(s.legend, 'glass thick')} id="legend" aria-label="Communities" role="group">
        <div className="chips" id="legendChips">
          {data.cats.map((k) => (
            <button
              key={k.slug}
              className="pill"
              type="button"
              style={kvars(k.i)}
              aria-pressed={!hidden.has(k.i)}
              title={'Show or hide ' + k.name}
              onClick={() => toggleCat(k.i)}
              onDoubleClick={() => soloCat(k.i)}
            >
              <i />
              {k.name}
              <span className={cx('num', s.cnt)}>{k.items.length}</span>
            </button>
          ))}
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
              <path d="M1 4h20" stroke="currentColor" strokeWidth="1.6" strokeDasharray="3 3" />
            </svg>
            RELATED_TO
          </button>
        </div>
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
      <div ref={card} className={cx(s.gcard, !!hov && s.on)} id="gcard" role="tooltip" aria-hidden="true">
        {hov?.hub && hov.k && (
          <>
            <div className={s.meta}>
              <CatPill cat={hov.k} />
              <span className="note">{hov.k.items.length} concepts</span>
            </div>
            <h3>{hov.k.head}</h3>
            <p>{hov.k.dim}</p>
            <p className={s.hint}>Click to explore this community</p>
          </>
        )}
        {hov && !hov.hub && hov.c && (
          <>
            <div className={s.meta}>
              <CatPill cat={data.cats[hov.c.ci]} />
              <LevelBadge level={hov.c.level} />
            </div>
            <h3>{hov.c.name}</h3>
            <p>{hov.c.summary}</p>
            <div className={s.meta}>
              <FavStack c={hov.c} />
              <span className="note">
                {hov.c.sources.length} sources · {hov.c.rel.length} links
              </span>
            </div>
            <p className={s.hint}>Click to open · Double-click to focus · Drag to pin</p>
          </>
        )}
      </div>
    </section>
  )
}
