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

test('the Gīta Govinda opens by canto, with its songs named and the hymn on its own', async ({ page }) => {
  await page.goto('#/book/gita-govinda')
  await expect(page.getByText('Every verse has a meaning in English.')).toBeVisible()
  await page.getByRole('link', { name: 'Start reading' }).click()
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Canto 1')
  await expect(page.getByRole('heading', { name: 'Song 1', exact: true })).toHaveCount(1)
  await page.getByRole('link', { name: 'Read the Daśāvatāra hymn with word breaks and meanings' }).click()
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Daśāvatāra')
})
