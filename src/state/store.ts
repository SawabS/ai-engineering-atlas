import { useSyncExternalStore } from 'react'
import type { Category, Concept } from '../data/types'
import { applyTheme, readTheme, type Mode, type ThemeId } from './theme'

export type View = 'graph' | 'table' | 'read'
export type { Mode, ThemeId } from './theme'
export type NavTab = 'page' | 'chap'

export type PaneState =
  /** peek: opened from search over the graph; the phone sheet stops at its lower detent so the flight shows */
  | { kind: 'concept'; c: Concept; from: View; peek?: boolean }
  | { kind: 'hub'; k: Category }
  /** a source page node (Neo4j graph) */
  | { kind: 'source'; url: string }
  /** a website node (Neo4j graph) */
  | { kind: 'site'; host: string }
  | null

/** Shortest path in the Neo4j graph: pick a start, pick a destination, then the result. */
export interface PathState {
  from: string
  to?: string
  status: 'pick' | 'loading' | 'done' | 'none'
  nodes?: string[]
  types?: string[]
  /** "browser" when Neo4j could not be reached and the path was found locally */
  via?: 'neo4j' | 'browser'
}

export interface UIState {
  view: View
  /** chapter open in the reader (kept when leaving the reader) */
  chapter: number | null
  /** index of the section being read, -1 for the chapter hero */
  active: number
  pane: PaneState
  path: PathState | null
  palette: { open: boolean; tab: NavTab; focus?: boolean; nonce: number }
  aboutOpen: boolean
  moreOpen: boolean
  /** the theme menu in the top bar */
  themeOpen: boolean
  theme: ThemeId
  mode: Mode
  introMin: boolean
  /** reading settings: chapter sidebar shown, text width, focus reading (the last is not remembered) */
  reading: Reading
  /** the reading settings menu in the top bar */
  readOpen: boolean
  toasts: { id: number; text: string }[]
  /** scroll the document after the next render (route changes); `resume` restores the chapter's last position */
  scroll: ({ to: 'top' } | { to: 'concept'; slug: string } | { to: 'resume'; chapter: string }) & { n: number } | null
}

export interface Reading {
  side: boolean
  width: 'centre' | 'full'
  focus: boolean
}
const READ_KEY = 'atlas-reading'
const readReading = (): Reading => {
  try {
    const r = JSON.parse(localStorage.getItem(READ_KEY) || '{}') as Partial<Reading>
    return { side: r.side !== false, width: r.width === 'full' ? 'full' : 'centre', focus: false }
  } catch {
    return { side: true, width: 'centre', focus: false }
  }
}
/** Reflects the reading settings on <html> so CSS can lay the reader out. */
function applyReading(r: Reading) {
  const h = document.documentElement
  h.toggleAttribute('data-noside', !r.side)
  h.dataset.width = r.width
  h.toggleAttribute('data-focus', r.focus)
}

const readIntro = () => {
  try {
    return localStorage.getItem('atlas-intro') === 'min' || innerWidth <= 860
  } catch {
    return innerWidth <= 860
  }
}

let state: UIState = {
  view: 'graph',
  chapter: null,
  active: -1,
  pane: null,
  path: null,
  palette: { open: false, tab: 'chap', nonce: 0 },
  aboutOpen: false,
  moreOpen: false,
  themeOpen: false,
  ...readTheme(),
  introMin: readIntro(),
  reading: readReading(),
  readOpen: false,
  toasts: [],
  scroll: null,
}
const listeners = new Set<() => void>()

export const getState = () => state
export function setState(patch: Partial<UIState> | ((s: UIState) => Partial<UIState>)) {
  const p = typeof patch === 'function' ? patch(state) : patch
  let changed = false
  for (const k in p) if ((p as Record<string, unknown>)[k] !== (state as unknown as Record<string, unknown>)[k]) changed = true
  if (!changed) return
  state = { ...state, ...p }
  listeners.forEach((f) => f())
}
export function subscribe(f: () => void) {
  listeners.add(f)
  return () => {
    listeners.delete(f)
  }
}
export function useUI<T>(select: (s: UIState) => T): T {
  return useSyncExternalStore(subscribe, () => select(state))
}

/* ---------- actions ---------- */

let toastId = 0
export function toast(text: string, ms = 3200) {
  const id = ++toastId
  setState((s) => ({ toasts: [...s.toasts, { id, text }] }))
  setTimeout(() => setState((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })), ms)
}

export function openConcept(c: Concept, from?: View, peek = false) {
  setState((s) => ({
    pane: { kind: 'concept', c, from: from ?? (s.pane?.kind === 'concept' ? s.pane.from : s.view), ...(peek && { peek }) },
  }))
}
export function openHub(k: Category) {
  setState({ pane: { kind: 'hub', k } })
}
export function openSource(url: string) {
  setState({ pane: { kind: 'source', url } })
}
export function openSite(host: string) {
  setState({ pane: { kind: 'site', host } })
}
/** Start a path at a node key; the inspector closes so the graph is free to pick from. */
export function startPath(from: string) {
  setState({ path: { from, status: 'pick' }, pane: null })
}
export function pickPathEnd(to: string) {
  setState((s) => (s.path && to !== s.path.from ? { path: { from: s.path.from, to, status: 'loading' } } : {}))
}
export function setPathResult(r: Omit<PathState, 'status'> & { status: 'done' | 'none' }) {
  setState((s) => (s.path?.from === r.from && s.path.to === r.to ? { path: r } : {}))
}
export function clearPath() {
  setState({ path: null })
}
export function closePane() {
  setState({ pane: null })
}

export function openPalette(o: { tab?: NavTab; focus?: boolean } = {}) {
  setState((s) => ({
    palette: { open: true, tab: o.tab ?? (s.view === 'read' ? 'page' : 'chap'), focus: o.focus, nonce: s.palette.nonce + 1 },
  }))
}
export function closePalette() {
  setState((s) => ({ palette: { ...s.palette, open: false } }))
}

/** Change the theme family, the mode, or both; the other keeps its current value. */
export function setTheme(next: { theme?: ThemeId; mode?: Mode }) {
  const theme = next.theme ?? state.theme
  const mode = next.mode ?? state.mode
  applyTheme(theme, mode)
  setState({ theme, mode })
}

export function setIntroMin(min: boolean) {
  try {
    localStorage.setItem('atlas-intro', min ? 'min' : '')
  } catch {
    /* storage can be blocked */
  }
  setState({ introMin: min })
}

/** Change reading settings; the sidebar and width are remembered, focus lasts until it is turned off. */
export function setReading(next: Partial<Reading>) {
  const reading = { ...state.reading, ...next }
  applyReading(reading)
  try {
    localStorage.setItem(READ_KEY, JSON.stringify({ side: reading.side, width: reading.width }))
  } catch {
    /* storage can be blocked */
  }
  setState({ reading })
}
if (typeof document !== 'undefined') applyReading(state.reading)
