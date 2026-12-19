import { useEffect, useMemo, useReducer, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from 'react'
import { Icon } from '../components/Icon'
import { loadFavicons } from '../data/load'
import type { Category, Concept } from '../data/types'
import { fetchGraph, fetchPath, graphApi } from '../graph/neo4j'
import {
  PAL,
  RELTYPES,
  SIZES,
  Scene,
  caption,
  captionsFor,
  ident,
  modelFromApi,
  modelFromData,
  type GNode,
  type GRel,
  type Model,
  type Prop,
  type Rect,
} from '../graph/scene'
import { graphRef, type AtlasGraph } from '../graph/types'
import { useAtlas } from '../state/atlas'
import { clearPath, getState, subscribe, openConcept, openHub, openSite, openSource, pickPathEnd, setPathResult, startPath, toast, useUI } from '../state/store'
import s from './GraphView.module.css'

const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(' ')
const cvar = (color: string) => ({ '--c': `var(--${color})` }) as CSSProperties
const phoneLayout = () => innerWidth <= 899 && (innerHeight > innerWidth || innerHeight >= 521)

/** The adapter the router, palette and inspector use (graphRef). */
function adapter(scene: Scene, m: Model): AtlasGraph {
  let byUrl: Map<string, string> | null = null
  return {
    // a getter: the browser-built graph is upgraded in place once Neo4j answers
    get kind() {
      return m.source === 'neo4j' ? 'neo4j' : 'local'
    },
    scene,
    show: (t: Concept | Category) => scene.show('items' in t ? 'k:' + t.slug : t.slug),
    idFor(kind, key) {
      if (kind === 'concept') return key
      if (kind === 'category') return 'k:' + key
      if (kind === 'site') return 'w:' + key
      if (!byUrl) {
        byUrl = new Map()
        for (const N of m.nodes.values()) if (N.labels[0] === 'Source') byUrl.set(String(N.props.url), N.id)
      }
      return byUrl.get(key)
    },
    fit: () => scene.fit(),
    readColors: () => scene.readColors(),
    resize: () => scene.resize(),
    destroy: () => scene.destroy(),
  }
}

/* ---------------------------------------------------------------- sidebar */

function Search({ sc }: { sc: Scene }) {
  const [q, setQ] = useState('')
  const [at, setAt] = useState(0)
  const hits = useMemo(() => (q.trim() ? sc.search(q.trim()) : []), [q, sc])
  const pick = (N: GNode) => {
    const p = getState().path
    if (p?.status === 'pick') {
      if (N.id !== p.from) pickPathEnd(N.id)
    } else sc.show(N.id)
    setQ('')
    sc.highlight('')
  }
  const key = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault()
      setAt((a) => (hits.length ? (a + (e.key === 'ArrowDown' ? 1 : -1) + hits.length) % hits.length : 0))
    } else if (e.key === 'Enter' && hits[at]) pick(hits[at])
    else if (e.key === 'Escape' && q) {
      e.stopPropagation()
      setQ('')
      sc.highlight('')
    }
  }
  return (
    <div className={s.search} role="search">
      <label className={s.sfield}>
        <Icon name="search" />
        <input
          id="gsearch"
          type="search"
          value={q}
          placeholder="Search nodes"
          aria-label="Search nodes"
          autoComplete="off"
          aria-controls="gsugg"
          aria-activedescendant={hits[at] ? 'gopt' + at : undefined}
          onChange={(e) => {
            setQ(e.target.value)
            setAt(0)
            sc.highlight(e.target.value.trim())
          }}
          onKeyDown={key}
        />
      </label>
      <div className={s.sugg} id="gsugg" role="listbox" aria-label="Matching nodes">
        {hits.map((N, i) => (
          <button
            key={N.id}
            id={'gopt' + i}
            className={s.opt}
            type="button"
            role="option"
            aria-selected={i === at}
            onClick={() => pick(N)}
            onPointerEnter={() => setAt(i)}
          >
            <span dangerouslySetInnerHTML={{ __html: sc.avatar(N, 30) }} />
            <span>
              <b>{caption(N)}</b>
              <small>{N.labels.join(' · ')}</small>
            </span>
            <small>{sc.ids.has(N.id) ? 'on canvas' : 'add'}</small>
          </button>
        ))}
      </div>
    </div>
  )
}

