import { useMemo, useState } from 'react'
import { CatPill, FavStack, LevelBadge, Maker, Segmented } from '../components/bits'
import { Icon } from '../components/Icon'
import { kvars } from '../data/model'
import type { Concept, Level } from '../data/types'
import { useAtlas } from '../state/atlas'
import { openConcept, useUI } from '../state/store'
import s from './TableView.module.css'

type SortKey = 'name' | 'year' | 'cat' | 'lvl' | 'src' | 'rel'

/** Undated concepts sort after every dated one, whichever way the column runs. */
const UNDATED = 1e5
const val = (c: Concept, k: SortKey): number | string =>
  k === 'name' ? c.name.toLowerCase()
  : k === 'year' ? (c.intro.year ?? UNDATED) * 1000 + c.i
  : k === 'cat' ? c.ci * 1000 + c.i
  : k === 'lvl' ? 'FCA'.indexOf(c.level) * 1000 + c.i
  : k === 'src' ? c.sources.length
  : c.rel.length

const COLS: [SortKey | null, string, string][] = [
  ['name', 'Concept', s.cn],
  ['year', 'Introduced', s.cy],
  ['cat', 'Chapter', s.cc],
  ['lvl', 'Level', s.cl],
  ['src', 'Sources', `${s.cf} ${s.n}`],
  ['rel', 'Links', `${s.cr} ${s.n}`],
  [null, 'Summary', s.cs],
]

/** Eras for the "Introduced" filter; the 2020s, where most of the field happened, are split finer. */
const ERAS: { id: string; label: string; has: (y: number) => boolean }[] = [
  { id: 'pre90', label: 'Before 1990', has: (y) => y < 1990 },
  { id: '1990s', label: '1990s', has: (y) => y >= 1990 && y < 2000 },
  { id: '2000s', label: '2000s', has: (y) => y >= 2000 && y < 2010 },
  { id: '2010s', label: '2010s', has: (y) => y >= 2010 && y < 2020 },
  { id: '2020-22', label: '2020–22', has: (y) => y >= 2020 && y <= 2022 },
  { id: '2023', label: '2023', has: (y) => y === 2023 },
  { id: '2024', label: '2024', has: (y) => y === 2024 },
  { id: '2025+', label: '2025–26', has: (y) => y >= 2025 },
]

type Src = '' | '3' | '4'
type Rel = '' | '4' | '6' | '8'

const toggle = <T,>(set: Set<T>, v: T) => {
  const n = new Set(set)
  if (n.has(v)) n.delete(v)
  else n.add(v)
  return n
}

