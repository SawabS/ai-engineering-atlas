import type { Page } from '@playwright/test'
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
    // minimised, the dock is a circle with the active tab and its icon on its centre
    const geo = await dock.evaluate((el) => {
      const c = (x: Element) => {
        const r = x.getBoundingClientRect()
        return { cx: r.x + r.width / 2, cy: r.y + r.height / 2, w: r.width, h: r.height }
      }
      const btn = el.querySelector('.btn[aria-pressed=true]')!
      return { nav: c(el), btn: c(btn), icon: c(btn.querySelector('svg')!) }
    })
    expect(Math.abs(geo.nav.w - geo.nav.h)).toBeLessThan(0.5)
    for (const k of ['btn', 'icon'] as const) {
      expect(Math.abs(geo[k].cx - geo.nav.cx)).toBeLessThan(0.5)
      expect(Math.abs(geo[k].cy - geo.nav.cy)).toBeLessThan(0.5)
    }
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

test.describe('liquid capsule', () => {
  /** Press on the capsule, move horizontally in small paced steps, release. */
  async function drag(page: Page, dx: number, { step = 4, pause = 12 } = {}) {
    const box = (await page.locator('#openSearch').boundingBox())!
    const x = box.x + box.width / 2
    const y = box.y + box.height / 2
    await page.mouse.move(x, y)
    await page.mouse.down()
    const n = Math.max(1, Math.round(Math.abs(dx) / step))
    for (let i = 1; i <= n; i++) {
      await page.mouse.move(x + (dx * i) / n, y)
      await page.waitForTimeout(pause)
    }
    await page.mouse.up()
  }
  const pageY = (page: Page) => page.evaluate(() => scrollY)

  test('scrubbing moves the page and the section label', async ({ open, page }) => {
    await open('read-evals')
    await expect(page.locator('#ctxS')).toHaveText('Chapter overview')
    await drag(page, 90)
    await expect.poll(() => pageY(page)).toBeGreaterThan(300)
    await expect(page.locator('#ctxS')).not.toHaveText('Chapter overview')
    await expect(page.locator('#pal')).not.toHaveAttribute('open', '')
    // the slider and the label agree (poll: the release may still be gliding)
    await expect
      .poll(async () => (await page.locator('#scrub').getAttribute('aria-valuetext')) === (await page.locator('#ctxS').textContent()))
      .toBe(true)
    expect(Number(await page.locator('#scrub').getAttribute('aria-valuenow'))).toBeGreaterThan(0)
  })

  test('tap vs drag: a 5 px move opens the navigator, a 20 px drag scrubs', async ({ open, page }) => {
    await open('read-evals')
    await drag(page, 5, { step: 5 })
    await expect(page.locator('#pal')).toHaveAttribute('open', '')
    expect(await pageY(page)).toBe(0)
    await page.keyboard.press('Escape')
    await expect(page.locator('#pal')).not.toHaveAttribute('open', '')
    await drag(page, 20)
    await expect.poll(() => pageY(page)).toBeGreaterThan(0)
    await page.waitForTimeout(400)
    await expect(page.locator('#pal')).not.toHaveAttribute('open', '')
  })

  test('the slider steps by section with arrows, Home and End', async ({ open, page }) => {
    await open('read-evals')
    const slider = page.locator('#scrub')
    await expect(slider).toHaveAttribute('role', 'slider')
    await expect(slider).toHaveAttribute('aria-valuenow', '0')
    await expect(slider).toHaveAttribute('aria-valuetext', 'Chapter overview')
    const max = await slider.getAttribute('aria-valuemax')
    await slider.focus()
    await page.keyboard.press('ArrowRight')
    await expect(slider).toHaveAttribute('aria-valuenow', '1')
    await expect(slider).toHaveAttribute('aria-valuetext', (await page.locator('#ctxS').textContent())!)
    await expect(page.locator('#ctxS')).not.toHaveText('Chapter overview')
    expect(await pageY(page)).toBeGreaterThan(200)
    await page.keyboard.press('ArrowRight')
    await expect(slider).toHaveAttribute('aria-valuenow', '2')
    await page.keyboard.press('ArrowLeft')
    await expect(slider).toHaveAttribute('aria-valuenow', '1')
    await page.keyboard.press('End')
    await expect(slider).toHaveAttribute('aria-valuenow', max!)
    await page.keyboard.press('Home')
    await expect(slider).toHaveAttribute('aria-valuenow', '0')
    await expect(slider).toHaveAttribute('aria-valuetext', 'Chapter overview')
    await expect.poll(() => pageY(page)).toBe(0)
    await expect(slider).toBeFocused()
  })

  test('the surface ripples in many places while scrolling and settles back to its meniscus', async ({ open, page }) => {
    await open('read-agents')
    const body = page.locator('#fillwrap [data-lq=body]')
    // the surface: x of every point down the edge, from the path's segment ends
    const xs = (d: string | null) => [...(d ?? '').matchAll(/[LC](?:[-\d.]+ ){0,4}(-?[\d.]+) (-?[\d.]+)/g)].slice(0, -1).map((m) => +m[1])
    await page.evaluate(() => scrollTo(0, (document.documentElement.scrollHeight - innerHeight) * 0.35))
    let rest = ''
    await expect
      .poll(async () => {
        const d = await body.getAttribute('d')
        const same = d === rest
        rest = d ?? ''
        await page.waitForTimeout(150)
        return same
      })
      .toBe(true)
    const restX = xs(rest)
    expect(restX.length).toBeGreaterThan(5)
    // a momentum fling, one scroll per frame, sampling the surface as it goes
    const ds = await page.evaluate(
      () =>
        new Promise<string[]>((res) => {
          const out: string[] = []
          const el = document.querySelector('#fillwrap [data-lq=body]')!
          let v = 2600
          let y = scrollY
          let last = performance.now()
          const step = (t: number) => {
            y += (v * (t - last)) / 1000
            v *= Math.pow(0.998, t - last)
            last = t
            scrollTo(0, y)
            out.push(el.getAttribute('d') ?? '')
            if (v > 300) requestAnimationFrame(step)
            else res(out)
          }
          requestAnimationFrame(step)
        }),
    )
    const bend = Math.max(...ds.map((d) => Math.max(...xs(d).map((x, i) => Math.abs(x - restX[i])))))
    expect(bend).toBeGreaterThan(1.5)
    // it bends in many places at once: count the turning points down the edge (the rest bow has 1)
    const turns = (x: number[]) => {
      let n = 0
      let s0 = 0
      for (let i = 1; i < x.length; i++) {
        const dx = x[i] - x[i - 1]
        if (Math.abs(dx) < 0.05) continue
        const s1 = Math.sign(dx)
        if (s0 && s1 !== s0) n++
        s0 = s1
      }
      return n
    }
    expect(turns(restX)).toBe(1)
    expect(Math.max(...ds.map((d) => turns(xs(d))))).toBeGreaterThanOrEqual(4)
    // once the page stops, the surface sloshes back to exactly its rest shape and the loop ends
    await expect.poll(() => body.getAttribute('d'), { timeout: 4000 }).toBe(rest)
    const moved = await page.evaluate(
      () =>
        new Promise<boolean>((res) => {
          const el = document.querySelector('#fillwrap [data-lq=body]')!
          const d0 = el.getAttribute('d')
          setTimeout(() => res(el.getAttribute('d') !== d0), 300)
        }),
    )
    expect(moved).toBe(false)
    const [lvl, want] = await page.evaluate(() => [
      Number(document.getElementById('fillwrap')!.style.getPropertyValue('--p')),
      scrollY / (document.documentElement.scrollHeight - innerHeight),
    ])
    expect(Math.abs(lvl - want)).toBeLessThan(0.002)
  })

  test('the graph shows no fill and the table fills with progress', async ({ open, page }) => {
    await open('table')
    const p = () => page.locator('#fillwrap').evaluate((el) => Number(el.style.getPropertyValue('--p')))
    await page.evaluate(() => scrollTo(0, document.documentElement.scrollHeight))
    await expect.poll(p).toBeGreaterThan(0.99)
    await expect(page.locator('#scrub')).toHaveCount(0)
    await page.evaluate(() => (location.hash = 'graph'))
    await expect.poll(p).toBe(0)
    await expect.poll(() => page.locator('#fillwrap').evaluate((el) => getComputedStyle(el).opacity)).toBe('0')
  })

  test.describe('reduced motion', () => {
    test.use({ reducedMotion: 'reduce' })
    test('a flat fill with no wave and no animation', async ({ open, page }) => {
      await open('read-evals')
      await expect(page.locator('#fillwrap [data-lq=flat]')).toHaveCount(1)
      await expect(page.locator('#fillwrap [data-wave]')).toHaveCount(0)
      await page.evaluate(() => scrollTo(0, (document.documentElement.scrollHeight - innerHeight) / 2))
      // no spring: the level is already at the scroll position
      const [lvl, want] = await page.evaluate(
        () =>
          new Promise<[number, number]>((r) =>
            requestAnimationFrame(() =>
              r([
                Number(document.getElementById('fillwrap')!.style.getPropertyValue('--p')),
                scrollY / (document.documentElement.scrollHeight - innerHeight),
              ]),
            ),
          ),
      )
      expect(Math.abs(lvl - want)).toBeLessThan(0.002)
      expect(await page.locator('#fillwrap').evaluate((el) => el.getAnimations({ subtree: true }).length)).toBe(0)
    })
  })
})

