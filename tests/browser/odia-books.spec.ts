import AxeBuilder from '@axe-core/playwright'
import { expect } from '@playwright/test'
import { test } from './scroll'
import { noteTaps, printTaps } from './taps'

test.beforeEach(({ page }) => noteTaps(page))
test.afterEach(({ page }, info) => printTaps(page, info))

test('an Odia book opens in Odia letters, whatever script is chosen for Sanskrit, and can be changed', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('shloka-path-settings', JSON.stringify({ script: 'tamil', pages: 'scroll' })))
  await page.goto('#/book/lakshmi-purana/1/1')
  const first = page.locator('#block-0')
  await expect(first).toContainText('ନମସ୍ତେ କମଳା ମାଗୋ ସାଗର ଦୁଲ୍ଲଣୀ ।')
  await expect(first.locator('.plain').first()).toHaveAttribute('lang', 'or')
  await expect(page.getByText('Odia', { exact: true })).toBeVisible()
  await page.getByRole('button', { name: 'Language and letters' }).first().click()
  await expect(page.getByRole('dialog').getByRole('button', { name: 'ଓଡ଼ିଆ' })).toBeVisible()
  await expect(page.getByText('Verses in other letters')).toHaveCount(0)
  await page.keyboard.press('Escape')

  await page.getByRole('combobox', { name: 'Letters' }).selectOption('roman')
  await expect(first).toContainText('namaste kamaḷā māgo sāgara dullaṇī ।')
  await expect(first.locator('.plain').first()).toHaveAttribute('lang', 'or-Latn')
  await page.reload()
  await expect(first).toContainText('namaste kamaḷā')
  await page.getByRole('combobox', { name: 'Letters' }).selectOption('devanagari')
  await expect(first).toContainText('नमस्ते कमळा मागो')

  // The choices about Sanskrit spelling would change nothing here.
  await page.getByRole('button', { name: 'Reading settings' }).click()
  await expect(page.getByText('Verse size')).toBeVisible()
  await expect(page.getByText(/Reading marks/)).toHaveCount(0)
})

test('the pages of the Odia books have no accessibility faults and fit the screen', async ({ page }) => {
  for (const path of ['lakshmi-purana', 'lakshmi-purana/1/1', 'odia-bhagabata', 'odia-bhagabata/1/1', 'salabega', 'salabega/1/9']) {
    await page.goto(`#/book/${path}`)
    await expect(page.getByText('Odia', { exact: true })).toBeVisible()
    await expect(page.getByText(/^Loading/)).toHaveCount(0)
    expect((await new AxeBuilder({ page }).analyze()).violations.map(({ id, nodes }) => [id, nodes[0]?.html])).toEqual([])
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
  }
})

test('a chapter of the Odia Bhagabata turns to the next one', async ({ page }) => {
  await page.goto('#/book/odia-bhagabata/10/1')
  await expect(page.locator('#block-0')).toBeVisible()
  // The link is below the whole chapter, and moves when the letters arrive.
  await page.evaluate(() => document.fonts.ready)
  const next = page.getByRole('link', { name: /Chapter 2/ })
  // It is 27,000 pixels down, and Safari's engine needs a moment after such a scroll before a tap lands on it.
  await next.scrollIntoViewIfNeeded()
  await page.waitForTimeout(500)
  await next.click()
  await expect(page.getByRole('heading', { level: 1 })).toContainText('2')
})

test('the long words of the Bhāgabata stay on a narrow phone', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('shloka-path-settings', JSON.stringify({ meanings: 'or', menus: true })))
  await page.setViewportSize({ width: 320, height: 640 })
  await page.goto('#/book/odia-bhagabata/1/1')
  for (const block of [0, 1, 2, 3, 4, 5, 6, 7]) {
    await expect(page.locator(`#block-${block}`)).toBeVisible()
    await page.evaluate(() => document.fonts.ready)
    expect(await page.evaluate(() => document.documentElement.scrollWidth), `page ${block + 1}`).toBeLessThanOrEqual(320)
    await page.keyboard.press('ArrowRight')
  }
})
