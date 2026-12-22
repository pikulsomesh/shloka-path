import { expect, test, type Page } from '@playwright/test'

async function fill(page: Page, date: string, time: string | null, typed: string, city: string) {
  await page.goto('./#/birth-star')
  await page.getByLabel('Date of birth').fill(date)
  if (time) await page.getByLabel('Time of birth').fill(time)
  else await page.getByLabel('I don’t know the time').check()
  await page.getByLabel('Place of birth').fill(typed)
  await page.getByRole('button', { name: city }).click()
  await page.getByRole('button', { name: 'Find my star' }).click()
}

test('a birth star is worked out on the device, and the details are not saved', async ({ page, baseURL }) => {
  const outside: string[] = []
  page.on('request', (request) => {
    if (!request.url().startsWith(new URL(baseURL!).origin) && !/^(blob|data):/.test(request.url())) outside.push(request.url())
  })
  // Published: Anurādhā, second quarter. Berlin kept summer time.
  await fill(page, '1990-07-04', '10:12', 'berlin', 'Berlin Germany')
  const heading = page.getByRole('heading', { name: 'Anurādhā, second quarter' })
  await expect(heading).toBeFocused()
  await expect(page.getByText('2 h ahead of UTC')).toBeVisible()
  await expect(page.getByRole('link', { name: 'Open verse 66' })).toHaveAttribute('href', '#/verse/vsn-names-66')

  await page.getByRole('button', { name: 'Keep this star on this device' }).click()
  const saved = await page.evaluate(() => JSON.stringify({ ...localStorage }))
  expect(saved).toContain('"shloka-path-birth-star":"65"')
  expect(saved).not.toMatch(/1990|Berlin/)
  await page.reload()
  await expect(heading).toBeVisible()

  await page.goto('./#/settings/data')
  await page.getByRole('button', { name: 'Delete my data' }).click()
  await page.getByRole('button', { name: 'Delete it all' }).click()
  await expect(page.getByText('Your progress was deleted.')).toBeVisible()
  await page.goto('./#/birth-star')
  await expect(page.getByLabel('Date of birth')).toBeVisible()
  await expect(heading).toBeHidden()
  expect(outside).toEqual([])
})

test('without a time, the stars of that day are listed and none is picked', async ({ page }) => {
  await fill(page, '1965-11-02', null, 'new delhi', 'New Delhi')
  await expect(page.getByRole('heading', { name: 'Śravaṇa or Dhaniṣṭhā' })).toBeVisible()
  await page.getByText('Dhaniṣṭhā, first quarter').click()
  await expect(page.getByRole('link', { name: 'Open verse 89' })).toBeVisible()
})

test('missing details are asked for, and an old answer goes when they change', async ({ page }) => {
  await page.goto('./#/birth-star')
  await page.getByRole('button', { name: 'Find my star' }).click()
  await expect(page.getByRole('alert')).toHaveText('Enter your date of birth.')
  await fill(page, '1965-11-02', '06:25', 'new delhi', 'New Delhi')
  await expect(page.getByRole('heading', { name: 'Dhaniṣṭhā, first quarter' })).toBeVisible()
  await page.getByLabel('Time of birth').fill('05:00')
  await page.getByLabel('Time of birth').blur()
  await expect(page.getByRole('heading', { name: 'Dhaniṣṭhā, first quarter' })).toBeHidden()
})

test('someone who knows the star can choose it', async ({ page }) => {
  await page.goto('./#/names')
  await page.getByRole('link', { name: 'Your birth star' }).click()
  await page.getByText('I already know my star').click()
  await page.getByLabel('Star', { exact: true }).selectOption({ label: 'Revatī (Revati)' })
  await expect(page.getByRole('link', { name: 'Open verse 105' })).toBeVisible()
  await page.getByLabel('Quarter (pada)').selectOption('3')
  await expect(page.getByRole('link', { name: 'Open the vanamālī verse' })).toBeVisible()
})
