import AxeBuilder from '@axe-core/playwright'
import type { Page } from '@playwright/test'
import { apiPayload } from '../scripts/neo4j/graph.mjs'
import { camZoom, expect, isCompact, nodePos, paneOpen, pinned, test } from './fixtures'

/**
 * The Neo4j graph (NVL). The API is mocked with the payload data/ describes; scripts/neo4j/check.mjs
 * proves a real Neo4j returns the same thing. Without a GPU, NVL runs its CPU layout and canvas renderer.
 */
const API = 'https://graph.atlas.test/api'
const payload = apiPayload()
const counts = { nodes: payload.nodes.length, rels: payload.rels.length }
const byLabel = (l: string) => payload.nodes.filter((n) => n.label === l).length
const byType = (t: string) => payload.rels.filter((r) => r.t === t).length
// what stays on screen with sources hidden, and with websites hidden
const core = { nodes: byLabel('Category') + byLabel('Concept'), rels: byType('PART_OF') + byType('RELATED_TO') }
const noSites = { nodes: counts.nodes - byLabel('Website'), rels: counts.rels - byType('HOSTED_ON') }

async function withNeo4j(page: Page, status = 200) {
  await page.addInitScript((api) => {
    try {
      localStorage.setItem('atlas-graph-api', api)
    } catch {
      /* blocked storage */
    }
  }, API)
  // registered after the fixture's catch-all, so it wins for the API host
  await page.route(API + '/graph', (r) =>
    status === 200 ? r.fulfill({ json: payload, headers: { 'access-control-allow-origin': '*' } }) : r.fulfill({ status, body: '{}' }),
  )
}
const settled = (page: Page) => expect(page.locator('#nvl[data-settled]')).toBeAttached({ timeout: 30_000 })
const stat = (page: Page) => page.locator('#neoStat')

