import type { Concept } from '../data/types'
import { graphRef } from '../graph/types'
import { atlasService } from './atlas'
import { closePane, getState, openConcept, setState, type View } from './store'

/**
 * Hash routes, unchanged from v1 so old links keep working:
 *   #graph  #table  #read-<chapter>  #c-<concept>
 * GitHub Pages has no SPA fallback, so clean paths are not used.
 */
export type ScrollRequest = { to: 'top' } | { to: 'concept'; slug: string } | { to: 'resume'; chapter: string }

let scrollNonce = 0
function requestScroll(r: ScrollRequest) {
  setState({ scroll: { ...r, n: ++scrollNonce } })
}

function openChapter(i: number) {
  if (getState().chapter !== i) setState({ chapter: i, active: -1 })
}

export function applyRoute() {
  const { data } = atlasService()
  const h = decodeURIComponent(location.hash.slice(1))
  closePane()
  if (h === 'table') {
    setState({ view: 'table' })
    requestScroll({ to: 'top' })
    return
  }
  if (h.startsWith('read-')) {
    const k = data.cats.find((k) => 'read-' + k.slug === h)
    const ch = k ?? data.cats[0]
    openChapter(ch.i)
    setState({ view: 'read' })
    // a chapter opened without a concept hash picks up where the reader left it
    requestScroll({ to: 'resume', chapter: ch.slug })
    return
  }
  if (h.startsWith('c-')) {
    const c = data.bySlug.get(h)
    if (c) {
      openChapter(c.ci)
      setState({ view: 'read' })
      requestScroll({ to: 'concept', slug: c.slug })
      return
    }
  }
  setState({ view: 'graph' })
}

/** Switch view from the switch, dock or keys 1, 2, 3. */
export function go(v: View) {
  const { data } = atlasService()
  if (v === 'read') location.hash = 'read-' + data.cats[getState().chapter ?? 0].slug
  else location.hash = v
}

/** Jump to the graph and bring a concept into view; optionally open its inspector. */
export function showInGraph(c: Concept, { openPane = false, delay = 60 } = {}) {
  location.hash = 'graph'
  setTimeout(() => {
    if (graphRef.current) graphRef.current.show(c)
    else graphRef.pending = c
    if (openPane) openConcept(c, 'graph')
  }, delay)
}

/** Scroll to a concept in the open chapter (navigator pick on the same hash). */
export function scrollToConcept(c: Concept) {
  requestScroll({ to: 'concept', slug: c.slug })
}