test.describe('reading time, position and progress', () => {
  test('every section shows its reading time', async ({ open, page }) => {
    await open('read-evals')
    const secs = page.locator('section[data-concept]')
    const n = await secs.count()
    expect(n).toBeGreaterThan(10)
    await expect(secs.filter({ hasText: /\d+ (sec|min) read/ })).toHaveCount(n)
  })

  test('a chapter reopens where the reader left it', async ({ open, page }) => {
    await open('read-evals')
    await page.evaluate(() => {
      document.getElementById('c-llm-as-a-judge')!.scrollIntoView()
      scrollBy(0, 40)
    })
    await expect(page.locator('#ctxS')).toHaveText('LLM as a Judge')
    const y = await page.evaluate(() => scrollY)
    await expect
      .poll(() => page.evaluate(() => JSON.parse(localStorage.getItem('atlas-read') || '{}').evals?.s))
      .toBe('c-llm-as-a-judge')
    await page.evaluate(() => (location.hash = 'read-rag'))
    await expect(page.locator('#ctxK')).toHaveText('03 · RAG')
    await expect.poll(() => page.evaluate(() => scrollY)).toBe(0)
    await page.evaluate(() => (location.hash = 'read-evals'))
    await expect(page.locator('#ctxS')).toHaveText('LLM as a Judge')
    expect(Math.abs((await page.evaluate(() => scrollY)) - y)).toBeLessThan(4)
    await expect(page.getByText('Resumed at LLM as a Judge').first()).toBeVisible()
    // a concept link still lands on its concept
    await page.evaluate(() => (location.hash = 'c-rubric-scoring'))
    await expect(page.locator('#ctxS')).toHaveText('Rubric Scoring')
  })

  test('blocked storage does not break reading', async ({ open, page }) => {
    await page.addInitScript(() => {
      const no = () => {
        throw new DOMException('blocked', 'SecurityError')
      }
      Storage.prototype.getItem = no
      Storage.prototype.setItem = no
    })
    await open('read-evals')
    await page.evaluate(() => document.getElementById('c-llm-as-a-judge')!.scrollIntoView())
    await expect(page.locator('#ctxS')).toHaveText('LLM as a Judge')
    await page.waitForTimeout(400)
    await page.evaluate(() => (location.hash = 'read-rag'))
    await expect(page.locator('#ctxK')).toHaveText('03 · RAG')
  })

  test('the navigator shows reading progress on each chapter', async ({ open, page, hasTouch }) => {
    await open('read-evals')
    await page.evaluate(() => scrollTo(0, document.documentElement.scrollHeight))
    await expect
      .poll(() => page.evaluate(() => JSON.parse(localStorage.getItem('atlas-read') || '{}').evals?.p))
      .toBe(1)
    await (hasTouch ? page.locator('#openSearch').tap() : page.locator('#openSearch').click())
    await expect(page.locator('#pal')).toHaveAttribute('open', '')
    const tab = page.locator('#paltabs .swb[data-v=chap]')
    await (hasTouch ? tab.tap() : tab.click())
    const evals = page.locator('#palres [role=option]').filter({ hasText: 'Evals' })
    await expect(evals).toContainText('100% read')
    await expect(evals.locator('svg circle')).toHaveCount(3)
    await expect(page.locator('#palres [role=option]').filter({ hasText: 'Python' })).not.toContainText('% read')
  })
})

