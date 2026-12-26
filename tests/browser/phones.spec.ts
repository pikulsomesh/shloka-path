import { expect, type Page } from '@playwright/test'
import { test } from './scroll'

test.beforeEach(({ browserName }) => test.skip(browserName !== 'chromium', 'Only Chromium can imitate the camera, the clock and the gesture bar'))

/** The parts of the screen that the phone keeps for itself. */
interface Edges { top?: number; right?: number; bottom?: number; left?: number; bottomMax?: number }

async function keepEdges(page: Page, { top = 0, right = 0, bottom = 0, left = 0, bottomMax = bottom }: Edges) {
  const devtools = await page.context().newCDPSession(page)
  await devtools.send('Emulation.setSafeAreaInsetsOverride', { insets: { top, right, bottom, left, topMax: top, rightMax: right, bottomMax, leftMax: left } })
}

const pages = ['today', 'read/vsn-names-43', 'read', 'listen', 'listen/now', 'practise/vsn-names-1', 'drive', 'ekadashi/read', 'settings']

/** Text outside the part of the screen that is free, counted from the left and the right. */
const outside = (page: Page, left: number, right: number) =>
  page.evaluate(
    ([left, right]) =>
      [...document.querySelectorAll<HTMLElement>('header *, nav *, main *')]
        .filter((element) => [...element.childNodes].some((node) => node.nodeType === Node.TEXT_NODE && node.nodeValue!.trim()))
        .filter((element) => element.checkVisibility({ visibilityProperty: true, contentVisibilityAuto: true }) && getComputedStyle(element).clipPath === 'none')
        .filter((element) => {
          const { x, right: end, width } = element.getBoundingClientRect()
          return width > 0 && (x < left - 1 || end > innerWidth - right + 1)
        })
        .map((element) => element.textContent!.trim().slice(0, 30)),
    [left, right] as const,
  )

test('text keeps clear of the camera when the phone is on its side', async ({ page }) => {
  await page.setViewportSize({ width: 874, height: 402 })
  await keepEdges(page, { left: 62, right: 62, bottom: 20 })
  for (const place of pages) {
    await page.goto(`./#/${place}`)
    await expect(page.locator('main').locator('a, button').first()).toBeVisible()
    expect(await outside(page, 62, 62), place).toEqual([])
  }
})

test('the choices in Read stay below the clock, and a link to a verse lands below them', async ({ page }) => {
  await page.setViewportSize({ width: 402, height: 874 })
  await keepEdges(page, { top: 62, bottom: 34 })
  await page.goto('./#/read/vsn-names-43')
  const row = page.locator('.views')
  await expect.poll(async () => Math.round((await row.boundingBox())!.y)).toBe(62)
  const verse = page.locator('#vsn-names-43')
  const gap = async () => Math.round((await verse.boundingBox())!.y - (await row.boundingBox())!.y - (await row.boundingBox())!.height)
  await expect.poll(gap).toBeGreaterThanOrEqual(0)
  expect(await gap()).toBeLessThan(12)
  // The place that is saved is the verse just below the choices.
  await expect.poll(() => page.evaluate(() => history.state?.place?.id)).toBe('vsn-names-43')
})

test('the menu clears the gesture bar and never changes the length of the page', async ({ page }) => {
  await page.setViewportSize({ width: 414, height: 921 })
  await page.goto('./#/credits') // Nothing on this page arrives later.
  await expect(page.locator('main h1')).toBeVisible()
  const menu = page.getByRole('navigation', { name: 'Main' })
  const label = menu.getByRole('link', { name: 'Home' }).locator('svg')
  const length = () => page.evaluate(() => document.documentElement.scrollHeight)
  await keepEdges(page, { bottom: 24 })
  await expect.poll(async () => { const box = (await label.boundingBox())!; return box.y + box.height }).toBeLessThanOrEqual(921 - 24)
  const before = await length()
  // Chrome while its own bar is showing: nothing is covered now, and up to 24 pixels will be.
  await keepEdges(page, { bottom: 0, bottomMax: 24 })
  await expect.poll(async () => { const box = (await menu.boundingBox())!; return box.y + box.height }).toBe(921 + 24)
  expect(await length()).toBe(before)
})

for (const [phone, width, height] of [['the outer screen of a folding phone', 323, 792], ['a small phone', 320, 640], ['a low-cost Galaxy', 360, 800], ['a phone of the usual width', 412, 850]] as const) {
  test(`everything fits on ${phone}`, async ({ page }) => {
    await page.setViewportSize({ width, height })
    for (const place of pages) {
      await page.goto(`./#/${place}`)
      await expect(page.locator('main').locator('a, button').first()).toBeVisible()
      expect(await page.evaluate(() => document.documentElement.scrollWidth), place).toBeLessThanOrEqual(width)
    }
    await page.goto('./#/read/text/vsn')
    // The choices fold into a list, and share one row with the buttons.
    const row = page.locator('.views .row')
    await expect(row.getByRole('combobox', { name: 'View' }).locator('option')).toHaveText(['Easy to say', 'As printed', 'Both', 'By meaning'])
    expect((await row.boundingBox())!.height).toBeLessThan(60)
    await row.getByRole('combobox', { name: 'View' }).selectOption('both')
    await expect(page.locator('#vsn-names-1')).toContainText(/viṣṇurvaṣaṭkāro.*viṣṇur-vaṣaṭ-kāro/s)
  })
}
