import { useMemo, useState } from 'react'
import { CatPill, FavStack, LevelBadge, Maker, Segmented } from '../components/bits'
import { Icon } from '../components/Icon'
import { kvars } from '../data/model'
import type { Concept, Level } from '../data/types'
import { useAtlas } from '../state/atlas'
import { openConcept, useUI } from '../state/store'
import s from './TableView.module.css'

type SortKey = 'i' | 'name' | 'cat' | 'lvl' | 'src'
const val = (c: Concept, k: SortKey): number | string =>
  k === 'i' ? c.i
  : k === 'name' ? c.name.toLowerCase()
  : k === 'cat' ? c.ci * 1000 + c.i
  : k === 'lvl' ? 'FCA'.indexOf(c.level) * 1000 + c.i
  : c.sources.length

const COLS: [SortKey | null, string][] = [
  ['i', '#'],
  ['name', 'Concept'],
  ['cat', 'Category'],
  ['lvl', 'Level'],
  [null, 'Summary'],
  ['src', 'Sources'],
]

export function TableView() {
  const { data } = useAtlas()
  const { concepts: CON, cats: CATS } = data
  const view = useUI((st) => st.view)
  const [q, setQ] = useState('')
  const [lvl, setLvl] = useState<Level | ''>('')
  const [cats, setCats] = useState<Set<number>>(() => new Set())
  const [sortK, setSortK] = useState<SortKey>('i')
  const [dir, setDir] = useState(1)

  const list = useMemo(() => {
    const t = q.trim().toLowerCase()
    const out = CON.filter(
      (c) =>
        (!lvl || c.level === lvl) &&
        (!cats.size || cats.has(c.ci)) &&
        (!t ||
          c.name.toLowerCase().includes(t) ||
          c.summary.toLowerCase().includes(t) ||
          c.cat.toLowerCase().includes(t) ||
          c.sources.some((x) => x.t.toLowerCase().includes(t) || x.u.toLowerCase().includes(t))),
    )
    out.sort((a, b) => {
      const x = val(a, sortK)
      const y = val(b, sortK)
      return (x < y ? -1 : x > y ? 1 : a.i - b.i) * dir
    })
    return out
  }, [CON, q, lvl, cats, sortK, dir])

  const reset = () => {
    setQ('')
    setLvl('')
    setCats(new Set())
  }
  const sortBy = (k: SortKey) => {
    if (sortK === k) setDir(-dir)
    else {
      setSortK(k)
      setDir(1)
    }
  }

  return (
    <section id="v-table" className={s.view} aria-labelledby="tTitle" hidden={view !== 'table'}>
      <div className={s.thead}>
        <p className="eyebrow">Index</p>
        <h1 className="h1" id="tTitle">
          Every concept. <span className="dim">Sortable and searchable.</span>
        </h1>
        <p className="lead">
          Filter by community or level, sort any column, and open a row to read its explanation and official sources.
        </p>
      </div>
      <div className={`${s.filters} glass thick`}>
        <div className={s.frow}>
          <label className="vh" htmlFor="tq">
            Filter concepts
          </label>
          <input
            className="input"
            id="tq"
            type="search"
            placeholder="Filter by name, summary or source"
            autoComplete="off"
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
          <Segmented<Level | ''>
            id="lvsw"
            className={s.lvsw}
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
        <div className={`chips ${s.cfil}`} id="cfil" role="group" aria-label="Categories">
          {CATS.map((k) => (
            <button
              key={k.slug}
              className="pill"
              type="button"
              style={kvars(k.i)}
              aria-pressed={cats.has(k.i)}
              onClick={() => {
                const n = new Set(cats)
                if (n.has(k.i)) n.delete(k.i)
                else n.add(k.i)
                setCats(n)
              }}
            >
              <i />
              {k.name}
            </button>
          ))}
        </div>
      </div>
      <div className={s.tinfo}>
        <span className="note num" id="tcount" aria-live="polite">
          Showing {list.length} of {CON.length} concepts
        </span>
        <button className="btn soft" type="button" id="treset" onClick={reset}>
          <Icon name="undo" />
          Reset filters
        </button>
      </div>
      <div className={s.twrap}>
        <table className={s.ct} id="ctab">
          <thead>
            <tr>
              {COLS.map(([k, label]) => (
                <th
                  key={label}
                  scope="col"
                  data-k={k ?? undefined}
                  className={k === 'src' ? s.n : undefined}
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
                <td className={`${s.ci} ${s.idx}`}>{c.code}</td>
                <td className={s.cn}>
                  <button className={s.nm} type="button">
                    {c.name}
                  </button>
                </td>
                <td className={s.cc}>
                  <CatPill cat={CATS[c.ci]} />
                </td>
                <td className={s.cl}>
                  <LevelBadge level={c.level} />
                </td>
                <td className={s.cs}>
                  <span className={s.sm}>{c.summary}</span>
                </td>
                <td className={`${s.cf} ${s.n}`}>
                  <span className={s.srcCell}>
                    <FavStack c={c} />
                    <span className="note num">{c.sources.length}</span>
                  </span>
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
        <span>Sources found with Firecrawl web search and checked on 11 December 2026.</span>
      </div>
    </section>
  )
}
