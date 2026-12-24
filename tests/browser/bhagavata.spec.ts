import { expect } from '@playwright/test'
import { expectPlace } from './place'
import { test } from './scroll'
import { noteTaps, printTaps, tapWhenStill } from './taps'

test.beforeEach(({ page }) => noteTaps(page))
test.afterEach(({ page }, info) => printTaps(page, info))

test('the Bhagavatam opens, turns from one book to the next and remembers the place', async ({ page }) => {
  await page.goto('#/book/bhagavata')
  await expect(page.getByText(/^335 chapters/)).toBeVisible()
  await page.goto('#/book/bhagavata/1/19')
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Book 1, chapter 19')
  await tapWhenStill(page.getByRole('navigation', { name: 'Chapters' }).getByRole('link', { name: 'Book 2, chapter 1' }))
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Book 2, chapter 1')
  await expect(page.locator('.block').first()).toContainText('śrīśuka uvāca')
  await page.goto('#/book/bhagavata')
  await expect(page.getByRole('link', { name: 'Continue: Book 2, chapter 1' })).toBeVisible()
})

test('reading page by page keeps the number of the book and of the chapter apart', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('shloka-path-settings', JSON.stringify({ pages: 'one' })))
  await page.goto('#/book/bhagavata/10/29')
  await expectPlace(page, 'Book 10, chapter 29 · Verse 1 of 48')
})

test('a verse shows its meaning', async ({ page }) => {
  await page.goto('#/book/bhagavata/10/31/9')
  await expect(page.getByText(/^The nectar of your story gives life to those who suffer/)).toBeVisible()
})
