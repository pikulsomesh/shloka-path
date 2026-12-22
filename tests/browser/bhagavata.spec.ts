import { expect } from '@playwright/test'
import { test } from './scroll'

test('the Bhagavatam opens, turns from one book to the next and remembers the place', async ({ page }) => {
  await page.goto('#/book/bhagavata')
  await expect(page.getByText(/^335 chapters/)).toBeVisible()
  await page.goto('#/book/bhagavata/1/19')
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Book 1, chapter 19')
  await page.getByRole('navigation', { name: 'Chapters' }).getByRole('link', { name: 'Book 2, chapter 1' }).click()
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Book 2, chapter 1')
  await expect(page.locator('.block').first()).toContainText('śrīśuka uvāca')
  await page.goto('#/book/bhagavata')
  await expect(page.getByRole('link', { name: 'Continue: Book 2, chapter 1' })).toBeVisible()
})
