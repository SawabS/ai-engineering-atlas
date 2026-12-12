import type { Page } from '@playwright/test'
import { DATA } from './data'
import { camZoom, expect, isPhone, nodePos, pinned, test } from './fixtures'

/**
 * The graph view works like Neo4j Browser: a saved query fills the scene, a click shows a node's
 * properties, double-click expands, drag pins, right-click opens a menu, dismiss and undo.
 */
type Scene = {
  ids: Set<string>
  settled: boolean
  sel: Set<string>
  expanded: Set<string>
  model: { nodes: Map<string, unknown> }
  focusOn(n: unknown): void
}
const scene = <T>(page: Page, f: (g: Scene, a: string) => T, a = '') =>
  page.evaluate(([src, arg]) => new Function('g', 'a', `return (${src})(g, a)`)((window as unknown as { __atlas: { Graph: Scene } }).__atlas.Graph, arg), [f.toString(), a] as const) as Promise<T>
const settled = (page: Page) => expect.poll(() => scene(page, (g) => g.settled), { timeout: 20_000 }).toBe(true)
const count = (page: Page) => scene(page, (g) => g.ids.size)

/** start from a small scene (the RAG chapter), so expanding has neighbours to add */
async function chapter(page: Page) {
  await page.locator('#gqueries [data-q=chapter]').evaluate((b: HTMLElement) => b.click())
  await expect(page.locator('#gcount')).toHaveText(String(DATA.inChapter('RAG') + 1))
}

/** bring a node to the middle of the canvas at a readable zoom and return where it is */
async function centre(page: Page, label: string) {
  await settled(page)
  await scene(page, (g, l) => {
    const n = [...g.model.nodes.values()].find((x) => (x as { props: { name?: string } }).props.name === l)
    g.focusOn(n)
  }, label)
  await page.waitForTimeout(80)
  return nodePos(page, label)
}

