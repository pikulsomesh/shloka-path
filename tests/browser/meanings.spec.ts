import { expect, test as base } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'
import { serveCopy } from './site'

const test = base.extend<{ site: Awaited<ReturnType<typeof serveCopy>> }>({
  site: async ({}, use) => {
    const site = await serveCopy()
    await use(site)
    site.close()
  },
})

test('meanings in Odia, beside Sanskrit in Roman, are labelled and work offline', async ({ page, context, site }) => {
  const translations = () => [...new Set(site.requests.filter((path) => path.startsWith('assets/meanings-')))]
  const open = async () => {
    await page.goto(`${site.url}#/read/vsn-names-1`)
    await page.reload()
  }
  await page.goto(site.url)
  await expect(page.locator('[data-offline=ready]')).toBeVisible()
  expect(translations()).toEqual([])
  await page.goto(`${site.url}#/settings`)
  await page.getByLabel('Meanings in').selectOption({ label: 'Odia · ଓଡ଼ିଆ' })
  await expect(page.getByText('no Odia reader has checked them')).toBeVisible()
  const kept = () => page.evaluate(async () => (await (await caches.open('shloka-path-fonts')).keys()).map(({ url }) => url))
  await expect.poll(async () => (await kept()).filter((url) => url.includes('/meanings-or-')).length).toBeGreaterThan(3)
  expect(translations().every((path) => path.startsWith('assets/meanings-or-'))).toBe(true)

  await context.setOffline(true)
  await open()
  const verse = page.locator('#vsn-names-1')
  await page.getByRole('radio', { name: 'By meaning' }).check()
  await expect(verse).toContainText('ସମଗ୍ର ଜଗତ')
  await expect(verse).toContainText('viśvam')
  await expect(verse.getByRole('link', { name: 'Unreviewed translation' })).toBeVisible()
  await verse.getByRole('button').first().click()
  await expect(page.getByText('In English: The universe.')).toBeVisible()
})

test('a language that cannot be downloaded leaves English and says so', async ({ page, site }) => {
  for (const file of site.list('assets').filter((path) => path.includes('/meanings-hi-'))) site.remove(file)
  await page.goto(`${site.url}#/settings`)
  await page.getByLabel('Meanings in').selectOption('hi')
  await expect(page.getByText('This language could not be downloaded')).toBeVisible()
})

test('translated verses pass the accessibility check', async ({ page }) => {
  await page.goto('./#/settings')
  await page.getByLabel('Meanings in').selectOption('hi')
  await page.goto('./#/read/vsn-names-1')
  await page.getByRole('radio', { name: 'By meaning' }).check()
  await expect(page.locator('#vsn-names-1')).toContainText('यह सारा जगत')
  const { violations } = await new AxeBuilder({ page }).include('#vsn-names-1').analyze()
  expect(violations).toEqual([])
})
