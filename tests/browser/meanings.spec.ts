import { expect, type Page } from '@playwright/test'
import { test as base } from './scroll'
import AxeBuilder from '@axe-core/playwright'
import { serveCopy } from './site'

const test = base.extend<{ site: Awaited<ReturnType<typeof serveCopy>> }>({
  site: async ({}, use) => {
    const site = await serveCopy()
    await use(site)
    site.close()
  },
})

/** The menus follow the language too. These tests read them in English. */
const keepEnglishMenus = (page: Page) => page.locator('.tick input').uncheck()

test('meanings in Odia, beside Sanskrit in Roman, are labelled and work offline', async ({ page, context, site }) => {
  const translations = () => [...new Set(site.requests.filter((path) => path.startsWith('assets/meanings-')))]
  const open = async () => {
    await page.goto(`${site.url}#/read/vsn-names-1`)
    await page.reload()
  }
  await page.goto(site.url)
  await expect(page.locator('[data-offline=ready]')).toBeVisible({ timeout: 20_000 })
  expect(translations()).toEqual([])
  await page.goto(`${site.url}#/settings`)
  await page.getByLabel('Language', { exact: true }).selectOption({ label: 'ଓଡ଼ିଆ · Odia' })
  await keepEnglishMenus(page)
  await expect(page.getByText('no Odia reader has checked them')).toBeVisible()
  const files = site.list('assets').filter((path) => path.includes('/meanings-or-'))
  expect(files.length).toBeGreaterThan(3)
  const kept = () => page.evaluate(async () => (await (await caches.open('shloka-path-fonts')).keys()).map(({ url }) => url))
  await expect.poll(async () => (await kept()).filter((url) => url.includes('/meanings-or-')).length, { timeout: 20_000 }).toBe(files.length)
  expect(translations().every((path) => path.startsWith('assets/meanings-or-'))).toBe(true)

  await context.setOffline(true)
  await open()
  const verse = page.locator('#vsn-names-1')
  await page.getByRole('radio', { name: 'By meaning' }).check()
  await expect(verse).toContainText('ସମଗ୍ର ଜଗତ')
  await expect(verse).toContainText('viśvam')
  await expect(verse.getByRole('link', { name: 'Unreviewed translation' })).toBeVisible()
  await verse.getByText('Meaning and explanation').click()
  await expect(verse.locator('details [lang=or]')).toHaveCount(2)
  await verse.getByRole('button', { name: 'viśvam' }).click()
  await expect(page.getByText('In English: The universe.')).toBeVisible()
  await expect(page.getByRole('dialog').locator('p [lang=or]')).toHaveCount(2)
})

test('a language that cannot be downloaded leaves English and says so', async ({ page, site }) => {
  for (const file of site.list('assets').filter((path) => path.includes('/meanings-hi-'))) site.remove(file)
  await page.goto(`${site.url}#/settings`)
  await page.getByLabel('Language', { exact: true }).selectOption('hi')
  await keepEnglishMenus(page)
  await expect(page.getByText('This language could not be downloaded')).toBeVisible()
})

test('English that has no translation yet is not called a translation', async ({ page, site }) => {
  const empty = JSON.stringify({ verses: {}, names: {}, words: {} })
  for (const file of site.list('assets').filter((path) => path.includes('/meanings-hi-'))) site.write(file, empty)
  site.release()
  await page.goto(`${site.url}#/settings`)
  await page.getByLabel('Language', { exact: true }).selectOption('hi')
  await keepEnglishMenus(page)
  await page.goto(`${site.url}#/verse/vsn-names-1`)
  await expect(page.getByText('Not translated into Hindi yet, so this is in English.')).toBeVisible()
  await expect(page.getByText('Unreviewed translation')).toHaveCount(0)
})

test('the list of themes, which is in English, is not called a translation', async ({ page }) => {
  await page.goto('./#/settings')
  await page.getByLabel('Language', { exact: true }).selectOption('hi')
  await keepEnglishMenus(page)
  await page.goto('./#/names/avatars')
  await expect(page.getByText('Unreviewed translation')).toBeVisible()
  await page.goto('./#/names')
  await expect(page.getByRole('link', { name: 'Stories behind the names' })).toBeVisible()
  await expect(page.getByText('Unreviewed translation')).toHaveCount(0)
})

test('translated verses pass the accessibility check', async ({ page }) => {
  await page.goto('./#/settings')
  await page.getByLabel('Language', { exact: true }).selectOption('hi')
  await keepEnglishMenus(page)
  await page.goto('./#/read/vsn-names-1')
  await page.getByRole('radio', { name: 'By meaning' }).check()
  await expect(page.locator('#vsn-names-1')).toContainText('यह सारा जगत')
  const { violations } = await new AxeBuilder({ page }).include('#vsn-names-1').analyze()
  expect(violations).toEqual([])
})

test('a verse of names opens to its whole meaning', async ({ page }) => {
  await page.goto('./#/read/vsn-names-1')
  const verse = page.locator('#vsn-names-1')
  await verse.getByText('Meaning and explanation').click()
  await expect(verse).toContainText('He is the whole universe, and he pervades it.')
  await expect(verse).toContainText('The hymn opens with its largest claim')
  await expect(verse).toContainText('Written by Claude. Unreviewed.')
})

test('a tapped name is explained and leads to its own page', async ({ page }) => {
  await page.goto('./#/read/vsn-names-1')
  await page.locator('#vsn-names-1').getByRole('button', { name: 'viśvaṃ', exact: true }).click()
  const details = page.getByRole('dialog')
  await expect(details).toContainText('The world comes from him, rests in him')
  await details.getByRole('link', { name: 'Open this name' }).click()
  await expect(page).toHaveURL(/#\/name\/1$/)
  await expect(page.getByRole('heading', { level: 1, name: 'viśvam' })).toBeVisible()
  await page.getByRole('link', { name: 'Next name' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'viṣṇuḥ' })).toBeVisible()
  await expect(page.getByRole('main')).toContainText('The one who pervades everything.')
})

test('a name page says so when the open data has another word', async ({ page }) => {
  await page.goto('./#/name/409')
  await expect(page.getByRole('main')).toContainText('The open data has praṇavaḥ')
})

test('a number that is not a name leads back to the text', async ({ page }) => {
  await page.goto('./#/name/1001')
  await expect(page.getByRole('heading', { level: 1, name: 'Name not found' })).toBeVisible()
  await expect(page.getByRole('link', { name: 'Go to the text' })).toBeVisible()
})

test('the simple meaning follows the chosen language', async ({ page }) => {
  await page.goto('./#/settings')
  await page.getByLabel('Language', { exact: true }).selectOption('bn')
  await page.goto('./#/read/vsn-names-1')
  const verse = page.locator('#vsn-names-1')
  await verse.getByText('Meaning and explanation').click()
  await verse.getByRole('radio', { name: 'Simple' }).check()
  await expect(verse.locator('details .meaning [lang=bn]')).toHaveCount(1)
  await expect(verse.locator('details .meaning [lang=en]')).toHaveCount(0)
})
