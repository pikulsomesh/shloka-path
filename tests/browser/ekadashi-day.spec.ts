import { expect, test } from '@playwright/test'

test('the guide opens at the part for this moment', async ({ page }) => {
  await page.clock.setFixedTime(new Date(2027, 0, 2, 7))
  await page.goto('./')
  await page.getByRole('link', { name: 'Guide for the day' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Guide for the day' })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Saphalā Ekadashi is today' })).toBeVisible()
  await expect(page.getByText('Be my refuge, Acyuta.')).toBeVisible()
  await expect(page.getByText('Many eat one meal only')).toBeHidden()
  await expect(page.locator('main .filled')).toHaveText(['Start the full reading'])
  await expect(page.getByText('No person has checked them yet.')).toBeVisible()
})

test('the day after, it still guides the same Ekadashi and gives the time', async ({ page }) => {
  await page.clock.setFixedTime(new Date(2027, 0, 3, 8))
  await page.goto('./#/ekadashi-day')
  await expect(page.getByRole('heading', { name: 'Saphalā Ekadashi was yesterday' })).toBeVisible()
  await expect(page.getByText('Vaishnava: Sun, Jan 3,')).toBeVisible()
  await page.getByRole('radio', { name: 'Smarta' }).check()
  await expect(page.getByText('Vaishnava: Sun, Jan 3,')).toHaveCount(0)
  await expect(page.getByText('Smarta: Sun, Jan 3,')).toBeVisible()
  await page.reload()
  await expect(page.getByRole('radio', { name: 'Smarta' })).toBeChecked()
})

test('the story leads to its chapter', async ({ page }) => {
  await page.clock.setFixedTime(new Date(2026, 11, 22, 9))
  await page.goto('./#/ekadashi-day')
  await page.getByText('The story of Saphalā').click()
  await expect(page.getByText('May Hari be pleased with these.')).toBeVisible()
  await page.getByRole('link', { name: 'Read the whole chapter' }).click()
  await expect(page.locator('#padma-purana-6-40-1')).toBeVisible()
})

test('the guide follows the chosen city', async ({ page }) => {
  await page.clock.setFixedTime(new Date(2027, 0, 1, 9))
  await page.goto('./#/ekadashi-day')
  await expect(page.getByText('Dates for Dallas.')).toBeVisible()
  await page.getByRole('link', { name: 'Change city' }).click()
  await page.getByLabel('City').fill('Chennai')
  await page.getByRole('button', { name: /Chennai/ }).click()
  await expect(page.getByRole('heading', { name: 'Dates for Chennai' })).toBeVisible({ timeout: 20_000 })
  await page.goto('./#/ekadashi-day/after')
  await expect(page.getByRole('heading', { name: 'When, in Chennai' })).toBeVisible()
})

test('the guide of every other Ekadashi opens its chapter of the Padma Purāṇa', async ({ page }) => {
  // The Ekadashi after this day is Pauṣa Putradā.
  await page.clock.setFixedTime(new Date(2027, 0, 16, 9))
  await page.goto('./#/ekadashi-day')
  await page.getByText('The story of Pauṣa Putradā').click()
  await expect(page.getByRole('link', { name: 'Read the whole chapter' })).toHaveAttribute('href', '#/book/padma-purana/6/41')
})
