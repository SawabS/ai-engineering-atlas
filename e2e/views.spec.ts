import { DATA } from './data'
import { expect, test } from './fixtures'

/** Every view renders in both themes with no console errors (the fixture fails the test on any). */
for (const theme of ['dark', 'light'] as const) {
  test.describe(`${theme} theme`, () => {
    test.use({ theme })

    test('graph opens on a saved query with its overview', async ({ open }) => {
      const page = await open('graph')
      await expect(page.locator('html')).toHaveAttribute('data-theme', theme)
      await expect(page.locator('html')).toHaveAttribute('data-view', 'graph')
      await expect(page.locator('#gcv')).toBeVisible()
      await expect(page.locator('#gqueries button')).toHaveCount(7)
      // it opens on the whole graph: every concept, chapter, source page and website
      await expect(page.locator('#gqueries [data-q=all]')).toHaveAttribute('aria-current', 'true')
      await expect(page.locator('#gLabels')).toContainText('Category (9)')
      await expect(page.locator('#gLabels')).toContainText(`Concept (${DATA.concepts})`)
      await expect(page.locator('#gLabels')).toContainText(`Source (${DATA.sources})`)
      await expect(page.locator('#gTypes')).toContainText(`RELATED_TO (${DATA.relPairs})`)
      // a smaller query replaces it
      await page.locator('#gqueries [data-q=chapter]').evaluate((b: HTMLElement) => b.click())
      await expect(page.locator('#gcount')).toHaveText(String(DATA.inChapter('RAG') + 1))
      await expect(page.locator('#gLabels')).toContainText(`RAG (${DATA.inChapter('RAG')})`)
      await expect(page.locator('#gTypes')).toContainText(`PART_OF (${DATA.inChapter('RAG')})`)
      await expect(page.locator('#gstatus')).toContainText(`Displaying ${DATA.inChapter('RAG') + 1} nodes`)
    })

    test('table lists every concept', async ({ open }) => {
      const page = await open('table')
      await expect(page.locator('#tbody tr')).toHaveCount(DATA.concepts)
      await expect(page.locator('#tcount')).toHaveText(`Showing ${DATA.concepts} of ${DATA.concepts} concepts`)
      await expect(page.locator('#ctab th[data-k=i]')).toHaveAttribute('aria-sort', 'ascending')
    })

    test('reader renders a chapter with sources and favicons', async ({ open }) => {
      const page = await open('read-rag')
      await expect(page.locator('#article h1')).toContainText('Retrieval.')
      await expect(page.locator('#article section[data-concept]')).toHaveCount(DATA.inChapter('RAG'))
      await expect(page.locator('#ctxK')).toHaveText('03 · RAG')
      // favicons arrive in their own chunk and replace the monograms
      await expect(page.locator('#article .fav img').first()).toBeVisible()
    })
  })
}

test('old hash links still work', async ({ open, page }) => {
  await open('c-idempotency-keys')
  await expect(page.locator('html')).toHaveAttribute('data-view', 'read')
  await expect
    .poll(() => page.evaluate(() => Math.round(document.getElementById('c-idempotency-keys')!.getBoundingClientRect().top)))
    .toBeLessThan(140)
  await page.evaluate(() => (location.hash = 'table'))
  await expect(page.locator('html')).toHaveAttribute('data-view', 'table')
  await page.evaluate(() => (location.hash = 'read-security'))
  await expect(page.locator('#ctxK')).toHaveText('08 · Security')
  await page.evaluate(() => (location.hash = 'nonsense'))
  await expect(page.locator('html')).toHaveAttribute('data-view', 'graph')
})

test('every source is an https link and the credit is present', async ({ open, page }) => {
  await open('read-python')
  const bad = await page.evaluate(async () => {
    const hrefs = [...document.querySelectorAll<HTMLAnchorElement>('#article a.src')].map((a) => a.href)
    return hrefs.filter((h) => !h.startsWith('https://'))
  })
  expect(bad).toEqual([])
  await expect(page.locator('#article footer a[href="https://github.com/SawabS"]')).toHaveText('@SawabS')
  await expect(page.locator('#article footer')).toContainText('Designed and built by Sawab Sarkavri')
})
