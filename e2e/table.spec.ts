import { DATA } from './data'
import { expect, paneOpen, test } from './fixtures'

test.describe('table', () => {
  test('filter by text and level, sort, reset', async ({ open, page, hasTouch }) => {
    await open('table')
    await page.locator('#tq').fill('cache')
    const adv = page.locator('#lvsw [data-v=A]')
    if (hasTouch) await adv.tap()
    else await adv.click()
    await expect(page.locator('#tbody tr')).toHaveCount(5)
    await expect(page.locator('#tcount')).toHaveText(`Showing 5 of ${DATA.concepts} concepts`)
    if (page.viewportSize()!.width > 760) {
      await page.locator('#ctab th[data-k=name] button').click()
      await expect(page.locator('#ctab th[data-k=name]')).toHaveAttribute('aria-sort', 'ascending')
      await page.locator('#ctab th[data-k=name] button').click()
      await expect(page.locator('#ctab th[data-k=name]')).toHaveAttribute('aria-sort', 'descending')
    }
    await page.locator('#treset').click()
    await expect(page.locator('#tbody tr')).toHaveCount(DATA.concepts)
  })

  test('category chips filter and an empty state appears', async ({ open, page }) => {
    await open('table')
    await page.locator('#cfil .pill').first().click()
    await expect(page.locator('#tbody tr')).toHaveCount(15)
    await page.locator('#tq').fill('zzzz')
    await expect(page.locator('#tempty')).toBeVisible()
    await page.locator('#treset2').click()
    await expect(page.locator('#tbody tr')).toHaveCount(DATA.concepts)
  })

  test('a row opens the inspector', async ({ open, page, hasTouch }) => {
    await open('table')
    const row = page.locator('#tbody tr').nth(3)
    if (hasTouch) await row.tap()
    else await row.click()
    await expect.poll(() => paneOpen(page)).toBe(true)
    await expect(page.locator('#pane h2')).toHaveText('Clean Code')
    await expect(page.locator('#pane')).toContainText('Show in graph')
  })
})
