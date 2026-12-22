import { expect, test, type Page } from '@playwright/test'

const place = (page: Page) => page.getByTestId('place')
const tap = (page: Page) => page.getByRole('button', { name: 'Next name' })

async function startAt(page: Page, n: number) {
  await page.goto('./#/offering')
  await page.getByLabel(/^Start at another name/).fill(String(n))
  await page.getByRole('button', { name: 'Start there' }).click()
  await expect(place(page)).toHaveText(String(n))
}

test('the names go by one at a time, and the place is kept', async ({ page, hasTouch }) => {
  await page.goto('./#/japa')
  await page.getByRole('link', { name: 'Say the thousand names, one by one' }).click()
  await expect(page.getByRole('link', { name: 'Unreviewed' })).toBeVisible()
  await page.getByRole('link', { name: 'Start', exact: true }).click()
  await expect(page.getByRole('navigation', { name: 'Main' })).toHaveCount(0)
  await expect(page.getByText('oṃ viśvasmai namaḥ')).toBeVisible()
  await (hasTouch ? tap(page).tap() : tap(page).click())
  await expect(page.getByText('oṃ viṣṇave namaḥ')).toBeVisible()
  await expect(place(page)).toHaveText('2')
  await tap(page).focus()
  await page.keyboard.press('Space')
  await page.keyboard.press('Enter')
  await expect(place(page)).toHaveText('4')
  await page.getByRole('button', { name: 'Previous' }).click()
  await expect(place(page)).toHaveText('3')
  await page.getByRole('link', { name: 'Close' }).click()
  await expect(page.getByRole('link', { name: 'Continue from name 3' })).toBeVisible()
  await expect.poll(() => savedPlace(page)).toBe('1-3')
  await page.reload()
  await expect(page.getByRole('link', { name: 'Continue from name 3' })).toBeVisible()
  await page.getByRole('button', { name: 'Go back to name 1' }).click()
  await expect(page.getByRole('link', { name: 'Start', exact: true })).toBeVisible()
})

/** What an export or a sync would carry. */
const savedPlace = (page: Page) =>
  page.evaluate(async () => {
    for (const { name } of await indexedDB.databases()) {
      const db = await new Promise<IDBDatabase>((resolve) => { const open = indexedDB.open(name!); open.onsuccess = () => resolve(open.result) })
      if (!db.objectStoreNames.contains('settings')) { db.close(); continue }
      const value = await new Promise<{ value: unknown } | undefined>((resolve) => { const get = db.transaction('settings').objectStore('settings').get('names-place'); get.onsuccess = () => resolve(get.result) })
      db.close()
      return value?.value
    }
  })

test('the last name finishes the offering, which counts as a day of practice', async ({ page }) => {
  await startAt(page, 999)
  await tap(page).click()
  await expect(page.getByText('oṃ sarvapraharaṇāyudhāya namaḥ')).toBeVisible()
  await page.getByRole('button', { name: 'Finish' }).click()
  await page.getByRole('link', { name: 'Done' }).click()
  await expect(page.getByTestId('finished')).toHaveText('Finished once.')
  await expect(page.getByRole('link', { name: 'Start', exact: true })).toBeVisible()
  await page.goto('./#/today')
  await expect(page.getByTestId('streak')).toContainText('1 day of practice')
  await page.goto('./#/japa')
  await expect(page.getByRole('heading', { name: 'Repeat something else' })).toBeVisible()
})

test('the names can move on by themselves, and wait when asked to', async ({ page }) => {
  await page.clock.install()
  await page.goto('./#/offering')
  await page.getByRole('radio', { name: '4 seconds' }).check()
  await page.getByRole('link', { name: 'Start', exact: true }).click()
  await expect(place(page)).toHaveText('1')
  await page.clock.runFor(4100)
  await expect(place(page)).toHaveText('2')
  await page.getByRole('button', { name: 'Pause' }).click()
  await page.clock.runFor(9000)
  await expect(place(page)).toHaveText('2')
  await page.getByRole('button', { name: 'Go on' }).click()
  await page.clock.runFor(4100)
  await expect(place(page)).toHaveText('3')
})

test('Delete my data forgets the place', async ({ page }) => {
  await startAt(page, 43)
  await page.getByRole('link', { name: 'Close' }).click()
  await expect.poll(() => savedPlace(page)).toBe('43-43')
  await page.goto('./#/settings/data')
  await page.getByRole('button', { name: 'Delete my data' }).click()
  await page.getByRole('button', { name: 'Delete it all' }).click()
  await expect(page.getByText('Your progress was deleted.')).toBeVisible()
  await page.goto('./#/offering')
  await expect(page.getByRole('link', { name: 'Start', exact: true })).toBeVisible()
})

test('the screen for saying the names fits a small phone, with nothing to scroll', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 640 })
  await startAt(page, 290) // One of the longest.
  expect(await page.evaluate(() => document.documentElement.scrollHeight - innerHeight)).toBeLessThanOrEqual(0)
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0)
})
