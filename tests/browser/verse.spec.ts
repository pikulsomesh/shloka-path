import { expect, type Page } from '@playwright/test'
import { test } from './scroll'

const extra = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth - innerWidth)

test('a verse opens on a page of its own, and leads to the next', async ({ page }) => {
  await page.goto('./#/read/vsn-names-2')
  await page.locator('#vsn-names-2').getByRole('link', { name: 'Verse 2' }).click()
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Verse 2')
  await expect(page.getByRole('main')).toContainText('pūtātmā')
  // The first one is about the words of the verse, the other about the chanting.
  await expect(page.getByRole('link', { name: 'Unreviewed' }).first()).toBeVisible()
  await expect(page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'Read' })).toHaveAttribute('aria-current', 'true')
  await page.getByRole('link', { name: 'Next', exact: true }).click()
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Verse 3')
  await page.getByRole('link', { name: 'Previous' }).click()
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Verse 2')
  await page.getByRole('main').locator('.word').first().click()
  await expect(page.getByRole('dialog')).toContainText('Name 10')
})

test('two scripts stand together on a narrow phone', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 })
  await page.goto('./#/verse/vsn-names-1')
  await page.getByRole('button', { name: 'Reading settings' }).click()
  await page.getByLabel('Script', { exact: true }).selectOption('odia')
  await page.getByText('More choices').click()
  await page.getByLabel('Second script').selectOption('roman')
  await page.keyboard.press('Escape')
  for (const name of ['verse/vsn-names-1', 'read/vsn-names-1', 'ekadashi/read']) {
    await page.goto(`./#/${name}`)
    await page.reload() // The page before it stays in sight until this one is fetched.
    const main = page.getByRole('main')
    await expect(main.locator('[lang=sa-Orya]').filter({ hasText: 'ବିଶ୍ୱଂ' }).first(), name).toBeVisible()
    const second = main.locator('p[lang=sa-Latn]').filter({ hasText: 'viśvaṃ viṣṇur' }).first()
    await expect(second, name).toBeVisible()
    await expect(second, name).toHaveCSS('font-family', /Gentium/)
    expect(await extra(page), name).toBeLessThanOrEqual(0)
  }
})

test('a verse of a text that is still being fetched opens as soon as it is here', async ({ page }) => {
  let arrive = () => {}
  const wait = new Promise<void>((resolve) => { arrive = resolve })
  await page.route(/text-shiva-tandava/, async (route) => {
    await wait
    await route.continue()
  })
  await page.goto('./#/verse/shiva-tandava-2', { waitUntil: 'commit' }) // Safari's engine says that a page has loaded only when its texts are here.
  await expect(page.getByText('Opening…')).toBeVisible()
  const main = page.getByRole('main')
  await expect(main).not.toContainText('Every moment my delight is in him')
  arrive()
  await expect(main).toContainText('Every moment my delight is in him')
  await main.locator('.word').first().click()
  await expect(page.getByRole('dialog')).toContainText('jaṭā')
})