type Styling = { kind: 'node' | 'rel'; name: string } | null

function Styler({ sc, st }: { sc: Scene; st: NonNullable<Styling> }) {
  const style = st.kind === 'node' ? sc.ST.node[st.name] : sc.ST.rel[st.name]
  if (!style) return null
  const hidden = sc.HIDE[st.kind].has(st.name)
  const label = st.kind === 'node' ? ':' + st.name : '[:' + st.name + ']'
  return (
    <div className={s.styler} id="gstyler" role="group" aria-label={`Style ${label}`}>
      <div className={s.row2}>
        <span>Colour</span>
        {PAL.map((c) => (
          <button
            key={c}
            type="button"
            className={s.sw}
            style={cvar(c)}
            aria-label={`Colour ${c}`}
            aria-pressed={style.color === c}
            onClick={() => sc.style(st.kind, st.name, { color: c })}
          />
        ))}
      </div>
      <div className={s.row2}>
        <span>{st.kind === 'node' ? 'Size' : 'Width'}</span>
        {(st.kind === 'node' ? SIZES : [1, 2, 3, 4]).map((v, i) => {
          const cur = st.kind === 'node' ? (style as { size: number }).size : (style as { width: number }).width
          const d = st.kind === 'node' ? 8 + i * 3 : 4 + i * 3
          return (
            <button
              key={v}
              type="button"
              className={s.sz}
              style={{ width: d, height: d }}
              aria-label={`${st.kind === 'node' ? 'Size' : 'Width'} ${v}`}
              aria-pressed={cur === v}
              onClick={() => sc.style(st.kind, st.name, st.kind === 'node' ? { size: v } : { width: v })}
            />
          )
        })}
      </div>
      <div className={s.row2}>
        <span>Caption</span>
        {captionsFor(st.kind, st.name).map((c) => (
          <button key={c} type="button" className={s.cap} aria-pressed={style.caption === c} onClick={() => sc.style(st.kind, st.name, { caption: c })}>
            {c === 'none' || c === 'type' ? c : '{' + c + '}'}
          </button>
        ))}
      </div>
      <div className={s.row2}>
        <button type="button" className={s.cap} aria-pressed={hidden} onClick={() => sc.style(st.kind, st.name, 'hide')}>
          {hidden ? 'Show' : 'Hide'} {label}
        </button>
        <button type="button" className={s.cap} onClick={() => sc.style(st.kind, st.name, 'reset')}>
          Reset
        </button>
      </div>
    </div>
  )
}

function Overview({ sc, cats }: { sc: Scene; cats: Category[] }) {
  const [st, setSt] = useState<Styling>(null)
  const { nodes, rels, nc, rc } = sc.counts
  const order = ['Category', ...cats.map((k) => ident(k.name)), 'Concept', 'Source', 'Website'].filter((l) => nc.has(l))
  const types = RELTYPES.filter((t) => rc.has(t))
  const open = (kind: 'node' | 'rel', name: string) => setSt(st?.kind === kind && st.name === name ? null : { kind, name })
  const reveal = (kind: 'node' | 'rel') => {
    for (const n of [...sc.HIDE[kind]]) sc.style(kind, n, 'hide')
  }
  return (
    <>
      <section aria-labelledby="ghLabels">
        <h2 className={s.sh} id="ghLabels">
          Node labels
        </h2>
        <div className={s.ovw} id="gLabels">
          <button type="button" className={cx(s.lab, s.all)} onClick={() => reveal('node')}>
            * ({nodes})
          </button>
          {order.map((l) => (
            <button
              key={l}
              type="button"
              className={s.lab}
              style={cvar(sc.ST.node[l]?.color ?? 'n12')}
              aria-expanded={st?.kind === 'node' && st.name === l}
              aria-pressed={!sc.HIDE.node.has(l)}
              onClick={() => open('node', l)}
            >
              {l} ({nc.get(l)})
            </button>
          ))}
        </div>
        {st?.kind === 'node' && <Styler sc={sc} st={st} />}
      </section>
      <section aria-labelledby="ghTypes">
        <h2 className={s.sh} id="ghTypes">
          Relationship types
        </h2>
        <div className={s.ovw} id="gTypes">
          <button type="button" className={cx(s.lab, s.rel, s.all)} onClick={() => reveal('rel')}>
            * ({rels})
          </button>
          {types.map((t) => (
            <button
              key={t}
              type="button"
              className={cx(s.lab, s.rel)}
              style={cvar(sc.ST.rel[t].color)}
              aria-expanded={st?.kind === 'rel' && st.name === t}
              aria-pressed={!sc.HIDE.rel.has(t)}
              onClick={() => open('rel', t)}
            >
              {t} ({rc.get(t)})
            </button>
          ))}
        </div>
        {st?.kind === 'rel' && <Styler sc={sc} st={st} />}
      </section>
      <p className={s.status} id="gstatus" role="status">
        Displaying {nodes} {nodes === 1 ? 'node' : 'nodes'}, {rels} {rels === 1 ? 'relationship' : 'relationships'}.
      </p>
    </>
  )
}

