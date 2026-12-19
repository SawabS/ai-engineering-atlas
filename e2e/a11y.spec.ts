import AxeBuilder from '@axe-core/playwright'
import { FAMILIES, expect, test } from './fixtures'

/** axe-core against WCAG 2.2 AA rules (colour contrast included) in all three themes, light and dark, on each view. */
const TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']

for (const family of FAMILIES)
for (const mode of ['dark', 'light'] as const) {
  test.describe(`accessibility, ${family} ${mode}`, () => {
    test.use({ family, mode })
    for (const hash of ['graph', 'table', 'read-agents']) {
      test(`#${hash} has no axe violations`, async ({ open, page }) => {
        await open(hash)
        // let entrance animations finish so colours are final
        await page.waitForTimeout(800)
        const r = await new AxeBuilder({ page }).withTags(TAGS).analyze()
        const summary = r.violations.map((v) => `${v.id} (${v.impact}): ${v.nodes.length} × ${v.nodes[0]?.target.join(' ')}`)
        expect(summary).toEqual([])
      })
    }
  })
}
