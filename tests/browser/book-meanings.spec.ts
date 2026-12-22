import { expect, test, type Page } from '@playwright/test'

const read = (page: Page, saved: object) => page.addInitScript((saved) => localStorage.setItem('shloka-path-settings', JSON.stringify(saved)), saved)
const translations = (page: Page) => {
  const files: string[] = []
  page.on('request', (request) => {
    const file = /assets\/(book-.*-in-\w+)-/.exec(request.url())?.[1]
    if (file) files.push(file)
  })
  return files
}

test('a long book shows its meanings in Odia, and fetches only that file', async ({ page }) => {
  await read(page, { meanings: 'or', pages: 'scroll' })
  const files = translations(page)
  await page.goto('#/book/devi-mahatmyam/1/11/9')
  const verse = page.locator('.block', { hasText: 'sarva-maṅgala-māṅgalye' }).first()
  await expect(verse.locator('.meaning [lang="or"]')).toContainText('ନାରାୟଣୀ')
  await expect(verse.locator('.meaning [lang="en"]')).toHaveCount(0)
  await expect(verse.locator('.meaning').getByRole('link')).toHaveAttribute('href', '#/help/unreviewed')
  expect(new Set(files)).toEqual(new Set(['book-devi-mahatmyam-in-or']))
})

test('the meaning follows the chosen language while a page of a Vedic text is open', async ({ page }) => {
  await read(page, { meanings: 'hi', pages: 'one' })
  await page.goto('#/book/isha-upanishad/kanva/1/1')
  await expect(page.locator('.page .meaning [lang="hi"]').first()).toBeVisible()
})

test('a language without a translation of the book keeps the English', async ({ page }) => {
  await read(page, { meanings: 'ta', pages: 'scroll' })
  const files = translations(page)
  await page.goto('#/book/devi-mahatmyam/1/11/9')
  await expect(page.locator('.block', { hasText: 'sarva-maṅgala-māṅgalye' }).first().locator('.meaning [lang="en"]')).toContainText('You who are the good in all that is good')
  expect(files).toEqual([])
})