test.describe('Neo4j graph', () => {
  test('renders every node and relationship Neo4j returns, with sources and websites', async ({ open, page }) => {
    await withNeo4j(page)
    await open('graph')
    await expect(page.locator('#nvl')).toBeVisible()
    await expect(page.locator('#gcv')).toBeHidden()
    await expect(stat(page)).toContainText(`${counts.nodes} nodes and ${counts.rels} relationships`)
    await settled(page)
    const kinds = await page.evaluate(() => {
      const G = (window as unknown as { __atlas: { Graph: { kind: string; nodes: { kind: string }[] } } }).__atlas.Graph
      const by: Record<string, number> = {}
      for (const n of G.nodes) by[n.kind] = (by[n.kind] ?? 0) + 1
      return { kind: G.kind, by }
    })
    expect(kinds).toEqual({ kind: 'neo4j', by: { Category: 9, Concept: byLabel('Concept'), Source: byLabel('Source'), Website: byLabel('Website') } })
    // community names are labelled at the overview zoom; on the narrowest phones two hubs can sit on top of
    // each other, and one name gives way rather than overlap
    const hubs = page.locator('.nvl-labels span.h')
    if (page.viewportSize()!.width > 400) await expect(hubs).toHaveCount(9)
    else await expect.poll(() => hubs.count()).toBeGreaterThanOrEqual(8)
  })

  test('a concept opens the inspector; a source page and a website open theirs', async ({ open, page, hasTouch }) => {
    await withNeo4j(page)
    await open('graph')
    await settled(page)
    const tap = async (label: string) => {
      // bring the node to the middle of the screen at a readable zoom first
      await page.evaluate((l) => {
        const G = (window as unknown as { __atlas: { Graph: { nodes: { label: string; x: number; y: number }[]; cam: { to(x: number, y: number, z: number, now: boolean): void } } } }).__atlas.Graph
        const n = G.nodes.find((k) => k.label === l)!
        G.cam.to(n.x, n.y, 1.2, true)
      }, label)
      const [x, y] = await nodePos(page, label)
      if (hasTouch) await page.touchscreen.tap(x, y)
      else await page.mouse.click(x, y)
    }
    await tap('Prompt Caching')
    await expect.poll(() => paneOpen(page)).toBe(true)
    await expect(page.locator('#pane h2')).toHaveText('Prompt Caching')
    await expect(page.locator('#pane dl')).toContainText('degree')
    await page.keyboard.press('Escape')
    await expect.poll(() => paneOpen(page)).toBe(false)

    const src = payload.nodes.find((n) => n.label === 'Source' && n.p.url === 'https://docs.litellm.ai/docs/proxy/caching')!
    await tap(src.p.title!)
    await expect(page.locator('#pane dl')).toContainText(':Source')
    await expect(page.locator('#pane h2')).toHaveText(src.p.title!)
    await expect(page.locator('#pane a.btn.pri')).toHaveAttribute('href', src.p.url!)
    // the website chip opens the :Website inspector
    await page.locator('#pane .chips .pill', { hasText: 'docs.litellm.ai' }).click()
    await expect(page.locator('#pane dl')).toContainText(':Website')
    await expect(page.locator('#pane h2')).toHaveText('docs.litellm.ai')
  })

  test('hover card, drag to pin and wheel zoom', async ({ open, page, hasTouch }) => {
    test.skip(hasTouch, 'mouse gestures')
    await withNeo4j(page)
    await open('graph')
    await settled(page)
    const [x, y] = await nodePos(page, isCompact(page.viewportSize()!.width) ? 'Agents' : 'Embeddings')
    await page.mouse.move(x, y)
    await expect(page.locator('#gcard')).toBeVisible()
    const label = isCompact(page.viewportSize()!.width) ? 'Agents' : 'Embeddings'
    await page.mouse.down()
    await page.mouse.move(x + 120, y + 60, { steps: 8 })
    await page.mouse.up()
    await expect.poll(() => pinned(page, label)).toBe(true)
    const [x2, y2] = await nodePos(page, label)
    expect(Math.hypot(x2 - (x + 120), y2 - (y + 60))).toBeLessThan(12)
    const z0 = await camZoom(page)
    await page.mouse.move(700, 450)
    await page.mouse.wheel(0, -400)
    await expect.poll(() => camZoom(page)).toBeGreaterThan(z0 * 1.4)
  })

  test('pinch zooms on touch', async ({ open, page, hasTouch, context }) => {
    test.skip(!hasTouch, 'touch gesture')
    await withNeo4j(page)
    await open('graph')
    await settled(page)
    const c = await context.newCDPSession(page)
    const touch = (type: string, pts: [number, number][]) =>
      c.send('Input.dispatchTouchEvent', { type: type as 'touchStart', touchPoints: pts.map(([x, y], id) => ({ x, y, id })) })
    const z0 = await camZoom(page)
    const { width, height } = page.viewportSize()!
    const [cx, cy] = [width / 2, height / 2]
    await touch('touchStart', [[cx - 15, cy - 15], [cx + 15, cy + 15]])
    for (let i = 1; i <= 10; i++) await touch('touchMove', [[cx - 15 - i * 8, cy - 15 - i * 8], [cx + 15 + i * 8, cy + 15 + i * 8]])
    await touch('touchEnd', [])
    await expect.poll(() => camZoom(page)).toBeGreaterThan(z0 * 3)
  })

  test('label and relationship filters change what is on the graph', async ({ open, page, hasTouch }) => {
    await withNeo4j(page)
    await open('graph')
    await settled(page)
    const press = (sel: string) => (hasTouch ? page.locator(sel).tap() : page.locator(sel).click())
    // phones and tablets get the node labels as chips in the filter row; relationship toggles are desktop only
    const compact = isCompact(page.viewportSize()!.width)
    const [src, site] = compact ? ['#chipSource', '#chipWebsite'] : ['#lblSource', '#lblWebsite']
    await press(src)
    await expect(page.locator(src)).toHaveAttribute('aria-pressed', 'false')
    // no sources means no websites either (they hang off sources)
    await expect(page.locator(site)).toBeDisabled()
    // the intro (with the live counts) is collapsed on phones: read the counts from the graph
    const now = () => page.evaluate(() => (window as unknown as { __atlas: { Graph: { counts: { nodes: number; rels: number } } } }).__atlas.Graph.counts)
    await expect.poll(now).toEqual(core)
    await press(src)
    await press(site)
    await expect.poll(now).toEqual(noSites)
    if (!compact) await expect(stat(page)).toContainText(`${noSites.nodes} nodes and ${noSites.rels} relationships`)
    if (compact) return
    await press('#relCites')
    await expect(stat(page)).toContainText(`${noSites.nodes} nodes and ${noSites.rels - byType('CITES')} relationships`)
    // hiding a community removes its concepts and the pages only they cite
    await press('#relCites')
    await press('#lblWebsite')
    const chip = page.locator('#legendChips .pill').nth(0)
    await (hasTouch ? chip.tap() : chip.click())
    await expect(stat(page)).not.toContainText(`${counts.nodes} nodes`)
  })

  test('a search pick flies to the node and pulses it', async ({ open, page, hasTouch }) => {
    await withNeo4j(page)
    await open('graph')
    await settled(page)
    await (hasTouch ? page.locator('#openSearch').tap() : page.locator('#openSearch').click())
    await page.locator('#palq').fill('bm25')
    await page.locator('#palq').press('Enter')
    const pulsing = () => page.evaluate(() => (window as unknown as { __atlas: { Graph: { pulsing: string | null } } }).__atlas.Graph.pulsing)
    await expect.poll(pulsing).toBe('BM25 Keyword Search')
    const { width, height } = page.viewportSize()!
    await expect
      .poll(async () => {
        const [x, y] = await nodePos(page, 'BM25 Keyword Search')
        return x > 0 && x < width && y > 60 && y < height
      })
      .toBe(true)
    await expect.poll(pulsing, { timeout: 4000 }).toBe(null)
  })

  test('falls back to the built-in graph when Neo4j is unreachable', async ({ open, page }) => {
    await withNeo4j(page, 503)
    await open('graph')
    await expect(page.locator('.toast')).toContainText('Neo4j is not reachable')
    await expect(page.locator('#gcv')).toBeVisible()
    await expect(page.locator('#nvl')).toBeHidden()
    expect(await page.evaluate(() => (window as unknown as { __atlas: { Graph: { kind: string } } }).__atlas.Graph.kind)).toBe('canvas')
  })

})

for (const theme of ['dark', 'light'] as const)
  test.describe(`Neo4j graph accessibility, ${theme}`, () => {
    test.use({ theme })
    test('no axe violations', async ({ open, page }) => {
      await withNeo4j(page)
      await open('graph')
      await settled(page)
      const r = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze()
      expect(r.violations.map((v) => `${v.id}: ${v.nodes[0]?.target.join(' ')}`)).toEqual([])
    })
  })
