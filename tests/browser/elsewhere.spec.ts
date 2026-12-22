import { expect, test, type Page } from '@playwright/test'

/** Puts a place in the saved progress, as sync does when another device was used. */
const arrive = (page: Page, verse: string) =>
  page.evaluate(
    (verse) =>
      new Promise<void>((done, fail) => {
        const request = indexedDB.open('shloka-path', 1)
        request.onerror = () => fail(request.error)
        request.onsuccess = () => {
          const transaction = request.result.transaction('settings', 'readwrite')
          transaction.objectStore('settings').put({ value: verse, at: Date.now() }, 'readingPlace')
          transaction.oncomplete = () => {
            request.result.close()
            // The app looks again when another tab says that something changed.
            new BroadcastChannel('shloka-path').postMessage('changed')
            done()
          }
        }
      }),
    verse,
  )

const reading = (page: Page) => page.evaluate(() => JSON.parse(localStorage.getItem('shloka-path-reading-place') ?? 'null')?.id)
const offer = (page: Page) => page.getByText('On another device: Verse 42')

async function openWithOffer(page: Page) {
  await page.goto('./#/read/vsn-names-2')
  await expect(page.locator('#vsn-names-2')).toBeInViewport()
  await expect.poll(() => page.evaluate(async () => (await indexedDB.databases()).some(({ name }) => name === 'shloka-path'))).toBe(true)
  await arrive(page, 'vsn-names-42')
  await expect(offer(page)).toBeVisible()
}

test('a place from another device is still offered after Read is reloaded', async ({ page }) => {
  await openWithOffer(page)
  await page.reload()
  await expect(offer(page)).toBeVisible()
  await expect(page.locator('#vsn-names-2')).toBeInViewport()
  // The page has saved its own place by now, and the offer must not follow it.
  await page.mouse.move(100, 400)
  await page.mouse.wheel(0, 30)
  await expect.poll(() => reading(page)).toMatch(/^vsn-names-[23]$/)
  await page.reload()
  await page.getByRole('button', { name: 'Go there' }).click()
  await expect(page.locator('#vsn-names-42')).toBeInViewport()
})

test('a place that arrives while another page is open is offered in Read, also after a reload', async ({ page }) => {
  await page.goto('./#/read/vsn-names-2')
  await expect.poll(() => reading(page)).toBe('vsn-names-2')
  await page.goto('./#/settings')
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
  await arrive(page, 'vsn-names-42')
  await expect.poll(() => reading(page)).toBe('vsn-names-42')
  await page.reload()
  await page.goto('./#/read/vsn-names-2')
  await expect(offer(page)).toBeVisible()
})

for (const answer of ['Go there', 'Stay here']) {
  test(`an offer that was answered with "${answer}" does not come back`, async ({ page }) => {
    await openWithOffer(page)
    await page.getByRole('button', { name: answer }).click()
    await expect(offer(page)).toBeHidden()
    await page.reload()
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
    await page.waitForTimeout(1_500) // An offer that was kept shows after a second.
    await expect(offer(page)).toBeHidden()
  })
}