function Sidebar({ sc, cats, kind, at }: { sc: Scene; cats: Category[]; kind: 'neo4j' | 'local'; at?: string }) {
  const [det, setDet] = useState<'peek' | 'full'>('peek')
  const drag = useRef<{ y: number; moved: boolean } | null>(null)
  const { nodes, rels } = sc.counts
  const down = (e: PointerEvent) => {
    drag.current = { y: e.clientY, moved: false }
    ;(e.target as HTMLElement).setPointerCapture?.(e.pointerId)
  }
  const up = (e: PointerEvent) => {
    const d = drag.current
    drag.current = null
    if (!d) return
    const dy = e.clientY - d.y
    if (Math.abs(dy) > 24) setDet(dy < 0 ? 'full' : 'peek')
    else setDet(det === 'full' ? 'peek' : 'full')
  }
  return (
    <aside className={cx(s.side, 'glass thick')} id="gside" aria-label="Graph queries" data-detent={det}>
      <button
        className={s.grab}
        type="button"
        aria-label={det === 'full' ? 'Collapse the query panel' : 'Expand the query panel'}
        aria-expanded={det === 'full'}
        onPointerDown={down}
        onPointerUp={up}
        onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), setDet(det === 'full' ? 'peek' : 'full'))}
      >
        <i />
      </button>
      <div className={s.scroll}>
        <Search sc={sc} />
        <div className={s.sum}>
          <div className={s.hero}>
            <b id="gcount">{nodes}</b>
            <span>nodes on the canvas</span>
          </div>
          <div className={s.r}>
            <b>Relationships</b>
            <span>{rels}</span>
          </div>
          <div className={s.r}>
            <b>Database</b>
            <span id="gsource">{kind === 'neo4j' ? 'Neo4j AuraDB, live' : 'Built in the browser from data/'}</span>
          </div>
          {at && (
            <div className={s.r}>
              <b>Loaded</b>
              <span>{new Date(at).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' })}</span>
            </div>
          )}
        </div>
        <section aria-labelledby="ghQueries">
          <h2 className={s.sh} id="ghQueries">
            Saved queries
          </h2>
          <div className={s.qlist} id="gqueries">
            {sc.queries.map((q) => (
              <button
                key={q.k}
                type="button"
                className={s.q}
                data-q={q.k}
                aria-current={sc.query === q.k}
                onClick={() => {
                  sc.runQuery(q.k)
                  clearPath()
                  if (phoneLayout()) setDet('peek')
                }}
              >
                <b>
                  {q.t}
                  <span>{q.k === sc.query ? nodes : q.ids().length}</span>
                </b>
                <code>{q.c}</code>
              </button>
            ))}
          </div>
        </section>
        <Overview sc={sc} cats={cats} />
        <p className={s.sfoot}>Drag a node to pin it, double-click to expand it, right-click for more. Ctrl+Z undoes.</p>
      </div>
    </aside>
  )
}

/* ---------------------------------------------------------------- properties */

