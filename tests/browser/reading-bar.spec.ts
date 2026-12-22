import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'
import { pick } from './letters'

test.describe('the bar of a reading page', () => {
  const bar = (page: Page) => page.locator('.tools')
  const MEANING = 'Let one meditate on Viṣṇu'

  test('choosing Odia letters brings the Odia meaning, explanation and words, and Roman brings the English back', async ({ page }) => {
    await page.goto('./#/read/vsn-prayers-1')
    await expect(page.getByText(MEANING)).toBeVisible()
    await pick(page, bar(page), { letters: 'ଓଡ଼ିଆ' })
    const means = page.locator('article .means')
    await expect(means.locator('.meaning').first()).toHaveText(/^[\u0b00-\u0b7f]/)
    await expect(page.getByText(MEANING)).toHaveCount(0)
    for (const text of await means.locator('.meaning, .meaning + p').allInnerTexts()) if (text.trim()) expect(text).toMatch(/[\u0b00-\u0b7f]/)
    await expect(page.locator('html')).toHaveAttribute('lang', 'en')
    await page.reload()
    await expect(means.locator('.meaning').first()).toHaveText(/^[\u0b00-\u0b7f]/)
    await pick(page, bar(page), { letters: 'English letters' })
    await expect(page.getByText(MEANING)).toBeVisible()
  })

  test('the language is changed from the bar, and then stays when the script changes', async ({ page }) => {
    await page.goto('./#/read/vsn-prayers-1')
    await pick(page, bar(page), { language: 'हिन्दी' })
    await expect(page.locator('html')).toHaveAttribute('lang', 'hi')
    await expect(page.locator('article .meaning').first()).toHaveText(/^[\u0900-\u097f]/)
    await pick(page, bar(page), { letters: 'ଓଡ଼ିଆ' })
    await expect(page.locator('article .meaning').first()).toHaveText(/^[\u0900-\u097f]/)
  })

  test('the gear opens the settings without scrolling on a laptop, and a tap elsewhere closes them', async ({ page, isMobile }) => {
    await page.goto('./#/read/vsn-prayers-1')
    const gear = page.getByRole('button', { name: 'Reading settings' })
    await gear.click()
    const panel = page.locator('.panel')
    await expect(panel.getByRole('heading', { name: 'Language and letters' })).toBeVisible()
    if (!isMobile) expect(await panel.evaluate((box) => box.scrollHeight - box.clientHeight)).toBeLessThanOrEqual(0)
    await page.getByRole('heading', { level: 1 }).click()
    await expect(panel).toBeHidden()
    await expect(gear).toHaveAttribute('aria-expanded', 'false')
  })
})

test('nothing in the bar of a reading page lies over its neighbour', async ({ page }) => {
  await page.goto('./#/read/vsn-names-43')
  for (const width of [320, 360, 412, 820, 1280]) {
    await page.setViewportSize({ width, height: 800 })
    const under = await page.evaluate(() => [...document.querySelectorAll('.tools > :not(.panel)')].map((each) => {
      const { left, top, width, height } = each.getBoundingClientRect()
      return [2, width / 2, width - 2].every((x) => each.contains(document.elementFromPoint(left + x, top + height / 2)))
    }))
    expect(under, String(width)).toEqual([true, true])
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0)
  }
})

for (const theme of ['light', 'dark']) {
  test(`the open settings of a reading page can be read and used, in ${theme} colours`, async ({ page }) => {
    await page.addInitScript((theme) => localStorage.setItem('shloka-path-settings', JSON.stringify({ theme, script: 'odia' })), theme)
    await page.goto('./#/read/vsn-prayers-1')
    await page.getByRole('button', { name: 'Reading settings' }).click()
    await page.getByText('More choices').click()
    const { violations } = await new AxeBuilder({ page }).include('.head').withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).analyze()
    expect(violations.map(({ id, nodes }) => `${id} at ${nodes[0]?.target}`)).toEqual([])
  })
}

test('the meaning of the open text does not wait for the other texts', async ({ page, context }) => {
  // Every other file of translations is held back.
  await context.route(/assets\/meanings-or-(?!vsn-)/, () => {})
  await page.goto('./#/read/vsn-prayers-1')
  await expect(page.locator('article .meaning').first()).toBeVisible()
  await pick(page, page.locator('.tools'), { language: 'ଓଡ଼ିଆ' })
  await expect(page.locator('article .meaning').first()).toHaveText(/^[\u0b00-\u0b7f]/)
  await expect(page.locator('article li .meaning').first()).toHaveText(/[\u0b00-\u0b7f]/)
})
