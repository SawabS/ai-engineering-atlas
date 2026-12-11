import { useEffect, useLayoutEffect, useRef, useState, type PointerEvent } from 'react'
import { CatPill, FavStack, LevelBadge } from '../components/bits'
import { Icon } from '../components/Icon'
import { kvars } from '../data/model'
import { GraphEngine, graphRef, type GNode } from '../graph/engine'
import { buzz } from '../motion/haptics'
import { SPRING, SpringValue, still } from '../motion/spring'
import { useAtlas } from '../state/atlas'
import { closePane, getState, openConcept, openHub, setIntroMin, toast, useUI } from '../state/store'
import s from './GraphView.module.css'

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
      covers: () => {
        const p = getState().pane
        // a search pick on a phone opens the sheet at its 46% detent: frame the node above it
        const sheet = innerWidth <= 680 && p?.kind === 'concept' && p.peek ? Math.round(innerHeight * 0.46) : 0
        return { intro: !getState().introMin, pane: !!p, sheet }
      },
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
      onReveal: (ci) => reveal.current(ci),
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
