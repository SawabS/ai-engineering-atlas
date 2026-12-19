import { test as base, expect, type Page } from '@playwright/test'

export type Mode = 'dark' | 'light'
export type Family = 'tokyo-night' | 'winter-is-coming' | 'github'
export const FAMILIES: Family[] = ['tokyo-night', 'winter-is-coming', 'github']

interface AtlasWindow {
  __atlas: {
    Graph: {
      nodes: { label: string; x: number; y: number; fixed?: boolean }[]
      toS(x: number, y: number): [number, number]
      cam: { z: number }
    }
    Pane: { isOpen(): boolean }
  }
}

/**
 * Every test fails on any console error or uncaught exception, and never touches the network
 * beyond the preview server (fonts are blocked, so system fonts render).
 */
export const test = base.extend<{ mode: Mode; family: Family; errors: string[]; open: (hash?: string) => Promise<Page> }>({
  mode: ['dark', { option: true }],
  family: ['tokyo-night', { option: true }],
  errors: [
    async ({ page, baseURL }, use) => {
      const errors: string[] = []
      // blocked third-party requests log "Failed to load resource"; our own files must never fail
      const origin = new URL(baseURL!).origin
      page.on('response', (r) => {
        if (r.url().startsWith(origin) && r.status() >= 400) errors.push(`${r.status()} ${r.url()}`)
      })
      page.on('console', (m) => {
        if (m.type() === 'error' && !m.text().includes('Failed to load resource')) errors.push(m.text())
      })
      page.on('pageerror', (e) => errors.push('pageerror: ' + e.message))
      await use(errors)
      expect(errors, 'console errors').toEqual([])
    },
    { auto: true },
  ],
  open: async ({ page, mode, family, errors, baseURL }, use) => {
    void errors
    const origin = new URL(baseURL!).origin
    await page.route('**/*', (r) => (r.request().url().startsWith(origin) ? r.continue() : r.abort()))
    await page.addInitScript(
      ([f, m]) => {
        try {
          localStorage.setItem('atlas-theme', f)
          localStorage.setItem('atlas-mode', m)
        } catch {
          /* blocked storage */
        }
      },
      [family, mode],
    )
    await use(async (hash = '') => {
      await page.goto(hash ? '#' + hash.replace(/^#/, '') : './')
      await expect(page.locator('#openSearch')).toBeVisible()
      return page
    })
  },
})

export { expect }

export const isPhone = (w: number) => w <= 680
export const isCompact = (w: number) => w <= 860

/** Screen position of a graph node by label. */
export async function nodePos(page: Page, label: string): Promise<[number, number]> {
  await page.waitForFunction(() => !!(window as unknown as AtlasWindow).__atlas?.Graph)
  return page.evaluate((n) => {
    const G = (window as unknown as AtlasWindow).__atlas.Graph
    const x = G.nodes.find((k) => k.label === n)!
    return G.toS(x.x, x.y)
  }, label)
}

export const paneOpen = (page: Page) => page.evaluate(() => (window as unknown as AtlasWindow).__atlas.Pane.isOpen())
export const camZoom = (page: Page) => page.evaluate(() => (window as unknown as AtlasWindow).__atlas.Graph.cam.z)
export const pinned = (page: Page, label: string) =>
  page.evaluate((n) => !!(window as unknown as AtlasWindow).__atlas.Graph.nodes.find((k) => k.label === n)?.fixed, label)

/** Tap on touch projects, click otherwise. */
export async function press(page: Page, selector: string, touch: boolean) {
  const loc = page.locator(selector).first()
  if (touch) await loc.tap()
  else await loc.click()
}
