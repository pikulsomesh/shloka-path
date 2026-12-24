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
  expect(new Set(files)).toEqual(new Set(['book-devi-mahatmyam-1-02-in-or']))
})

test('a chapter of a very long book fetches only its own piece of the Odia, and the next chapters theirs', async ({ page }) => {
  await read(page, { meanings: 'or', pages: 'scroll' })
  const files = translations(page)
  await page.goto('#/book/ramcharitmanas/bala/1-10')
  await expect(page.locator('.block .meaning [lang="or"]').first()).toBeVisible()
  await expect(page.locator('.block .meaning [lang="en"]')).toHaveCount(0)
  expect(new Set(files)).toEqual(new Set(['book-ramcharitmanas-bala-01-in-or']))
  await page.goto('#/book/ramcharitmanas/uttara/121-130')
  await expect(page.locator('.block .meaning [lang="or"]').first()).toBeVisible()
  await expect(page.locator('.block .meaning [lang="en"]')).toHaveCount(0)
  expect(new Set(files).size).toBe(2)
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

test('the Odia books show their meanings in modern Odia', async ({ page }) => {
  await read(page, { meanings: 'or', pages: 'scroll' })
  await page.goto('#/book/lakshmi-purana/1/1/1')
  await expect(page.locator('.block .meaning [lang="or"]').first()).toContainText('ଆପଣଙ୍କୁ ପ୍ରଣାମ')
  await page.goto('#/book/salabega/1/1/1')
  await expect(page.locator('.block .meaning [lang="or"]').first()).toContainText('ମତ୍ତ ହାତୀ')
  await expect(page.locator('.block .meaning [lang="en"]')).toHaveCount(0)
  await page.goto('#/book/odia-bhagabata/12/13/1')
  await expect(page.locator('.block .meaning [lang="or"]').first()).toContainText('ସୂତ ଖୁସି ମନରେ')
  await expect(page.locator('.block .meaning [lang="en"]')).toHaveCount(0)
})