function Row({ k, v }: { k: string; v: Prop }) {
  const str = String(v)
  const url = k === 'url' && /^https?:\/\//.test(str)
  return (
    <>
      <dt>{k}</dt>
      <dd>
        {url ? (
          <a href={str} target="_blank" rel="noopener noreferrer">
            {str}
          </a>
        ) : (
          <span>{str}</span>
        )}
        <button
          type="button"
          className={s.cp}
          aria-label={`Copy ${k}`}
          onClick={() => {
            navigator.clipboard?.writeText(str).then(
              () => toast(`Copied ${k}`),
              () => toast('Copying is blocked here'),
            )
          }}
        >
          Copy
        </button>
      </dd>
    </>
  )
}

function readNode(N: GNode) {
  if (N.c) openConcept(N.c, 'graph')
  else if (N.k) openHub(N.k)
  else if (N.labels[0] === 'Source') openSource(String(N.props.url))
  else openSite(String(N.props.host))
}

function Props({ sc }: { sc: Scene }) {
  const sel = [...sc.sel].map((id) => sc.model.nodes.get(id)!).filter(Boolean)
  const r: GRel | null = sc.selRel
  if (!sel.length && !r) return null
  const close = () => sc.select(null)
  const head = (t: string) => (
    <div className={s.ihd}>
      <h2 id="gpropsT">{t}</h2>
      <button className="btn" type="button" aria-label="Close properties" onClick={close}>
        <Icon name="close" />
      </button>
    </div>
  )
  const labs = (labels: string[], rel = false) => (
    <div className={s.labs}>
      {labels.map((l) => (
        <span key={l} className={cx(s.lab, rel && s.rel)} style={cvar(rel ? sc.ST.rel[l]?.color ?? 'n12' : sc.ST.node[l]?.color ?? 'n12')}>
          {l}
        </span>
      ))}
    </div>
  )
  let body
  if (r) {
    const A = sc.model.nodes.get(r.a)!
    const B = sc.model.nodes.get(r.b)!
    body = (
      <>
        {head('Relationship properties')}
        <div className={s.ibody}>
          {labs([r.type], true)}
          <dl className={s.props}>
            <Row k="<type>" v={r.type} />
            <Row k="from" v={caption(A)} />
            <Row k="to" v={caption(B)} />
            {Object.entries(r.props).map(([k, v]) => (
              <Row key={k} k={k} v={v} />
            ))}
          </dl>
          <div className={s.iacts}>
            <button className="btn" type="button" onClick={() => sc.show(A.id)}>
              Start node
            </button>
            <button className="btn" type="button" onClick={() => sc.show(B.id)}>
              End node
            </button>
          </div>
        </div>
      </>
    )
  } else if (sel.length > 1) {
    body = (
      <>
        {head(`${sel.length} nodes selected`)}
        <div className={s.ibody}>
          <ul className={s.multi}>
            {sel.slice(0, 40).map((N) => (
              <li key={N.id}>
                <button type="button" className={s.link} onClick={() => sc.select(N.id)}>
                  {caption(N)}
                </button>
              </li>
            ))}
          </ul>
          <div className={s.iacts}>
            <button className="btn" type="button" onClick={() => sel.forEach((N) => sc.expand(N.id))}>
              Expand all
            </button>
            <button className="btn" type="button" onClick={() => sc.dismiss(sel.map((N) => N.id))}>
              Dismiss all
            </button>
          </div>
        </div>
      </>
    )
  } else {
    const N = sel[0]
    const onCanvas = sc.ids.has(N.id)
    const exp = sc.expanded.has(N.id)
    const nb = sc.model.adj.get(N.id)!.length
    body = (
      <>
        {head('Node properties')}
        <div className={s.ibody}>
          <div className={s.ihero}>
            <span dangerouslySetInnerHTML={{ __html: sc.avatar(N, 64) }} />
            <div>
              <h3 id="gpropsName">{caption(N)}</h3>
              {labs(N.labels)}
            </div>
          </div>
          <dl className={s.props} id="gpropsTable">
            <Row k="<id>" v={N.id} />
            {Object.entries(N.props).map(([k, v]) => (
              <Row key={k} k={k} v={v} />
            ))}
            <Row k="relationships" v={nb} />
          </dl>
          <div className={s.iacts}>
            {onCanvas ? (
              <>
                <button className="btn" type="button" id="gExpand" onClick={() => sc.toggleExpand(N.id)}>
                  {exp ? 'Collapse' : 'Expand'}
                </button>
                <button className="btn" type="button" id="gPin" onClick={() => sc.pinToggle(N.id)}>
                  {sc.pinned(N.id) ? 'Unpin' : 'Pin'}
                </button>
                <button className="btn" type="button" onClick={() => sc.focusOn(N)}>
                  Focus
                </button>
                <button className="btn" type="button" id="gDismiss" onClick={() => sc.dismiss([N.id])}>
                  Dismiss
                </button>
              </>
            ) : (
              <button className="btn" type="button" onClick={() => sc.show(N.id)}>
                Show in graph
              </button>
            )}
            <button className="btn" type="button" id="gPath" onClick={() => startPath(N.id)}>
              <Icon name="route" />
              Shortest path
            </button>
            <button className="btn" type="button" id="gRead" onClick={() => readNode(N)}>
              <Icon name={N.c || N.k ? 'book' : 'link'} />
              {N.c ? 'Read the concept' : N.k ? 'Read the chapter' : N.labels[0] === 'Source' ? 'Source details' : 'Website details'}
            </button>
          </div>
        </div>
      </>
    )
  }
  return (
    <section className={cx(s.insp, 'glass thick')} id="gprops" aria-labelledby="gpropsT">
      {body}
    </section>
  )
}

