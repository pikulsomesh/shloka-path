import { readFileSync } from 'node:fs'
import { expect, test, type Page } from '@playwright/test'

const inOdia = (page: Page) => page.addInitScript(() => localStorage.setItem('shloka-path-settings', JSON.stringify({ script: 'odia', pages: 'scroll' })))

async function download(page: Page, button: string) {
  const waiting = page.waitForEvent('download')
  await page.getByRole('button', { name: button }).click()
  const file = await waiting
  return { name: file.suggestedFilename(), data: readFileSync(await file.path()).toString('latin1') }
}

test.beforeEach(({ browserName }) => {
  test.skip(browserName === 'webkit', 'An iPhone saves a file through its share sheet, which a test cannot use.')
})

test('a text is downloaded in the reader’s script, as a PDF and as an e-book', async ({ page }) => {
  await inOdia(page)
  await page.goto('./#/read/text/madhurashtakam')
  await page.getByRole('main').getByRole('link', { name: 'Download', exact: true }).click()
  await expect(page.getByLabel(/^Text/)).toHaveValue('madhurashtakam')
  const pdf = await download(page, 'Download PDF')
  expect(pdf.name).toBe('Madhurāṣṭakam (Odia).pdf')
  expect(pdf.data).toMatch(/^%PDF-1\.7/)
  expect(pdf.data).toContain('SHLOKA+NotoSerifOriya')
  await expect(page.getByRole('main').getByRole('status').filter({ hasText: 'Saved to your downloads' })).toBeVisible()
  const book = await download(page, 'Download e-book (EPUB)')
  expect(book.name).toBe('Madhurāṣṭakam (Odia).epub')
  expect(book.data).toContain('application/epub+zip')

  // A finished file is put away as soon as something else is chosen.
  await page.getByLabel('Script', { exact: true }).selectOption('tamil')
  await expect(page.getByRole('link', { name: 'Save it again' })).toBeHidden()
})

test('one chapter of a long book can be downloaded', async ({ page }) => {
  await inOdia(page)
  await page.goto('./#/book/padma-purana/6/40')
  await page.getByRole('link', { name: 'Download this chapter' }).click()
  await expect(page.getByLabel('Part')).toHaveValue('6')
  const pdf = await download(page, 'Download PDF')
  expect(pdf.name).toMatch(/^Padma Purāṇa, .+ \(Odia\)\.pdf$/)
  expect(pdf.data).toContain('SHLOKA+NotoSerifOriya')
})

test('a file that could not be made says so', async ({ browser, baseURL }) => {
  const page = await (await browser.newContext({ baseURL, serviceWorkers: 'block' })).newPage()
  await page.route(/\.woff$/, (route) => route.abort())
  await page.goto('./#/download/madhurashtakam')
  await page.getByRole('button', { name: 'Download PDF' }).click()
  await expect(page.getByText('The file could not be made. Try again.')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Download PDF' })).toBeEnabled()
  await page.close()
})
