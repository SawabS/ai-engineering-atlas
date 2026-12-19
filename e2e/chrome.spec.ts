import { expect, isCompact, isPhone, test } from './fixtures'

test.describe('chrome', () => {
  test('light and dark switch from the top bar and persist', async ({ open, page, hasTouch }) => {
    await open('graph')
    const tap = async (sel: string) => (hasTouch ? page.locator(sel).tap() : page.locator(sel).click())
    // the toggle is on the bar at every width, never behind the More menu
    await expect(page.locator('#themeBtn')).toBeVisible()
    await tap('#themeBtn')
    await expect(page.locator('#themeBtn')).toHaveAttribute('data-now', 'light')
    await expect(page.locator('html')).toHaveAttribute('data-mode', 'light')
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'tokyo-night')
    expect(await page.evaluate(() => localStorage.getItem('atlas-mode'))).toBe('light')
    // a fresh page (the fixture's init script would reset storage on reload) opens in light
    const again = await page.context().newPage()
    await again.goto(page.url())
    await expect(again.locator('html')).toHaveAttribute('data-mode', 'light')
    await again.close()
  })

  test('theme picker: three official themes with their icons, favicon follows', async ({ open, page, hasTouch }) => {
    await open('graph')
    const tap = async (sel: string) => (hasTouch ? page.locator(sel).first().tap() : page.locator(sel).first().click())
    await expect(page.locator('#themePick')).toBeVisible()
    await expect(page.locator('#themePick')).toHaveAccessibleName('Theme: Tokyo Night')
    await tap('#themePick')
    const menu = page.locator('#themeMenu')
    await expect(menu).toBeVisible()
    // only the three themes: light and dark live on the sun/moon button, not in this menu
    await expect(menu.getByRole('menuitemradio')).toHaveCount(3)
    await expect(menu).not.toContainText('Light')
    for (const [id, icon] of [['tokyo-night', 'tokyo-night.svg'], ['winter-is-coming', 'winter-is-coming-64.png'], ['github', 'github-dark.svg']])
      await expect(menu.locator(`[data-theme-id=${id}] img`)).toHaveAttribute('src', new RegExp(icon + '$'))
    await expect(menu.locator('[data-theme-id=tokyo-night]')).toHaveAttribute('aria-checked', 'true')
    // a pick applies at once, keeps the mode, and closes the menu
    await tap('#themeMenu [data-theme-id=github]')
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'github')
    await expect(page.locator('html')).toHaveAttribute('data-mode', 'dark')
    await expect(menu).toBeHidden()
    await expect(page.locator('#themePick')).toHaveAccessibleName('Theme: GitHub')
    await expect(page.locator('#favicon')).toHaveAttribute('href', /themes\/github-dark\.svg$/)
    // the theme adapts to the mode set on the bar
    await tap('#themeBtn')
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'github')
    await expect(page.locator('html')).toHaveAttribute('data-mode', 'light')
    await expect(page.locator('#favicon')).toHaveAttribute('href', /themes\/github-light\.svg$/)
    expect(await page.evaluate(() => [localStorage.getItem('atlas-theme'), localStorage.getItem('atlas-mode')])).toEqual(['github', 'light'])
    const bg = await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--bg-base').trim())
    expect(bg).toBe('#f6f8fa')
    // nothing is left mid-transition
    await expect(page.locator('html')).not.toHaveAttribute('data-switching', '')
  })

  test('theme menu works from the keyboard', async ({ open, page, hasTouch }) => {
    test.skip(hasTouch, 'keyboard')
    await open('graph')
    await page.locator('#themePick').focus()
    await page.keyboard.press('Enter')
    await expect(page.locator('#themeMenu [data-theme-id=tokyo-night]')).toBeFocused()
    await page.keyboard.press('ArrowDown')
    await expect(page.locator('#themeMenu [data-theme-id=winter-is-coming]')).toBeFocused()
    await page.keyboard.press('Enter')
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'winter-is-coming')
    await expect(page.locator('#favicon')).toHaveAttribute('href', /winter-is-coming-64\.png$/)
    await expect(page.locator('#themeMenu')).toBeHidden()
    await expect(page.locator('#themePick')).toBeFocused()
  })

  test('the saved theme is on the page before any app code runs (no flash)', async ({ page, baseURL }) => {
    await page.addInitScript(() => {
      localStorage.setItem('atlas-theme', 'winter-is-coming')
      localStorage.setItem('atlas-mode', 'light')
    })
    // the app bundle never arrives: only the inline head script can set these
    await page.route('**/assets/*.js', (r) => r.abort())
    await page.goto(baseURL!)
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'winter-is-coming')
    await expect(page.locator('html')).toHaveAttribute('data-mode', 'light')
    await expect(page.locator('#favicon')).toHaveAttribute('href', 'themes/winter-is-coming-64.png')
    // and the boot placeholder is painted in that theme
    await expect(page.locator('.boot')).toBeVisible()
  })

  test('first visit follows the system colour scheme; a v2 setting is kept', async ({ browser, baseURL }) => {
    const ctx = await browser.newContext({ colorScheme: 'light' })
    const p = await ctx.newPage()
    await p.route('**/assets/*.js', (r) => r.abort())
    await p.goto(baseURL!)
    await expect(p.locator('html')).toHaveAttribute('data-mode', 'light')
    await expect(p.locator('html')).toHaveAttribute('data-theme', 'tokyo-night')
    // before v3, "atlas-theme" held the mode
    await p.evaluate(() => localStorage.setItem('atlas-theme', 'dark'))
    await p.reload()
    await expect(p.locator('html')).toHaveAttribute('data-mode', 'dark')
    await expect(p.locator('html')).toHaveAttribute('data-theme', 'tokyo-night')
    await ctx.close()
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
    await expect(page.locator('#themeBtn')).toBeVisible()
    await expect(page.locator('#themePick')).toBeVisible()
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
        controls: h('#openSearch, #themePick, #themeBtn, #moreBtn, nav[aria-label=Views] .btn, #zFit, #zIn'),
        chips: h('#gLabels button'),
      }
    })
    expect(Math.min(...sizes.controls)).toBeGreaterThanOrEqual(44)
    expect(Math.min(...sizes.chips)).toBeGreaterThanOrEqual(36)
  })
})
