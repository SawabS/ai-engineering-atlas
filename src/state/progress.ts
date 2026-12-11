import { useSyncExternalStore } from 'react'

/**
 * Reading positions per chapter, kept in localStorage (wrapped in try/catch: storage can be blocked).
 * `s` is the section being read and `o` the offset into it in px, so a position survives other widths;
 * `p` is the furthest progress reached (0..1), drawn as a ring in the navigator.
 */
export interface ReadPos {
  s?: string
  o: number
  p: number
}

const KEY = 'atlas-read'
let all: Record<string, ReadPos> = (() => {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) || '{}')
    return v && typeof v === 'object' ? v : {}
  } catch {
    return {}
  }
})()
const listeners = new Set<() => void>()

export const readPos = (chapter: string): ReadPos | undefined => all[chapter]

export function writePos(chapter: string, pos: ReadPos) {
  const prev = all[chapter]
  const next = { ...pos, p: Math.max(prev?.p ?? 0, Math.min(1, Math.max(0, pos.p))) }
  if (prev && prev.s === next.s && Math.abs(prev.o - next.o) < 1 && prev.p === next.p) return
  all = { ...all, [chapter]: next }
  try {
    localStorage.setItem(KEY, JSON.stringify(all))
  } catch {
    /* storage can be blocked or full: positions then last for this visit only */
  }
  listeners.forEach((f) => f())
}

/** Furthest progress per chapter slug, re-rendering when it changes. */
export function useReadProgress(): Record<string, ReadPos> {
  return useSyncExternalStore(
    (f) => {
      listeners.add(f)
      return () => listeners.delete(f)
    },
    () => all,
  )
}