export function TableView() {
  const { data } = useAtlas()
  const { concepts: CON, cats: CATS } = data
  const view = useUI((st) => st.view)
  const [q, setQ] = useState('')
  const [lvl, setLvl] = useState<Level | ''>('')
  const [cats, setCats] = useState<Set<number>>(() => new Set())
  const [eras, setEras] = useState<Set<string>>(() => new Set())
  const [src, setSrc] = useState<Src>('')
  const [rel, setRel] = useState<Rel>('')
  const [site, setSite] = useState('')
  const [sortK, setSortK] = useState<SortKey>('year')
  const [dir, setDir] = useState(1)
  // the filter panel starts open where there is room for it
  const [open, setOpen] = useState(() => typeof matchMedia === 'undefined' || matchMedia('(min-width: 761px)').matches)

  // every website the sources are on, busiest first
  const sites = useMemo(() => {
    const n = new Map<string, number>()
    for (const c of CON) for (const h of c.hosts) n.set(h, (n.get(h) ?? 0) + 1)
    return [...n].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
  }, [CON])
  const eraCount = useMemo(() => ERAS.map((e) => CON.filter((c) => c.intro.year != null && e.has(c.intro.year)).length), [CON])

  const list = useMemo(() => {
    const t = q.trim().toLowerCase()
    const er = ERAS.filter((e) => eras.has(e.id))
    const out = CON.filter(
      (c) =>
        (!lvl || c.level === lvl) &&
        (!cats.size || cats.has(c.ci)) &&
        (!er.length || (c.intro.year != null && er.some((e) => e.has(c.intro.year!)))) &&
        (!src || c.sources.length === +src) &&
        (!rel || c.rel.length >= +rel) &&
        (!site || c.hosts.includes(site)) &&
        (!t ||
          c.name.toLowerCase().includes(t) ||
          c.summary.toLowerCase().includes(t) ||
          c.cat.toLowerCase().includes(t) ||
          (c.intro.what ?? '').toLowerCase().includes(t) ||
          String(c.intro.year ?? '').includes(t) ||
          c.sources.some((x) => x.t.toLowerCase().includes(t) || x.u.toLowerCase().includes(t))),
    )
    out.sort((a, b) => {
      const x = val(a, sortK)
      const y = val(b, sortK)
      // undated rows stay last in both directions
      if (sortK === 'year' && (a.intro.year == null) !== (b.intro.year == null)) return a.intro.year == null ? 1 : -1
      return (x < y ? -1 : x > y ? 1 : a.i - b.i) * dir
    })
    return out
  }, [CON, q, lvl, cats, eras, src, rel, site, sortK, dir])

  const active = (lvl ? 1 : 0) + cats.size + eras.size + (src ? 1 : 0) + (rel ? 1 : 0) + (site ? 1 : 0)
  const reset = () => {
    setQ('')
    setLvl('')
    setCats(new Set())
    setEras(new Set())
    setSrc('')
    setRel('')
    setSite('')
  }
  const sortBy = (k: SortKey) => {
    if (sortK === k) setDir(-dir)
    else {
      setSortK(k)
      setDir(k === 'src' || k === 'rel' ? -1 : 1)
    }
  }

  return (
    <section id="v-table" className={s.view} aria-labelledby="tTitle" hidden={view !== 'table'}>
      <div className={s.thead}>
        <p className="eyebrow">Index</p>
        <h1 className="h1" id="tTitle">
          Every concept. <span className="dim">In the order the field met them.</span>
        </h1>
        <p className="lead">
          Sorted by the year each idea first appeared. Filter by era, chapter, level, source website, number of sources or
          connections, sort any column, and open a row for its explanation and sources.
        </p>
      </div>
      <div className={`${s.filters} glass thick`} data-open={open}>
        <div className={s.frow}>
          <label className="vh" htmlFor="tq">
            Filter concepts
          </label>
          <input
            className="input"
            id="tq"
            type="search"
            placeholder="Name, summary, year or source"
            autoComplete="off"
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
          <button
            className={`btn soft ${s.ftoggle}`}
            type="button"
            id="tfilt"
            aria-expanded={open}
            aria-controls="tfpanel"
            onClick={() => setOpen(!open)}
          >
            <Icon name="filter" />
            Filters{active ? <span className={`${s.fcount} num`}>{active}</span> : null}
          </button>
        </div>
        <div className={s.fpanel} id="tfpanel">
          <div className={s.fgroup} role="group" aria-labelledby="eraH">
            <p className={s.fh} id="eraH">
              Introduced
            </p>
            <div className={`chips ${s.chipsrow}`} id="erafil">
              {ERAS.map((e, i) => (
                <button
                  key={e.id}
                  className={`pill ${s.era}`}
                  type="button"
                  data-era={e.id}
                  aria-pressed={eras.has(e.id)}
                  onClick={() => setEras(toggle(eras, e.id))}
                >
                  {e.label}
                  <span className={`${s.pc} num`}>{eraCount[i]}</span>
                </button>
              ))}
            </div>
          </div>
          <div className={s.fgrid}>
            <div className={s.fgroup}>
              <p className={s.fh} id="lvH">
                Level
              </p>
              <Segmented<Level | ''>
                id="lvsw"
                className={s.seg}
                label="Level"
                value={lvl}
                onChange={setLvl}
                options={[
                  { v: '', label: 'All' },
                  { v: 'F', label: 'Foundation' },
                  { v: 'C', label: 'Core' },
                  { v: 'A', label: 'Advanced' },
                ]}
              />
            </div>
            <div className={s.fgroup}>
              <p className={s.fh}>Sources</p>
              <Segmented<Src>
                id="srcsw"
                className={s.seg}
                label="Number of sources"
                value={src}
                onChange={setSrc}
                options={[
                  { v: '', label: 'Any' },
                  { v: '3', label: '3' },
                  { v: '4', label: '4' },
                ]}
              />
            </div>
            <div className={s.fgroup}>
              <p className={s.fh}>Connections</p>
              <Segmented<Rel>
                id="relsw"
                className={s.seg}
                label="Connections to other concepts"
                value={rel}
                onChange={setRel}
                options={[
                  { v: '', label: 'Any' },
                  { v: '4', label: '4+' },
                  { v: '6', label: '6+' },
                  { v: '8', label: '8+' },
                ]}
              />
            </div>
            <div className={s.fgroup}>
              <label className={s.fh} htmlFor="tsite">
                Source website
              </label>
              <select className={`input ${s.select}`} id="tsite" value={site} onChange={(e) => setSite(e.target.value)}>
                <option value="">Any website ({sites.length})</option>
                {sites.map(([h, n]) => (
                  <option key={h} value={h}>
                    {h} ({n})
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div className={s.fgroup} role="group" aria-labelledby="catH">
            <p className={s.fh} id="catH">
              Chapter
            </p>
            <div className={`chips ${s.cfil} ${s.chipsrow}`} id="cfil">
              {CATS.map((k) => (
                <button
                  key={k.slug}
                  className="pill"
                  type="button"
                  style={kvars(k.i)}
                  aria-pressed={cats.has(k.i)}
                  onClick={() => setCats(toggle(cats, k.i))}
                >
                  <i />
                  {k.name}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
      <div className={s.tinfo}>
        <span className="note num" id="tcount" aria-live="polite">
          Showing {list.length} of {CON.length} concepts
        </span>
        <button className="btn soft" type="button" id="treset" onClick={reset} disabled={!active && !q}>
          <Icon name="undo" />
          Reset filters
        </button>
      </div>
      <div className={s.twrap} role="region" aria-label="Concepts table" tabIndex={0}>
        <table className={s.ct} id="ctab">
          <thead>
            <tr>
              {COLS.map(([k, label, cls]) => (
                <th
                  key={label}
                  scope="col"
                  data-k={k ?? undefined}
                  className={cls}
                  aria-sort={k && k === sortK ? (dir > 0 ? 'ascending' : 'descending') : undefined}
                >
                  {k ? (
                    <button type="button" onClick={() => sortBy(k)}>
                      {label}
                    </button>
                  ) : (
                    label
                  )}
                </th>
              ))}
            </tr>
          </thead>
          <tbody id="tbody">
            {list.map((c) => (
              <tr key={c.slug} data-i={c.i} onClick={() => openConcept(c, 'table')}>
                <th scope="row" className={s.cn}>
                  <span className={s.idx}>{c.code}</span>
                  <button className={s.nm} type="button">
                    {c.name}
                  </button>
                </th>
                <td className={s.cy} title={c.intro.what}>
                  {c.intro.year != null ? (
                    <>
                      <span className={`${s.yr} num`}>
                        {c.intro.approx ? 'c. ' : ''}
                        {c.intro.year}
                      </span>
                      <span className={s.ym}>{c.intro.what}</span>
                    </>
                  ) : (
                    <span className={s.ym}>Undated</span>
                  )}
                </td>
                <td className={s.cc}>
                  <CatPill cat={CATS[c.ci]} />
                </td>
                <td className={s.cl}>
                  <LevelBadge level={c.level} />
                </td>
                <td className={`${s.cf} ${s.n}`}>
                  <span className={s.srcCell}>
                    <FavStack c={c} />
                    <span className="note num">{c.sources.length}</span>
                  </span>
                </td>
                <td className={`${s.cr} ${s.n}`}>
                  <span className="note num">{c.rel.length}</span>
                </td>
                <td className={s.cs}>
                  <span className={s.sm}>{c.summary}</span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <div className={s.empty} id="tempty" hidden={list.length > 0}>
          <Icon name="search" />
          <b>No concepts match these filters.</b>
          <button className="btn soft" type="button" id="treset2" onClick={reset}>
            Clear filters
          </button>
        </div>
      </div>
      <div className={s.credit}>
        <Maker />
        <span>
          Sources found with Firecrawl web search and checked on 11 December 2026. Years checked against each page on 20
          December 2026.
        </span>
      </div>
    </section>
  )
}