/* ---------------------------------------------------------------- shortest path */

function PathChip({ sc, id }: { sc: Scene; id: string }) {
  const N = sc.model.nodes.get(id)
  if (!N) return null
  return (
    <button className={s.lab} type="button" style={cvar(sc.nst(N).color)} title={':' + N.labels.join(':')} onClick={() => sc.show(id)}>
      {caption(N)}
    </button>
  )
}

function PathCard({ sc }: { sc: Scene }) {
  const path = useUI((st) => st.path)
  if (!path) return null
  const hops = (path.nodes?.length ?? 1) - 1
  return (
    <section id="pathCard" className={cx(s.path, 'glass thick')} aria-label="Shortest path" aria-live="polite">
      <div className={s.pathHead}>
        <p className="eyebrow">Shortest path</p>
        {path.status === 'done' && (
          <span className="note" id="pathMeta">
            {hops} {hops === 1 ? 'step' : 'steps'} · {path.via === 'browser' ? 'found in the browser' : 'Neo4j shortestPath'}
          </span>
        )}
        <button className={cx('btn', s.pathX)} type="button" id="pathClose" aria-label="Close path" onClick={() => clearPath()}>
          <Icon name="close" />
        </button>
      </div>
      {path.status === 'pick' && (
        <div className={s.pathMsg}>
          <span>From</span>
          <PathChip sc={sc} id={path.from} />
          <span>to a node you click, or one you search for.</span>
        </div>
      )}
      {path.status === 'loading' && <p className={s.pathMsg}>Finding the shortest path</p>}
      {path.status === 'none' && (
        <div className={s.pathMsg}>
          <span>No path within 10 steps between</span>
          <PathChip sc={sc} id={path.from} />
          <span>and</span>
          {path.to && <PathChip sc={sc} id={path.to} />}
        </div>
      )}
      {path.status === 'done' && path.nodes && path.types && (
        <ol className={s.pathList} id="pathList">
          {path.nodes.map((id, i) => (
            <li key={id}>
              {i > 0 && <span className={s.relType}>{path.types![i - 1]}</span>}
              <PathChip sc={sc} id={id} />
            </li>
          ))}
        </ol>
      )}
    </section>
  )
}

/* ---------------------------------------------------------------- the view */

