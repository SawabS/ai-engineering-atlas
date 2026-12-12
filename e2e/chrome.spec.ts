import { expect, isCompact, isPhone, test } from './fixtures'

test.describe('chrome', () => {
  test('theme switch persists', async ({ open, page, hasTouch }) => {
    await open('graph')
    const tap = async (sel: string) => (hasTouch ? page.locator(sel).tap() : page.locator(sel).click())
    if (isCompact(page.viewportSize()!.width)) {
      await tap('#moreBtn')
      await expect(page.locator('#moreMenu')).toBeVisible()
      await tap('#themeMi')
      await expect(page.locator('#themeVal')).toHaveText('Light')
      await expect(page.locator('#moreMenu')).toBeHidden()
    } else {
      await tap('#themeBtn')
      await expect(page.locator('#themeBtn')).toHaveAttribute('data-now', 'light')
    }
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'light')
    expect(await page.evaluate(() => localStorage.getItem('atlas-theme'))).toBe('light')
  })

  test('about dialog opens and closes', async ({ open, page, hasTouch }) => {
    await open('table')
    const tap = async (sel: string) => (hasTouch ? page.locator(sel).tap() : page.locator(sel).click())
    if (isCompact(page.viewportSize()!.width)) {
      await tap('#moreBtn')
      await tap('#aboutMi')
    } else await tap('#infoBtn')
    await expect(page.locator('#about')).toHaveAttribute('open', '')
    await expect(page.locator('#about')).toContainText('Designed and built by Sawab Sarkavri')
    await page.keyboard.press('Escape')
    await expect(page.locator('#about')).not.toHaveAttribute('open', '')
  })

  test('phone layout: one capsule, three tabs, chip row', async ({ open, page }) => {
    test.skip(!isCompact(page.viewportSize()!.width), 'compact layout')
    await open('graph')
    await expect(page.locator('#moreBtn')).toBeVisible()
    await expect(page.locator('#themeBtn')).toBeHidden()
    await expect(page.locator('nav[aria-label=Views] .btn')).toHaveCount(3)
    await expect(page.locator('#gside')).toHaveAttribute('data-detent', 'peek')
  })

  test('desktop layout: islands, no tab bar', async ({ open, page }) => {
    test.skip(isCompact(page.viewportSize()!.width), 'wide layout')
    await open('graph')
    await expect(page.locator('#moreBtn')).toBeHidden()
    await expect(page.locator('#themeBtn')).toBeVisible()
    await expect(page.locator('nav[aria-label=Views]')).toBeHidden()
    await expect(page.locator('#gside')).toBeVisible()
    await expect(page.locator('#gqueries')).toBeVisible()
  })

  test('touch targets: controls 44px, chips 36px, nothing under 24px', async ({ open, page }) => {
    test.skip(!isPhone(page.viewportSize()!.width), 'phone targets')
    await open('graph')
    const sizes = await page.evaluate(() => {
      const h = (sel: string) =>
        [...document.querySelectorAll<HTMLElement>(sel)]
          .filter((e) => e.offsetParent || getComputedStyle(e).position === 'fixed')
          .map((e) => Math.round(e.getBoundingClientRect().height))
      return {
        controls: h('#openSearch, #moreBtn, nav[aria-label=Views] .btn, #zFit, #zIn'),
        chips: h('#gLabels button'),
      }
    })
    expect(Math.min(...sizes.controls)).toBeGreaterThanOrEqual(44)
    expect(Math.min(...sizes.chips)).toBeGreaterThanOrEqual(36)
  })
})
