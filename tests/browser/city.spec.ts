import { readFileSync } from 'node:fs'
import { expect, test } from '@playwright/test'

test('a city is chosen from the list and its dates are worked out on the device', async ({ page, baseURL }) => {
  const outside: string[] = []
  page.on('request', (request) => {
    if (!request.url().startsWith(new URL(baseURL!).origin) && !/^(blob|data):/.test(request.url())) outside.push(request.url())
  })
  await page.clock.setFixedTime(new Date(Date.UTC(2027, 1, 20, 9)))
  await page.goto('./#/settings/device')
  await expect(page.getByRole('heading', { name: 'City', exact: true })).toBeVisible()
  await page.getByRole('link', { name: 'Change city' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Choose your city' })).toBeVisible()
  await page.getByLabel('City').fill('new del')
  await page.getByRole('button', { name: 'New Delhi' }).click()

  await expect(page.getByRole('heading', { name: 'Dates for New Delhi' })).toBeVisible({ timeout: 20_000 })
  await expect(page.getByRole('heading', { name: /^Vijayā Ekadashi is in/ })).toBeVisible()
  // Dallas keeps March 3. New Delhi keeps March 4.
  await expect(page.getByText('Thursday, March 4').first()).toBeVisible()

  await page.reload()
  await expect(page.getByRole('heading', { name: 'Dates for New Delhi' })).toBeVisible()
  await page.clock.setFixedTime(new Date(Date.UTC(2027, 2, 4, 9)))
  await page.goto('./#/')
  await page.reload()
  await expect(page.getByRole('heading', { name: 'Vijayā Ekadashi is today' })).toBeVisible()

  await page.goto('./#/ekadashi/city')
  await page.getByLabel('City').fill('dallas')
  await page.getByRole('button', { name: 'Dallas TX' }).click()
  await expect(page.getByRole('heading', { name: 'Dates for Dallas' })).toBeVisible()
  expect(outside).toEqual([])
})

test('the next year of dates can be saved as a calendar file', async ({ page }) => {
  await page.clock.setFixedTime(new Date(2026, 11, 22, 9))
  await page.goto('./#/ekadashi')
  await page.getByRole('link', { name: 'Add to my calendar' }).click()
  await page.getByRole('radio', { name: 'Smarta' }).check()
  const download = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Add to my calendar' }).click()
  const file = await download
  expect(file.suggestedFilename()).toBe('ekadashi-dallas.ics')
  const text = readFileSync(await file.path(), 'utf8')
  // 24 Ekadashis, with the evening before and the time to break the fast.
  expect(text.match(/BEGIN:VEVENT/g)).toHaveLength(72)
  expect(text).toContain('SUMMARY:Break the Saphalā Ekadashi fast')
  await expect(page.getByText('Saved as ekadashi-dallas.ics')).toBeVisible()
  await expect(page.getByRole('link', { name: 'Follow in Apple Calendar' })).toHaveAttribute('href', /^webcal:.+\/calendar\/ekadashi-dallas\.ics$/)
})