export function GraphView() {
  const { data } = useAtlas()
  const view = useUI((st) => st.view)
  const pane = useUI((st) => st.pane)
  const path = useUI((st) => st.path)
  const cv = useRef<HTMLCanvasElement>(null)
  const pop = useRef<HTMLDivElement>(null)
  const menu = useRef<HTMLDivElement>(null)
  const zRead = useRef<HTMLButtonElement>(null)
  const [g, setG] = useState<AtlasGraph | null>(null)
  const [, bump] = useReducer((n: number) => n + 1, 0)
  const sc = g?.scene ?? null

  useEffect(() => {
    const canvas = cv.current
    if (!canvas || !pop.current || !menu.current) return
    let x: AtlasGraph | null = null
    let dead = false
    const free = (): Rect => {
      const r = (id: string) => {
        const el = document.getElementById(id)
        return el && !el.hidden && el.offsetParent !== null ? el.getBoundingClientRect() : null
      }
      const side = r('gside')
      const props = r('gprops') ?? r('pane')
      const top = (document.querySelector('header')?.getBoundingClientRect().bottom ?? 60) + 8
      const card = r('pathCard')
      const F = { x0: 8, y0: Math.max(top, card ? card.bottom + 8 : 0), x1: innerWidth - 8, y1: innerHeight - 8 }
      if (phoneLayout()) {
        if (side) F.y1 = Math.min(F.y1, side.top - 8)
        if (props) F.y1 = Math.min(F.y1, props.top - 8)
      } else {
        if (side) F.x0 = side.right + 12
        if (props) F.x1 = props.left - 12
        F.y1 -= 56
      }
      if (F.y1 - F.y0 < 120) F.y1 = F.y0 + 120
      return F
    }
    const mount = (m: Model) => {
      if (dead) return
      const scene = new Scene(canvas, pop.current!, menu.current!, m, data, {
        isActive: () => getState().view === 'graph',
        free,
        change: bump,
        toast,
        pick: (id) => {
          const p = getState().path
          if (p?.status !== 'pick') return false
          if (id !== p.from) pickPathEnd(id)
          return true
        },
        pathFrom: (id) => startPath(id),
        open: readNode,
      })
      x = adapter(scene, m)
      graphRef.current = x
      const w = window as unknown as { __atlas?: Record<string, unknown> }
      w.__atlas = { ...w.__atlas, Graph: scene }
      scene.onZoom = (k) => {
        if (zRead.current) zRead.current.textContent = Math.round(k * 100) + '%'
      }
      scene.readColors()
      scene.runQuery('all', false)
      loadFavicons().then((f) => !dead && scene.setFavicons(f))
      setG(x)
      if (graphRef.pending) {
        const p = graphRef.pending
        graphRef.pending = undefined
        setTimeout(() => x?.show(p), 700)
      }
    }
    // The graph built in the browser from data/ is the same graph Neo4j serves, so it goes on screen at once;
    // nobody waits on the network. When Neo4j answers, its properties replace the local ones in place (the
    // layout and camera stay put); only if Neo4j holds different nodes is the scene rebuilt from its answer.
    const local = modelFromData(data)
    mount(local)
    const base = graphApi()
    if (base)
      fetchGraph(base)
        .then((api) => {
          if (dead || !x) return
          const m = modelFromApi(data, api)
          const same = m.nodes.size === local.nodes.size && m.rels.length === local.rels.length && [...m.nodes.keys()].every((id) => local.nodes.has(id))
          if (same) {
            for (const [id, N] of m.nodes) Object.assign(local.nodes.get(id)!.props, N.props)
            local.source = 'neo4j'
            local.at = m.at
            bump()
          } else {
            x.destroy()
            mount(m)
          }
        })
        .catch((e: unknown) => {
          // the local graph is already showing; the sidebar says where it came from
          if (!dead) console.warn('Neo4j graph unavailable:', e instanceof Error ? e.message : e)
        })
    const rs = () => x?.resize()
    addEventListener('resize', rs)
    const esc = (e: globalThis.KeyboardEvent) => {
      if (e.key === 'Escape' && getState().view === 'graph' && getState().path) clearPath()
    }
    addEventListener('keydown', esc)
    return () => {
      dead = true
      removeEventListener('resize', rs)
      removeEventListener('keydown', esc)
      x?.destroy()
      if (graphRef.current === x) graphRef.current = null
    }
  }, [data])

  // with reduced motion the layout is done before the panels render: fit again once they are on screen
  useEffect(() => {
    if (g?.scene.settled) requestAnimationFrame(() => g.fit())
  }, [g])
  // a theme or mode switch changes every colour the canvas reads; it redraws in the frame after the page
  // has painted the new theme, and the React tree around it does not re-render at all
  useEffect(() => {
    if (!g) return
    let last = getState().theme + getState().mode
    let raf = 0
    const un = subscribe(() => {
      const now = getState().theme + getState().mode
      if (now === last) return
      last = now
      cancelAnimationFrame(raf)
      raf = requestAnimationFrame(() => g.readColors())
    })
    return () => {
      un()
      cancelAnimationFrame(raf)
    }
  }, [g])
  useEffect(() => {
    if (view === 'graph') g?.resize()
    else sc?.hidePop()
  }, [g, sc, view])

  // shortest path: Neo4j answers through the graph API; the browser searches the same graph when it cannot
  useEffect(() => {
    if (!g || !path) return
    const sc = g.scene
    if (path.status === 'loading' && path.to) {
      const { from, to } = path
      let live = true
      const local = () => {
        const nodes = sc.localPath(from, to) ?? []
        const types = nodes.slice(1).map((id, i) => sc.model.adj.get(nodes[i])!.find((r) => r.a === id || r.b === id)!.type) as never[]
        return { nodes, types, via: 'browser' as const }
      }
      const ask =
        g.kind === 'neo4j'
          ? fetchPath(from, to).then((r) => {
              if (!Array.isArray(r.nodes) || !Array.isArray(r.types)) throw new Error('unexpected path payload')
              return { nodes: r.nodes, types: r.types, via: 'neo4j' as const }
            })
          : Promise.reject(new Error('local'))
      ask
        .catch(local)
        .then((r) => live && setPathResult({ from, to, ...r, status: r.nodes.length > 1 ? 'done' : 'none' }))
      return () => {
        live = false
      }
    }
    if (path.status === 'done' && path.nodes && path.types) {
      const name = (id: string) => (sc.model.nodes.get(id) ? caption(sc.model.nodes.get(id)!) : id)
      sc.showPath(path.nodes, 'MATCH p = shortestPath((a)-[*..10]-(b)) RETURN p', `${name(path.nodes[0])} to ${name(path.nodes[path.nodes.length - 1])}`)
    }
  }, [g, path])

  // a click picks the destination while a path is being started: the selection clears so the canvas is free
  useEffect(() => {
    if (path?.status === 'pick') sc?.select(null)
  }, [path?.status, sc])

  const showProps = !!sc && !pane && (sc.sel.size > 0 || !!sc.selRel)

  return (
    <section id="v-graph" className={s.view} aria-label="Graph" hidden={view !== 'graph'}>
      <canvas
        ref={cv}
        id="gcv"
        className={s.cv}
        tabIndex={0}
        role="img"
        aria-label={`Neo4j-style graph of ${data.concepts.length} AI engineering concepts, their ${data.cats.length} chapters, the pages they cite and the websites those pages are on. Use the Table view for an accessible list of every concept.`}
      />
      {sc && <Sidebar sc={sc} cats={data.cats} kind={g!.kind} at={sc.model.at} />}
      {sc && showProps && <Props sc={sc} />}
      {sc && path && <PathCard sc={sc} />}
      <div className={cx(s.tb, 'glass thick', showProps && s.withProps)} id="gtools" role="toolbar" aria-label="Graph tools">
        <button className="btn" type="button" id="gUndo" aria-label="Undo" disabled={!sc?.canUndo} onClick={() => sc?.undo()}>
          <Icon name="undo" />
        </button>
        <span className={s.gsep} />
        <button className="btn" type="button" id="zOut" aria-label="Zoom out" onClick={() => sc?.zoomStep('out')}>
          <Icon name="minus" />
        </button>
        <button className={cx('btn', s.zpct)} type="button" id="zRead" ref={zRead} title="Reset zoom to 100%" onClick={() => sc?.zoomStep('100')}>
          100%
        </button>
        <button className="btn" type="button" id="zIn" aria-label="Zoom in" onClick={() => sc?.zoomStep('in')}>
          <Icon name="plus" />
        </button>
        <span className={s.gsep} />
        <button className="btn" type="button" id="zFit" aria-label="Fit graph to screen" onClick={() => sc?.fit()}>
          <Icon name="fit" />
        </button>
      </div>
      <div ref={pop} className={cx(s.pop, 'glass thick')} id="gpop" aria-hidden="true" />
      <div ref={menu} className={cx(s.ctx, 'glass thick')} id="gmenu" role="menu" aria-label="Graph actions" />
    </section>
  )
}
