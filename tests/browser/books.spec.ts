import { expect, test } from '@playwright/test'

test('a long book opens from its list, turns pages and remembers the place', async ({ page }) => {
  await page.goto('#/book/padma-purana')
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Padma Purāṇa')
  await page.getByRole('link', { name: 'Start reading' }).click()
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Khaṇḍa 1')
  await page.getByRole('navigation', { name: 'Chapters' }).getByRole('link', { name: 'Chapter 2' }).click()
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Khaṇḍa 2')
  await page.goto('#/book/padma-purana')
  await expect(page.getByRole('link', { name: /^Continue: .* 2$/ })).toBeVisible()
})

test('an address opens a verse of a chapter', async ({ page }) => {
  await page.goto('#/book/padma-purana/6/40/43')
  await expect(page.getByText('rājyaṃ', { exact: false }).first()).toBeAttached()
  await expect(page.locator('.block', { hasText: 'Verse 43' })).toBeInViewport()
  await expect(page.getByRole('link', { name: /with word breaks and meanings/ })).toHaveAttribute('href', '#/read/padma-purana-6-40-1')
})

test('a chapter that is not there says so', async ({ page }) => {
  await page.goto('#/book/padma-purana/6/9999')
  await expect(page.getByText('This chapter is not in the book.')).toBeVisible()
})

test('a book names its language and marks the verses in another one', async ({ page }) => {
  await page.goto('#/book/ramcharitmanas/bala/1-10')
  await expect(page.getByText('This is in Awadhi, except the verses marked “in Sanskrit”.')).toBeVisible()
  await expect(page.getByText('Shloka, in Sanskrit').first()).toBeVisible()
  await page.goto('#/book/hanuman-chalisa')
  await page.getByRole('link', { name: 'Start reading' }).click()
  await expect(page.getByText('This is in Awadhi.', { exact: true })).toBeVisible()
})

test('a book whose chapters have names turns pages and remembers the place', async ({ page }) => {
  await page.goto('#/book/ramcharitmanas')
  await page.getByRole('link', { name: 'Start reading' }).click()
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Bāl Kāṇḍ, Dohas 1 to 10')
  await page.getByRole('navigation', { name: 'Chapters' }).getByRole('link', { name: 'Dohas 11 to 20' }).first().click()
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Bāl Kāṇḍ, Dohas 11 to 20')
  await page.goto('#/book/ramcharitmanas')
  await expect(page.getByRole('link', { name: 'Continue: Bāl Kāṇḍ, Dohas 11 to 20' })).toBeVisible()
})
