import { expect, test, type Page } from '@playwright/test'

/** Puts something in one of the app's databases, the way another tab would while this page is open. */
const put = (page: Page, database: string, stores: Record<string, { keyPath?: string }>, name: string, value: object) =>
  page.evaluate(
    ([database, stores, name, value]) =>
      new Promise<void>((done, fail) => {
        const request = indexedDB.open(database, 1)
        request.onupgradeneeded = () => { for (const [name, options] of Object.entries(stores)) request.result.createObjectStore(name, options) }
        request.onerror = () => fail(request.error)
        request.onsuccess = () => {
          const transaction = request.result.transaction(name, 'readwrite')
          transaction.objectStore(name).put(value)
          transaction.oncomplete = () => { request.result.close(); done() }
        }
      }),
    [database, stores, name, value] as const,
  )

const count = (page: Page, database: string, name: string) =>
  page.evaluate(
    ([database, name]) =>
      new Promise<number>((done, fail) => {
        const request = indexedDB.open(database, 1)
        request.onerror = () => fail(request.error)
        request.onsuccess = () => {
          const all = request.result.transaction(name).objectStore(name).count()
          all.onsuccess = () => { request.result.close(); done(all.result) }
        }
      }),
    [database, name] as const,
  )

async function deleteAll(page: Page) {
  await page.getByRole('button', { name: 'Delete my data' }).click()
  await page.getByRole('button', { name: 'Delete it all' }).click()
  await expect(page.getByText('Your progress was deleted.')).toBeVisible()
}

test('deleting everything also deletes a voice that was recorded in another tab', async ({ page }) => {
  await page.goto('./#/settings/data')
  await expect(page.getByRole('button', { name: 'Delete my data' })).toBeVisible()
  await put(page, 'shloka-path-voices', { voices: { keyPath: 'id' }, takes: { keyPath: 'key' }, sounds: {} }, 'voices', { id: 'v', name: 'Grandmother' })
  await deleteAll(page)
  expect(await count(page, 'shloka-path-voices', 'voices')).toBe(0)
})

test('deleting everything also deletes the recordings and results of the speech trial', async ({ page }) => {
  await page.goto('./#/settings/data')
  await put(page, 'shloka-path-speech', { takes: { keyPath: 'id' } }, 'takes', { id: 'line-1', savedAt: 1, seconds: 1 })
  await page.evaluate(() => localStorage.setItem('shloka-path-speech-trial', '{"keep":true,"takes":{}}'))
  await deleteAll(page)
  expect(await count(page, 'shloka-path-speech', 'takes')).toBe(0)
  expect(await page.evaluate(() => localStorage.getItem('shloka-path-speech-trial'))).toBeNull()
})

test('the chosen city is forgotten at once', async ({ page }) => {
  await page.goto('./#/ekadashi/city')
  await page.getByLabel('City').fill('new del')
  await page.getByRole('button', { name: 'New Delhi' }).click()
  await expect(page.getByRole('heading', { name: 'Dates for New Delhi' })).toBeVisible({ timeout: 20_000 })
  await page.goto('./#/settings/device')
  await expect(page.getByRole('main')).toContainText('New Delhi')
  await page.goto('./#/settings/data')
  await deleteAll(page)
  await page.goto('./#/settings/device')
  await expect(page.getByRole('main')).toContainText('Dallas')
  await expect(page.getByRole('main')).not.toContainText('New Delhi')
  await page.goto('./#/ekadashi')
  await expect(page.getByRole('heading', { name: 'Dates for Dallas' })).toBeVisible()
  expect(await page.evaluate(() => JSON.stringify(localStorage))).not.toContain('New Delhi')
})
