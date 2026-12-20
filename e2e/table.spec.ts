import type { Locator, Page } from '@playwright/test'
import { DATA } from './data'
import { expect, paneOpen, test } from './fixtures'

const press = (el: Locator, touch: boolean | undefined) => (touch ? el.tap() : el.click())
/** The filter panel starts folded on phones. */
async function showFilters(page: Page) {
  const t = page.locator('#tfilt')
  if ((await t.getAttribute('aria-expanded')) === 'false') await t.click()
  await expect(t).toHaveAttribute('aria-expanded', 'true')
}
const rows = (page: Page) => page.locator('#tbody tr')

test.describe('table', () => {
  test('opens in the order the concepts first appeared', async ({ open, page }) => {
    await open('table')
    await expect(page.locator('#ctab th[data-k=year]')).toHaveAttribute('aria-sort', 'ascending')
    await expect(rows(page).first().locator('th')).toContainText(DATA.byYear[0])
    await expect(rows(page).nth(1).locator('th')).toContainText(DATA.byYear[1])
    // flipping keeps undated concepts at the bottom
    await page.locator('#ctab th[data-k=year] button').click()
    await expect(page.locator('#ctab th[data-k=year]')).toHaveAttribute('aria-sort', 'descending')
    await expect(rows(page).last().locator('td').first()).toContainText('Undated')
  })

  test('filter by text and level, sort, reset', async ({ open, page, hasTouch }) => {
    await open('table')
    await showFilters(page)
    await page.locator('#tq').fill('cache')
    await press(page.locator('#lvsw [data-v=A]'), hasTouch)
    await expect(rows(page)).toHaveCount(5)
    await expect(page.locator('#tcount')).toHaveText(`Showing 5 of ${DATA.concepts} concepts`)
    // every column sorts, phones included
    await page.locator('#ctab th[data-k=name] button').click()
    await expect(page.locator('#ctab th[data-k=name]')).toHaveAttribute('aria-sort', 'ascending')
    await page.locator('#ctab th[data-k=name] button').click()
    await expect(page.locator('#ctab th[data-k=name]')).toHaveAttribute('aria-sort', 'descending')
    await page.locator('#treset').click()
    await expect(rows(page)).toHaveCount(DATA.concepts)
  })

  test('era, sources, connections and website filters combine', async ({ open, page, hasTouch }) => {
    await open('table')
    await showFilters(page)
    await press(page.locator('#erafil [data-era="2023"]'), hasTouch)
    await expect(rows(page)).toHaveCount(DATA.inYears(2023, 2023))
    await press(page.locator('#erafil [data-era=pre90]'), hasTouch)
    await expect(rows(page)).toHaveCount(DATA.inYears(2023, 2023) + DATA.inYears(0, 1989))
    await page.locator('#treset').click()

    await press(page.locator('#srcsw [data-v="3"]'), hasTouch)
    await expect(rows(page)).toHaveCount(DATA.withSources(3))
    await page.locator('#treset').click()

    await press(page.locator('#relsw [data-v="8"]'), hasTouch)
    await expect(rows(page)).toHaveCount(DATA.withLinks(8))
    await page.locator('#treset').click()

    await page.locator('#tsite').selectOption('arxiv.org')
    await expect(rows(page)).toHaveCount(DATA.onSite('arxiv.org'))
    await expect(page.locator('#tfilt')).toContainText('1')
    await page.locator('#treset').click()
    await expect(rows(page)).toHaveCount(DATA.concepts)
  })

  test('category chips filter and an empty state appears', async ({ open, page }) => {
    await open('table')
    await showFilters(page)
    await page.locator('#cfil .pill').first().click()
    await expect(rows(page)).toHaveCount(15)
    await page.locator('#tq').fill('zzzz')
    await expect(page.locator('#tempty')).toBeVisible()
    await page.locator('#treset2').click()
    await expect(rows(page)).toHaveCount(DATA.concepts)
  })

  test('stays a table on small screens, scrolling sideways with the concept pinned', async ({ open, page }) => {
    await open('table')
    await expect(page.locator('#ctab thead')).toBeVisible()
    const wrap = page.locator('#ctab').locator('xpath=..')
    const m = await wrap.evaluate((el) => ({ sw: el.scrollWidth, cw: el.clientWidth }))
    if (page.viewportSize()!.width > 760) return
    expect(m.sw).toBeGreaterThan(m.cw)
    const first = rows(page).first().locator('th')
    const x0 = (await first.boundingBox())!.x
    await wrap.evaluate((el) => (el.scrollLeft = 300))
    await expect.poll(async () => Math.round((await first.boundingBox())!.x)).toBe(Math.round(x0))
    const year = rows(page).first().locator('td').first()
    expect((await year.boundingBox())!.x).toBeLessThan(x0 + 200)
  })

  test('a row opens the inspector', async ({ open, page, hasTouch }) => {
    await open('table')
    await press(rows(page).nth(3), hasTouch)
    await expect.poll(() => paneOpen(page)).toBe(true)
    await expect(page.locator('#pane h2')).toHaveText(DATA.byYear[3])
    await expect(page.locator('#pane')).toContainText('introduced')
    await expect(page.locator('#pane')).toContainText('Show in graph')
  })
})