test.describe('graph', () => {
  test('a click shows the node properties and Esc clears them', async ({ open, page, hasTouch }) => {
    await open('graph')
    const [x, y] = await centre(page, 'RAG')
    if (hasTouch) await page.touchscreen.tap(x, y)
    else await page.mouse.click(x, y)
    await expect(page.locator('#gprops')).toBeVisible()
    await expect(page.locator('#gpropsT')).toHaveText('Node properties')
    await expect(page.locator('#gpropsName')).toHaveText('RAG')
    await expect(page.locator('#gpropsTable')).toContainText('k:rag')
    await page.keyboard.press('Escape')
    await expect(page.locator('#gprops')).toHaveCount(0)
  })

  test('the properties panel reads the concept in the reading pane', async ({ open, page }) => {
    await open('graph')
    await page.locator('#gsearch').fill('hybrid search')
    await page.locator('#gsearch').press('Enter')
    await expect(page.locator('#gpropsName')).toHaveText('Hybrid Search')
    await page.locator('#gRead').click()
    await expect(page.locator('#pane h2')).toHaveText('Hybrid Search')
    await expect(page.locator('#gprops')).toHaveCount(0)
  })

  test('double-click expands a node and again collapses it', async ({ open, page, hasTouch }) => {
    test.skip(hasTouch, 'double-click is a mouse gesture; touch uses the panel')
    await open('graph')
    await chapter(page)
    const before = await count(page)
    const [x, y] = await centre(page, 'Hybrid Search')
    await page.mouse.dblclick(x, y)
    await expect.poll(() => count(page)).toBeGreaterThan(before)
    expect(await scene(page, (g) => g.expanded.has('c-hybrid-search'))).toBe(true)
    const [x2, y2] = await centre(page, 'Hybrid Search')
    await page.mouse.dblclick(x2, y2)
    await expect.poll(() => count(page)).toBe(before)
  })

  test('the panel expands, pins and dismisses; undo brings the node back', async ({ open, page, hasTouch }) => {
    await open('graph')
    await chapter(page)
    const before = await count(page)
    const [x, y] = await centre(page, 'HyDE')
    if (hasTouch) await page.touchscreen.tap(x, y)
    else await page.mouse.click(x, y)
    await page.locator('#gExpand').click()
    await expect.poll(() => count(page)).toBeGreaterThan(before)
    await page.locator('#gPin').click()
    expect(await pinned(page, 'HyDE')).toBe(true)
    await expect(page.locator('#gPin')).toHaveText('Unpin')
    const n = await count(page)
    await page.locator('#gDismiss').click()
    await expect.poll(() => count(page)).toBe(n - 1)
    await expect(page.locator('#gprops')).toHaveCount(0)
    await page.locator('#gUndo').click()
    await expect.poll(() => count(page)).toBe(n)
  })

  test('drag pins a node and the wheel zooms', async ({ open, page, hasTouch }) => {
    test.skip(hasTouch, 'mouse gestures')
    await open('graph')
    const [x, y] = await centre(page, 'BM25 Keyword Search')
    await page.mouse.move(x, y)
    await page.mouse.down()
    await page.mouse.move(x + 60, y + 40, { steps: 6 })
    await page.mouse.up()
    expect(await pinned(page, 'BM25 Keyword Search')).toBe(true)
    const z = await camZoom(page)
    await page.mouse.move(700, 450)
    await page.mouse.wheel(0, -400)
    await expect.poll(() => camZoom(page)).toBeGreaterThan(z)
  })

  test('right-click menus: dismiss a node, then undo from the canvas menu', async ({ open, page, hasTouch }) => {
    test.skip(hasTouch, 'long-press is covered below')
    await open('graph')
    const RAG = await count(page)
    const [x, y] = await centre(page, 'HyDE')
    await page.mouse.click(x, y, { button: 'right' })
    const menu = page.locator('#gmenu')
    await expect(menu).toBeVisible()
    await expect(menu.getByRole('menuitem')).toContainText(['Expand', 'Collapse', 'Select related nodes', 'Pin', 'Focus', 'Shortest path from here', 'Read this concept', 'Dismiss'])
    await menu.getByRole('menuitem', { name: 'Dismiss' }).click()
    await expect.poll(() => count(page)).toBe(RAG - 1)
    // the empty canvas has its own menu
    await page.mouse.click(1000, 140, { button: 'right' })
    await expect(menu.getByRole('menuitem', { name: 'Undo' })).toBeEnabled()
    await menu.getByRole('menuitem', { name: 'Undo' }).click()
    await expect.poll(() => count(page)).toBe(RAG)
    await page.keyboard.press('Control+z')
    await expect(page.locator('#gUndo')).toBeDisabled()
  })

  test('long-press opens the node menu on touch', async ({ open, page, hasTouch }) => {
    test.skip(!hasTouch, 'touch gesture')
    await open('graph')
    const [x, y] = await centre(page, 'HyDE')
    const cdp = await page.context().newCDPSession(page)
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] })
    await page.waitForTimeout(650)
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
    await expect(page.locator('#gmenu')).toBeVisible()
    await expect(page.locator('#gmenu').getByRole('menuitem', { name: 'Expand' })).toBeVisible()
  })

  test('saved queries replace the scene', async ({ open, page }) => {
    await open('graph')
    const all = await count(page)
    const q = page.locator('#gqueries [data-q=related]')
    const n = Number(await q.locator('b span').textContent())
    if (isPhone(page.viewportSize()!.width)) await page.locator('#gside [aria-expanded]').first().click()
    await q.click()
    await expect(q).toHaveAttribute('aria-current', 'true')
    await expect(page.locator('#gcount')).toHaveText(String(n))
    await expect(page.locator('#gTypes')).toContainText(`RELATED_TO (${DATA.relPairs})`)
    await page.locator('#gUndo').click()
    await expect(page.locator('#gcount')).toHaveText(String(all))
  })

  test('search adds a node next to a neighbour and selects it; the palette does the same', async ({ open, page, hasTouch }) => {
    await open('graph')
    await page.locator('#gsearch').fill('context rot')
    await expect(page.locator('#gsugg [role=option]').first()).toContainText('Context Rot')
    await page.locator('#gsearch').press('Enter')
    await expect(page.locator('#gpropsName')).toHaveText('Context Rot')
    expect(await scene(page, (g) => g.ids.has('c-context-rot') && g.sel.has('c-context-rot'))).toBe(true)
    await page.keyboard.press('Escape')
    const btn = page.locator('#openSearch')
    await (hasTouch ? btn.tap() : btn.click())
    await page.locator('#palq').fill('idempotency keys')
    await page.locator('#palq').press('Enter')
    await expect(page.locator('#gpropsName')).toHaveText('Idempotency Keys')
  })

  test('the label styler recolours and resizes a label and remembers it', async ({ open, page }) => {
    test.skip(isPhone(page.viewportSize()!.width), 'the overview is in the expanded sheet on phones')
    await open('graph')
    const chip = page.locator('#gLabels button', { hasText: 'RAG (' })
    await chip.click()
    await expect(chip).toHaveAttribute('aria-expanded', 'true')
    await page.locator('#gstyler [aria-label="Colour n6"]').click()
    await page.locator('#gstyler [aria-label="Size 70"]').click()
    await expect(chip).toHaveAttribute('style', /--n6/)
    await page.locator('#gstyler button', { hasText: 'Hide :RAG' }).click()
    await expect(chip).toHaveAttribute('aria-pressed', 'false')
    await page.reload()
    await expect(page.locator('#gLabels button', { hasText: 'RAG (' })).toHaveAttribute('style', /--n6/)
    await page.locator('#gLabels button', { hasText: 'RAG (' }).click()
    await page.locator('#gstyler button', { hasText: 'Reset' }).click()
    await expect(page.locator('#gLabels button', { hasText: 'RAG (' })).not.toHaveAttribute('style', /--n6/)
  })

  test('the toolbar zooms, resets to 100% and fits', async ({ open, page }) => {
    await open('graph')
    await settled(page)
    const z = await camZoom(page)
    await page.locator('#zIn').click()
    await expect.poll(() => camZoom(page)).toBeGreaterThan(z)
    await page.locator('#zRead').click()
    await expect.poll(() => camZoom(page)).toBeCloseTo(1, 5)
    await expect(page.locator('#zRead')).toHaveText('100%')
    await page.locator('#zFit').click()
    await expect.poll(() => camZoom(page)).toBeCloseTo(z, 1)
  })

  test.describe('reduced motion', () => {
    test.use({ reducedMotion: 'reduce' })
    test('the layout settles at once and gestures still work', async ({ open, page, hasTouch }) => {
      await open('graph')
      const [x, y] = await centre(page, 'RAG')
      if (hasTouch) await page.touchscreen.tap(x, y)
      else await page.mouse.click(x, y)
      await expect(page.locator('#gpropsName')).toHaveText('RAG')
    })
  })
})
