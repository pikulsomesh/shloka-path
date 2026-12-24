import { readFileSync } from 'node:fs'
import { expect, test } from '@playwright/test'

test('the festival list opens from Ekadashi, with the next one first', async ({ page }) => {
  await page.clock.setFixedTime(new Date(2026, 11, 22, 9))
  await page.goto('./#/ekadashi')
  await page.getByRole('link', { name: 'Festival days' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Festival days' })).toBeVisible()
  await expect(page.getByRole('heading', { level: 2 })).toHaveCount(11)
  await expect(page.getByRole('heading', { level: 2 }).first()).toHaveText('Bhīṣma Aṣṭamī')
  await expect(page.getByText('Smarta: Sun, Feb 14, 2027')).toBeVisible()
  await expect(page.getByRole('navigation').getByRole('link', { name: 'Read' })).toHaveAttribute('aria-current')
  await page.getByRole('link', { name: 'Rāma among the thousand names' }).click()
  await expect(page.locator('#vsn-names-43')).toBeInViewport()
})

test('Today has a card only from the day before a festival to its last day', async ({ page }) => {
  const card = page.getByRole('region', { name: 'Festival days' })
  for (const [day, title] of [[12, ''], [13, 'Śrī Rāma Navamī is tomorrow'], [14, 'Śrī Rāma Navamī is today'], [15, '']] as const) {
    await page.clock.setFixedTime(new Date(2027, 3, day, 9))
    await page.goto('./#/settings')
    await page.goto('./#/today')
    await page.reload()
    await expect(page.getByRole('heading', { level: 1, name: 'Home' })).toBeVisible()
    if (title) await expect(card.getByRole('heading', { name: title })).toBeVisible()
    else await expect(card).toHaveCount(0)
  }
})

test('two festivals on one day share a card', async ({ page }) => {
  await page.clock.setFixedTime(new Date(2026, 11, 20, 9))
  await page.goto('./')
  const card = page.getByRole('region', { name: 'Festival days' })
  await expect(card.getByRole('heading')).toHaveText(['Gītā Jayantī is today for Vaishnavas', 'Vaikuṇṭha Ekādaśī is today for Vaishnavas'])
  // One main thing to do. The install button below stands outside the cards.
  await expect(page.locator('main section .filled')).toHaveCount(1)
})

test('festival days follow the chosen city', async ({ page }) => {
  const mumbai = { name: 'Mumbai', latitude: 19.0728, longitude: 72.8826, timeZone: 'Asia/Kolkata' }
  await page.addInitScript((city) => localStorage.setItem('shloka-path-city', city), JSON.stringify(mumbai))
  // Dallas keeps the Smarta day on September 3. Mumbai keeps September 4.
  await page.clock.setFixedTime(new Date(2026, 8, 4, 9))
  await page.goto('./')
  await expect(page.getByRole('heading', { name: 'Śrī Kṛṣṇa Janmāṣṭamī is today', exact: true })).toBeVisible({ timeout: 20_000 })
  await page.goto('./#/festivals')
  await expect(page.getByText('Dates for Mumbai.')).toBeVisible()
  await expect(page.getByRole('region', { name: 'Śrī Kṛṣṇa Janmāṣṭamī' }).getByText('Fri, Sep 4, 2026', { exact: true })).toBeVisible()
})

test('the next year of festivals can be saved as a calendar file', async ({ page }) => {
  await page.clock.setFixedTime(new Date(2026, 11, 22, 9))
  await page.goto('./#/festivals')
  const download = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Add these to my calendar' }).click()
  const file = await download
  expect(file.suggestedFilename()).toBe('festivals-dallas.ics')
  const text = readFileSync(await file.path(), 'utf8')
  // Ten festivals in 2027, three of them on two days.
  expect(text.match(/BEGIN:VEVENT/g)).toHaveLength(13)
  expect(text).toContain('DTSTART;VALUE=DATE:20270414')
  await expect(page.getByText('Saved as festivals-dallas.ics')).toBeVisible()
})
