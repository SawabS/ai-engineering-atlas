import AxeBuilder from '@axe-core/playwright'
import type { Page } from '@playwright/test'
import { apiPayload } from '../scripts/neo4j/graph.mjs'
import { expect, nodePos, paneOpen, test } from './fixtures'

/**
 * The graph served from Neo4j. The API is mocked with the payload data/ describes; scripts/neo4j/check.mjs
 * proves a real Neo4j returns the same thing.
 */
const API = 'https://graph.atlas.test/api'
const payload = apiPayload()
const counts = { nodes: payload.nodes.length, rels: payload.rels.length }
const byLabel = (l: string) => payload.nodes.filter((n) => n.label === l).length
const byType = (t: string) => payload.rels.filter((r) => r.t === t).length

/** What Neo4j's shortestPath returned for this pair (checked against Aura). */
const PATH = {
  from: 'c-context-rot',
  to: 'c-bm25-keyword-search',
  nodes: ['c-context-rot', 'k:agents', 'c-conversation-history-search', 'c-hybrid-search', 'c-bm25-keyword-search'],
  types: ['PART_OF', 'PART_OF', 'RELATED_TO', 'RELATED_TO'],
}

async function withNeo4j(page: Page, status = 200, pathStatus = 200) {
  await page.addInitScript((api) => {
    try {
      localStorage.setItem('atlas-graph-api', api)
    } catch {
      /* blocked storage */
    }
  }, API)
  await page.route(API + '/path*', (r) =>
    pathStatus === 200
      ? r.fulfill({ json: PATH, headers: { 'access-control-allow-origin': '*' } })
      : r.fulfill({ status: pathStatus, body: '{}', headers: { 'access-control-allow-origin': '*' } }),
  )
  // registered after the fixture's catch-all, so it wins for the API host
  await page.route(API + '/graph', (r) =>
    status === 200 ? r.fulfill({ json: payload, headers: { 'access-control-allow-origin': '*' } }) : r.fulfill({ status, body: '{}' }),
  )
}
type Scene = {
  ids: Set<string>
  settled: boolean
  path: { nodes: string[] } | null
  model: { nodes: Map<string, { props: Record<string, unknown> }> }
  focusOn(n: unknown): void
  show(id: string): void
}
const G = (page: Page) => page.evaluate(() => (window as unknown as { __atlas: { Graph: Scene } }).__atlas.Graph.ids.size)
const settled = (page: Page) =>
  expect.poll(() => page.evaluate(() => (window as unknown as { __atlas?: { Graph?: Scene } }).__atlas?.Graph?.settled), { timeout: 30_000 }).toBe(true)
const pathIds = (page: Page) => page.evaluate(() => (window as unknown as { __atlas: { Graph: Scene } }).__atlas.Graph.path?.nodes ?? null)

/** centre a node at a readable zoom, then click or tap it */
async function hit(page: Page, label: string, touch: boolean) {
  await settled(page)
  await page.evaluate((l) => {
    const g = (window as unknown as { __atlas: { Graph: Scene } }).__atlas.Graph
    g.focusOn([...g.model.nodes.values()].find((n) => n.props.name === l || n.props.title === l || n.props.host === l))
  }, label)
  await page.waitForTimeout(80)
  const [x, y] = await nodePos(page, label)
  if (touch) await page.touchscreen.tap(x, y)
  else await page.mouse.click(x, y)
}
const tapOrClick = (touch: boolean) => (l: import('@playwright/test').Locator) => (touch ? l.tap() : l.click())

test.describe('Neo4j graph', () => {
  test('loads every node and relationship Neo4j returns', async ({ open, page }) => {
    await withNeo4j(page)
    await open('graph')
    await expect(page.locator('#gsource')).toHaveText('Neo4j AuraDB, live')
    await page.locator('#gqueries [data-q=all]').evaluate((b: HTMLElement) => b.click())
    await expect(page.locator('#gcount')).toHaveText(String(counts.nodes))
    await expect(page.locator('#gstatus')).toHaveText(`Displaying ${counts.nodes} nodes, ${counts.rels} relationships.`)
    for (const l of ['Category', 'Concept', 'Source', 'Website']) await expect(page.locator('#gLabels')).toContainText(`${l} (${byLabel(l)})`)
    for (const t of ['PART_OF', 'RELATED_TO', 'CITES', 'HOSTED_ON']) await expect(page.locator('#gTypes')).toContainText(`${t} (${byType(t)})`)
  })

  test('a source page shows its properties and opens its details', async ({ open, page, hasTouch }) => {
    await withNeo4j(page)
    await open('graph')
    const src = payload.nodes.find((n) => n.label === 'Source' && (n.p.cited ?? 0) > 1)!
    await settled(page)
    await page.evaluate((id) => (window as unknown as { __atlas: { Graph: Scene } }).__atlas.Graph.show(id), src.id)
    await expect(page.locator('#gpropsName')).toHaveText(src.p.title!)
    await expect(page.locator('#gpropsTable a')).toHaveAttribute('href', src.p.url!)
    await tapOrClick(hasTouch)(page.locator('#gRead'))
    await expect.poll(() => paneOpen(page)).toBe(true)
  })

  test('pinch zooms on touch', async ({ open, page, hasTouch }) => {
    test.skip(!hasTouch, 'touch only')
    await withNeo4j(page)
    await open('graph')
    await settled(page)
    const z0 = await page.evaluate(() => (window as unknown as { __atlas: { Graph: { cam: { z: number } } } }).__atlas.Graph.cam.z)
    const cdp = await page.context().newCDPSession(page)
    const [cx, cy] = [page.viewportSize()!.width / 2, 260]
    const pts = (d: number) => [{ x: cx - d, y: cy, id: 1 }, { x: cx + d, y: cy, id: 2 }]
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: pts(30) })
    for (let d = 40; d <= 110; d += 10) await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: pts(d) })
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
    await expect
      .poll(() => page.evaluate(() => (window as unknown as { __atlas: { Graph: { cam: { z: number } } } }).__atlas.Graph.cam.z))
      .toBeGreaterThan(z0 * 1.5)
  })

  test('falls back to the graph built in the browser when Neo4j is unreachable', async ({ open, page }) => {
    await withNeo4j(page, 503)
    await open('graph')
    await expect(page.locator('#gsource')).toHaveText('Built in the browser from data/')
    await expect(page.locator('#gqueries [data-q=chapter]')).toHaveAttribute('aria-current', 'true')
    expect(await page.evaluate(() => (window as unknown as { __atlas: { Graph: Scene } }).__atlas.Graph.ids.has('k:rag'))).toBe(true)
  })
})

