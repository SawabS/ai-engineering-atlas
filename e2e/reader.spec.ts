import { expect, isCompact, isPhone, test } from './fixtures'

test.describe('reader and navigator', () => {
  test('search jumps to a concept', async ({ open, page, hasTouch }) => {
    await open('read-rag')
    if (hasTouch) await page.locator('#openSearch').tap()
    else await page.locator('#openSearch').click()
    await expect(page.locator('#pal')).toHaveAttribute('open', '')
    await page.locator('#palq').fill('bm25')
    await page.locator('#palq').press('Enter')
    await expect(page).toHaveURL(/#c-bm25-keyword-search$/)
    await expect(page.locator('#pal')).not.toHaveAttribute('open', '')
    await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(500)
  })

  test('keyboard: slash and Ctrl+K open, Esc closes, 1 2 3 switch views', async ({ open, page, hasTouch }) => {
    test.skip(hasTouch, 'hardware keyboard')
    await open('graph')
    await page.keyboard.press('/')
    await expect(page.locator('#pal')).toHaveAttribute('open', '')
    await expect(page.locator('#palq')).toBeFocused()
    await page.keyboard.press('Escape')
    await expect(page.locator('#pal')).not.toHaveAttribute('open', '')
    await page.keyboard.press('Control+k')
    await expect(page.locator('#pal')).toHaveAttribute('open', '')
    await page.keyboard.press('Escape')
    await page.keyboard.press('2')
    await expect(page).toHaveURL(/#table$/)
    await page.keyboard.press('3')
    await expect(page).toHaveURL(/#read-python$/)
    await page.keyboard.press('1')
    await expect(page).toHaveURL(/#graph$/)
  })

  test('the capsule shows chapter and section while reading', async ({ open, page }) => {
    await open('read-evals')
    await expect(page.locator('#ctxS')).toHaveText('Chapter overview')
    await page.evaluate(() => document.getElementById('c-llm-as-a-judge')!.scrollIntoView())
    await expect(page.locator('#ctxS')).toHaveText('LLM as a Judge')
    await expect(page.locator('#openSearch')).toHaveAccessibleName(/^Search and jump\. Reading 07 · Evals LLM as a Judge/)
  })

  test('phone navigator: Reading marker, tabs, picks and drag to dismiss', async ({ open, page }) => {
    test.skip(!isPhone(page.viewportSize()!.width), 'phone sheet')
    await open('read-evals')
    await page.evaluate(() => document.getElementById('c-llm-as-a-judge')!.scrollIntoView())
    await expect(page.locator('#ctxS')).toHaveText('LLM as a Judge')
    await page.locator('#openSearch').tap()
    await expect(page.locator('#pal')).toHaveAttribute('open', '')
    // the keyboard stays closed until the field is tapped
    await expect(page.locator('#palq')).not.toBeFocused()
    await expect(page.locator('#palres [aria-current=true] b')).toHaveText('LLM as a Judge')
    await expect(page.locator('#palres [aria-current=true]')).toContainText('Reading')
    await page.locator('#palres [role=option]').nth(20).tap()
    await expect(page).toHaveURL(/#c-rubric-scoring$/)
    await expect(page.locator('#ctxS')).toHaveText('Rubric Scoring')

    await page.locator('#openSearch').tap()
    await page.locator('#paltabs .swb[data-v=chap]').tap()
    await page.locator('#palres [role=option]').first().tap()
    await expect(page).toHaveURL(/#read-python$/)
    await expect(page.locator('#ctxK')).toHaveText('01 · Python')

    await page.locator('#openSearch').tap()
    await expect(page.locator('#pal')).toHaveAttribute('open', '')
    // measure the handle only after the sheet has finished sliding in
    await page.locator('#pal').evaluate((el) => Promise.all(el.getAnimations({ subtree: true }).map((a) => a.finished)))
    const box = (await page.locator('#palgrab').boundingBox())!
    const gx = box.x + box.width / 2
    const gy = box.y + box.height / 2
    await page.mouse.move(gx, gy)
    await page.mouse.down()
    for (let i = 1; i < 12; i++) await page.mouse.move(gx, gy + i * 30)
    await page.mouse.up()
    await expect(page.locator('#pal')).not.toHaveAttribute('open', '')
  })

  test('tab bar minimises on scroll down and returns on tap', async ({ open, page }) => {
    test.skip(!isCompact(page.viewportSize()!.width), 'tab bar is for compact widths')
    await open('read-evals')
    const dock = page.locator('nav[aria-label=Views]')
    await expect(dock).toBeVisible()
    for (const y of [400, 1400, 2600, 3800]) {
      await page.evaluate((v) => scrollTo(0, v), y)
      await page.waitForTimeout(120)
    }
    await expect(dock).toHaveAttribute('data-min', 'true')
    // the minimise is a spring on --m that settles exactly at 1
    const m = () => dock.evaluate((el) => Number(getComputedStyle(el).getPropertyValue('--m')))
    await expect.poll(m).toBe(1)
    await dock.locator('.btn[aria-pressed=true]').tap()
    await expect.poll(m).toBe(0)
    await expect(dock).not.toHaveAttribute('data-min', 'true')
    await expect(page).toHaveURL(/#read-evals$/)
  })

  test.describe('reduced motion', () => {
    test.use({ reducedMotion: 'reduce' })
    test('the tab bar jumps between states with no animation frames', async ({ open, page }) => {
      test.skip(!isCompact(page.viewportSize()!.width), 'tab bar is for compact widths')
      await open('read-evals')
      const dock = page.locator('nav[aria-label=Views]')
      for (const y of [400, 1400, 2600, 3800]) {
        await page.evaluate((v) => scrollTo(0, v), y)
        await page.waitForTimeout(120)
      }
      await expect(dock).toHaveAttribute('data-min', 'true')
      expect(await dock.evaluate((el) => getComputedStyle(el).getPropertyValue('--m'))).toBe('1.0000')
    })
  })
})
