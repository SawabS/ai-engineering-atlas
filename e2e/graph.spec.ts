import { camZoom, expect, isCompact, nodePos, paneOpen, pinned, test } from './fixtures'

test.describe('graph', () => {
  test('a node opens the inspector and Esc closes it', async ({ open, page, hasTouch }) => {
    await open('graph')
    const [x, y] = await nodePos(page, isCompact(page.viewportSize()!.width) ? 'Tool Calling' : 'Prompt Caching')
    if (hasTouch) await page.touchscreen.tap(x, y)
    else await page.mouse.click(x, y)
    await expect.poll(() => paneOpen(page)).toBe(true)
    await expect(page.locator('#pane')).toHaveAttribute('aria-hidden', 'false')
    await expect(page.locator('#pane dl')).toContainText('degree')
    await page.keyboard.press('Escape')
    await expect.poll(() => paneOpen(page)).toBe(false)
  })

  test('hover card and community inspector', async ({ open, page, hasTouch }) => {
    test.skip(hasTouch, 'hover is a mouse interaction')
    await open('graph')
    const [x, y] = await nodePos(page, 'Prompt Caching')
    await page.mouse.move(x, y)
    await expect(page.locator('#gcard h3')).toHaveText('Prompt Caching')
    await expect(page.locator('#gcard')).toBeVisible()
    const [hx, hy] = await nodePos(page, 'Agents')
    await page.mouse.click(hx, hy)
    await expect(page.locator('#pane h2')).toContainText('Agents.')
    await expect(page.locator('#pane dl')).toContainText(':Category')
  })

  test('drag pins a node and the wheel zooms', async ({ open, page, hasTouch }) => {
    test.skip(hasTouch, 'mouse gestures')
    await open('graph')
    const [x, y] = await nodePos(page, 'Embeddings')
    await page.mouse.move(x, y)
    await page.mouse.down()
    await page.mouse.move(x + 120, y + 60, { steps: 8 })
    await page.mouse.up()
    await expect.poll(() => pinned(page, 'Embeddings')).toBe(true)
    const z0 = await camZoom(page)
    await page.mouse.move(700, 450)
    await page.mouse.wheel(0, -400)
    await expect.poll(() => camZoom(page)).toBeGreaterThan(z0 * 1.4)
  })

  test('communities toggle and the label switch', async ({ open, page, hasTouch }) => {
    await open('graph')
    const chip = page.locator('#legendChips .pill').nth(1)
    await expect(chip).toHaveAttribute('aria-pressed', 'true')
    if (hasTouch) await chip.tap()
    else await chip.click()
    await expect(chip).toHaveAttribute('aria-pressed', 'false')
    const labels = page.locator('#labelsBtn')
    if (hasTouch) await labels.tap()
    else await labels.click()
    await expect(labels).toHaveAttribute('aria-pressed', 'true')
    await expect(page.locator('.toast')).toHaveText('Showing every label')
  })

  test.describe('reduced motion', () => {
    test.use({ reducedMotion: 'reduce' })
    test('springs settle at once and gestures still work', async ({ open, page, hasTouch }) => {
      test.skip(hasTouch, 'mouse gestures')
      await open('graph')
      const [x, y] = await nodePos(page, 'Embeddings')
      await page.mouse.move(x, y)
      await page.mouse.down()
      await page.mouse.move(x + 80, y + 40, { steps: 6 })
      await page.mouse.up()
      expect(await pinned(page, 'Embeddings')).toBe(true)
      // with reduced motion the camera jumps to its target in the same task, no animation frames
      const z0 = await camZoom(page)
      const z1 = await page.evaluate(() => {
        document.getElementById('zIn')!.click()
        return (window as unknown as { __atlas: { Graph: { cam: { z: number } } } }).__atlas.Graph.cam.z
      })
      expect(z1).toBeCloseTo(z0 * 1.35, 3)
    })
  })
})
