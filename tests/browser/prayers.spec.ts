import { expect, test } from '@playwright/test'

test('the prayers open from Read, grouped by moment of the day', async ({ page }) => {
  await page.goto('./#/read')
  await page.getByRole('link', { name: 'Prayers for the day' }).first().click()
  await expect(page.getByRole('heading', { level: 1, name: 'Prayers for the day' })).toBeVisible()
  await expect(page.getByRole('heading', { level: 2 })).toHaveText(['On waking', 'Lighting the lamp', 'Before study', 'Before eating', 'Before sleep'])
  await expect(page.locator('article')).toHaveCount(10)
  await expect(page.locator('article .unreviewed')).toHaveCount(10)
  await expect(page.getByText('No person has checked them yet.')).toBeVisible()
})

test('a moment has its own address', async ({ page }) => {
  await page.goto('./#/prayers')
  await page.getByRole('navigation', { name: 'Moments of the day' }).getByRole('link', { name: 'Before sleep' }).click()
  await expect(page).toHaveURL(/#\/prayers\/sleep$/)
  await expect(page.getByRole('heading', { name: 'Before sleep' })).toBeInViewport()
})

test('a word explains itself, and other wordings are listed', async ({ page }) => {
  await page.goto('./#/prayers')
  await page.locator('#prayers-1').getByRole('button').first().click()
  await expect(page.getByRole('dialog')).toContainText('at the front of the hand')
  await page.getByRole('dialog').getByRole('button', { name: 'Close' }).click()
  await page.getByText('About prayer 1', { exact: true }).click()
  await expect(page.getByText('Gaurī stands at the base of the hand.')).toBeVisible()
})