for (const theme of ['dark', 'light'] as const)
  test.describe(`Neo4j graph accessibility, ${theme}`, () => {
    test.use({ theme })
    test('no axe violations, with the properties panel and a menu open', async ({ open, page, hasTouch }) => {
      await withNeo4j(page)
      await open('graph')
      await hit(page, 'RAG', hasTouch)
      await expect(page.locator('#gprops')).toBeVisible()
      if (page.viewportSize()!.width >= 900) await page.locator('#gLabels button', { hasText: 'RAG (' }).click()
      const r = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze()
      expect(r.violations.map((v) => `${v.id}: ${v.nodes[0]?.target.join(' ')}`)).toEqual([])
    })
  })

test.describe('Neo4j shortest path', () => {
  const begin = async (page: Page, touch: boolean) => {
    await settled(page)
    await page.locator('#gsearch').fill('context rot')
    await page.locator('#gsearch').press('Enter')
    await expect(page.locator('#gpropsName')).toHaveText('Context Rot')
    await tapOrClick(touch)(page.locator('#gPath'))
    await expect(page.locator('#pathCard')).toContainText('Context Rot')
    await expect(page.locator('#gprops')).toHaveCount(0)
  }

  test('from the properties panel to a clicked node, through Neo4j', async ({ open, page, hasTouch }) => {
    await withNeo4j(page)
    await open('graph')
    await begin(page, hasTouch)
    await hit(page, 'BM25 Keyword Search', hasTouch)
    await expect(page.locator('#pathList li')).toHaveCount(5)
    await expect(page.locator('#pathMeta')).toContainText('4 steps')
    await expect(page.locator('#pathMeta')).toContainText('Neo4j shortestPath')
    await expect(page.locator('#pathList')).toContainText('RELATED_TO')
    // as `RETURN p` would, the path replaces the scene
    await expect.poll(() => pathIds(page)).toEqual(PATH.nodes)
    await expect.poll(() => G(page)).toBe(PATH.nodes.length)
    if (!hasTouch) {
      const r = await new AxeBuilder({ page }).include('#pathCard').withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze()
      expect(r.violations.map((v) => v.id)).toEqual([])
    }
    await page.keyboard.press('Escape')
    await expect(page.locator('#pathCard')).toHaveCount(0)
    // undo goes back to the scene before the path
    await tapOrClick(hasTouch)(page.locator('#gUndo'))
    await expect.poll(() => G(page)).toBeGreaterThan(PATH.nodes.length)
  })

  test('a search result can be the destination', async ({ open, page, hasTouch }) => {
    await withNeo4j(page)
    await open('graph')
    await begin(page, hasTouch)
    await tapOrClick(hasTouch)(page.locator('#openSearch'))
    await page.locator('#palq').fill('bm25')
    await page.locator('#palq').press('Enter')
    await expect(page.locator('#pathList li')).toHaveCount(5)
    expect(await paneOpen(page)).toBe(false)
  })

  test('without the graph API the browser finds the path', async ({ open, page, hasTouch }) => {
    await withNeo4j(page, 200, 503)
    await open('graph')
    await begin(page, hasTouch)
    await hit(page, 'BM25 Keyword Search', hasTouch)
    await expect(page.locator('#pathMeta')).toContainText('found in the browser')
    const ids = (await pathIds(page))!
    expect(ids[0]).toBe(PATH.from)
    expect(ids[ids.length - 1]).toBe(PATH.to)
    // breadth-first search finds a path as short as Neo4j's
    expect(ids.length).toBe(PATH.nodes.length)
    await tapOrClick(hasTouch)(page.locator('#pathClose'))
    await expect(page.locator('#pathCard')).toHaveCount(0)
  })
})
