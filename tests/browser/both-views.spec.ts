import { expect, test, type Page } from '@playwright/test'

const verse = 'venkatesha-suprabhatam-4'
const both = (page: Page) => page.getByRole('radio', { name: 'Both' })
const overflow = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth - innerWidth)
const saved = (page: Page, settings: object) => page.addInitScript((value) => localStorage.setItem('shloka-path-settings', value), JSON.stringify(settings))

test('one tap above the verse shows it as printed with the easy pieces below, and this stays', async ({ page }) => {
  await page.goto(`./#/read/${verse}`)
  const said = page.locator(`#${verse} .say`)
  await expect(said).toContainText('suprabhāta-maravinda-locane')
  await expect(both(page)).toBeInViewport()
  await both(page).check()
  await expect(said).toContainText(/suprabhātamaravindalocane.*dayānidhe.*suprabhāta-maravinda-locane/s)
  await page.getByRole('button', { name: 'Next', exact: true }).click()
  await expect(page.locator('#venkatesha-suprabhatam-5 .say')).toContainText(/atryādisapta.*atryādi-sapta/s)
  await page.reload()
  await expect(both(page)).toBeChecked()
  // A tap on a word of either copy explains it.
  await page.locator('#venkatesha-suprabhatam-5 .word').first().click()
  await expect(page.getByRole('dialog')).toBeVisible()
})

test('a full screen of verses in both ways never needs scrolling', async ({ page }) => {
  await page.setViewportSize({ width: 900, height: 1000 })
  await saved(page, { view: 'both', pages: 'fit', withMeaning: 'off', script: 'devanagari' })
  await page.goto(`./#/read/${verse}`)
  await expect(page.locator(`#${verse}`)).toBeVisible()
  await page.evaluate(() => document.fonts.ready)
  await expect.poll(() => page.locator('article').count()).toBeGreaterThan(1)
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollHeight - innerHeight)).toBeLessThanOrEqual(1)
})

test('both ways fit a small phone with huge letters', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 })
  for (const script of ['roman', 'devanagari', 'odia']) {
    await page.goto('./#/credits')
    await page.evaluate((value) => localStorage.setItem('shloka-path-settings', value), JSON.stringify({ script, view: 'both', size: 'huge' }))
    for (const address of [`read/${verse}`, `verse/${verse}`, 'book/bhagavata/1/1/3']) {
      await page.goto(`./#/${address}`)
      await page.reload()
      await expect(page.locator('.again').first(), address).toBeAttached()
      expect(await overflow(page), `${address} ${script}`).toBeLessThanOrEqual(0)
    }
  }
})

test('the choice is in Settings too, and reaches a book with word breaks and the download page', async ({ page }) => {
  await page.goto('./#/settings')
  await both(page).check()
  await page.goto('./#/book/bhagavata/1/1/3')
  await expect(page.locator('.block')).toContainText(/nigamakalpa.*nigama-kalpa/s)
  await page.goto('./#/print/venkatesha-suprabhatam')
  await expect(page.getByRole('group', { name: 'Lines' }).getByRole('radio', { name: 'Both' })).toBeChecked()
  await expect(page.locator('.pages article').nth(1)).toContainText(/garuḍadhvaja.*garuḍa-dhvaja/s)
})

test('a low screen full of verses keeps its room, and has the choice behind the gear', async ({ page }) => {
  await page.setViewportSize({ width: 393, height: 659 })
  await saved(page, { pages: 'fit', withMeaning: 'off' })
  await page.goto('./#/read/vsn-names-43')
  await expect(page.locator('#vsn-names-44')).toBeVisible()
  await expect(both(page)).toBeHidden()
  await page.getByRole('button', { name: 'Reading settings' }).click()
  await both(page).check()
  await expect(page.locator('#vsn-names-43 .again')).toBeAttached()
})