test.describe('call-out cards', () => {
  test('the summary is a raised card that tilts in on scroll and lights under the pointer', async ({ open, page, hasTouch }) => {
    await open('read-agents')
    const card = page.locator('#c-the-agent-loop [data-card]')
    await card.scrollIntoViewIfNeeded()
    const st = await card.evaluate((el) => {
      const cs = getComputedStyle(el)
      const anim = el.getAnimations()[0] as CSSAnimation | undefined
      return {
        radius: parseFloat(cs.borderTopLeftRadius),
        shadows: cs.boxShadow.split(/,(?![^(]*\))/).length,
        timeline: anim?.timeline?.constructor.name ?? null,
        viewTimelines: 'ViewTimeline' in window,
      }
    })
    expect(st.radius).toBeGreaterThanOrEqual(12)
    // no vertical line: no side border, and no drawn bar beside the text
    const line = await card.evaluate((el) => {
      const cs = getComputedStyle(el)
      const before = getComputedStyle(el, '::before')
      return { side: cs.borderLeftWidth !== cs.borderTopWidth, bar: before.content !== 'none' && before.content !== 'normal' }
    })
    expect(line).toEqual({ side: false, bar: false })
    expect(st.shadows).toBeGreaterThanOrEqual(4)
    // the entrance tilt is a scroll-driven animation where the browser has view timelines
    if (st.viewTimelines) expect(st.timeline).toBe('ViewTimeline')
    // a pointer (or a tap on touch) lights the card
    const b = (await card.boundingBox())!
    if (hasTouch) await page.touchscreen.tap(b.x + b.width / 2, b.y + b.height / 2)
    else await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2)
    await expect(card).toHaveClass(/\blit\b/)
  })

  test.describe('reduced motion', () => {
    test.use({ reducedMotion: 'reduce' })
    test('the card stays still', async ({ open, page }) => {
      await open('read-agents')
      const card = page.locator('#c-the-agent-loop [data-card]')
      await card.scrollIntoViewIfNeeded()
      expect(await card.evaluate((el) => el.getAnimations().length)).toBe(0)
      expect(await card.evaluate((el) => getComputedStyle(el).transform)).toBe('none')
    })
  })
})
