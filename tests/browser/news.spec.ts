import { expect, test, type Page } from '@playwright/test'
import news from '../../content/news.json' with { type: 'json' }

const SEEN = 'shloka-path-news'
const line = (page: Page) => page.getByRole('link', { name: 'See what is new' })
/** As the browser is left by a version of the app from before there were notes. */
const usedBefore = (page: Page) =>
  page.addInitScript(() => { if (!localStorage.getItem('shloka-path-settings')) localStorage.setItem('shloka-path-settings', '{"size":"medium"}') })

test('somebody new is not told what is new, on the first visit or the second', async ({ page }) => {
  await page.goto('./')
  await expect(page.locator('[data-offline]')).toBeVisible()
  await expect(line(page)).toHaveCount(0)
  await page.reload()
  await expect(page.locator('[data-offline]')).toBeVisible()
  await expect(line(page)).toHaveCount(0)
})

test('after an update Today says so in one line, until the notes have been opened', async ({ page }) => {
  await usedBefore(page)
  await page.goto('./')
  await expect(page.getByText(`New: ${news.releases[0]!.notes[0]!.title}.`)).toBeVisible()
  await line(page).click()
  await expect(page.getByRole('heading', { level: 1, name: 'What is new and next' })).toBeVisible()
  await page.goBack()
  await expect(page.getByRole('heading', { level: 1, name: 'Today' })).toBeVisible()
  await expect(line(page)).toHaveCount(0)
  await page.reload()
  await expect(page.locator('[data-offline]')).toBeVisible()
  await expect(line(page)).toHaveCount(0)
})

test('the line can be put away, and returns with the next release', async ({ page }) => {
  await usedBefore(page)
  await page.goto('./')
  await page.getByRole('button', { name: 'Hide' }).click()
  await expect(line(page)).toHaveCount(0)
  await page.reload()
  await expect(page.locator('[data-offline]')).toBeVisible()
  await expect(line(page)).toHaveCount(0)
  await page.evaluate((key) => localStorage.setItem(key, 'an-older-release'), SEEN)
  await page.reload()
  await expect(line(page)).toBeVisible()
})

for (const from of ['status', 'help/features']) {
  test(`every line on ${from} opens a page that exists`, async ({ page }) => {
    await page.goto(`./#/${from}`)
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
    const lists = from === 'status' ? page.locator('main li a') : page.locator('#help-features a')
    const links = await lists.evaluateAll((all) => [...new Set(all.map((each) => each.getAttribute('href')!))])
    expect(links.length).toBeGreaterThan(15)
    for (const href of links) {
      await page.goto(`./${href}`)
      const heading = page.getByRole('heading', { level: 1 }).or(page.locator('main'))
      await expect(heading.first(), href).toBeVisible()
      // An address the app does not know opens Today.
      await expect(page.getByRole('heading', { level: 1, name: 'Today' }), href).toHaveCount(0)
    }
  })
}

test('the notes and the list of features fit a narrow phone in Hindi and Odia', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 })
  for (const meanings of ['hi', 'or']) {
    await page.goto('./#/today')
    await page.evaluate((saved) => { localStorage.setItem('shloka-path-settings', saved); localStorage.setItem('shloka-path-news', 'older') }, JSON.stringify({ meanings, menus: 'on', size: 'huge' }))
    await page.reload()
    await expect(page.locator('main a[href="#/status"]')).toHaveText(/[\u0900-\u0b7f]/)
    for (const route of ['today', 'status', 'help/features']) {
      await page.goto(`./#/${route}`)
      await expect(page.getByRole('heading', { level: 1 })).toHaveText(/[\u0900-\u0b7f]/)
      expect(await page.evaluate(() => document.documentElement.scrollWidth), `${meanings} ${route}`).toBeLessThanOrEqual(320)
    }
  }
})
