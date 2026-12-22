import { expect } from '@playwright/test'
import { test } from './scroll'

test('the Gīta Govinda opens canto by canto, and a song opens by its number', async ({ page }) => {
  await page.goto('#/read/text/gita-govinda')
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Gīta Govinda')
  await expect(page.getByRole('heading', { level: 2, name: 'Canto 1: Sāmoda-Dāmodara' })).toBeVisible()
  await expect(page.locator('article')).toHaveCount(49)

  const songs = page.getByRole('list', { name: 'Songs in Canto 10: Catura-Caturbhuja' })
  if (!(await songs.isVisible())) await page.getByText('Contents', { exact: true }).click()
  await songs.getByRole('link', { name: 'Song 19' }).click()
  await expect(page.getByRole('heading', { level: 2, name: 'Canto 10: Catura-Caturbhuja' })).toBeAttached()
  await expect(page.locator('#gita-govinda-10-2')).toBeInViewport()
  await expect(page.locator('#gita-govinda-10-2')).toContainText('If you say just one word')
  await expect(page.getByText('Song 19', { exact: true }).last()).toBeAttached()
})

test('the page of a stanza names its song and explains it', async ({ page }) => {
  await page.goto('#/verse/gita-govinda-8-2')
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Verse 8.2')
  await expect(page.getByText('Song 17', { exact: true })).toBeVisible()
  await expect(page.getByText('Unreviewed', { exact: true }).first()).toBeVisible()
})

test('the address it had as a long book still opens it', async ({ page }) => {
  await page.goto('#/book/gita-govinda/canto/1')
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Gīta Govinda')
})
