import { expect, test } from '@playwright/test'
import { test as longPage } from './scroll'
import { serveCopy } from './site'

/** Distance from the top of the window, in whole pixels. */
const top = (id: string) => Math.round(document.getElementById(id)!.getBoundingClientRect().top)

longPage('a verse deep in the text opens at the top of the screen and stays there', async ({ page }) => {
  await page.goto('./#/read/text/vsn')
  const names = await page.evaluate(() => [...document.querySelectorAll('article')].map(({ id }) => id).filter((id) => id.startsWith('vsn-names-')))
  for (const id of [names[Math.floor(names.length / 2)]!, 'vsn-names-5']) {
    await page.goto('about:blank')
    await page.goto(`./#/read/${id}`)
    // Just below the row of buttons, which stays at the top.
    const margin = await page.evaluate((id) => Math.round(parseFloat(getComputedStyle(document.getElementById(id)!).scrollMarginTop)), id)
    await expect.poll(async () => Math.abs((await page.evaluate(top, id)) - margin)).toBeLessThanOrEqual(1)
    await page.waitForTimeout(500)
    expect(Math.abs((await page.evaluate(top, id)) - margin)).toBeLessThanOrEqual(1)
  }
})

longPage('the commentary is loaded when a name is opened, and not before', async ({ page }) => {
  const loaded: string[] = []
  page.on('request', (request) => loaded.push(request.url()))
  await page.route('**/assets/names.data-*.js', (route) => route.abort(), { times: 1 })
  await page.addInitScript(() => Object.defineProperty(navigator, 'serviceWorker', { value: undefined }))
  await page.goto('./#/read/text/vsn')
  await expect(page.locator('#vsn-names-1')).toBeVisible()
  expect(loaded.filter((url) => url.includes('names.data'))).toEqual([])

  const details = page.getByRole('dialog')
  await page.goto('./#/read/vsn-names-1/1')
  await expect(details).toContainText('The commentary could not be loaded')
  await page.keyboard.press('Escape')
})

longPage('the commentary opens without a connection', async ({ page }) => {
  // The site goes away, so only what was saved can open. This works in the test version of Safari too.
  const site = await serveCopy()
  await page.goto(site.url)
  await expect(page.locator('[data-offline=ready]')).toBeVisible({ timeout: 20_000 })
  site.close()
  // One visit, at a new address. Reloading would return to the saved place in the text, which does not open the word again.
  await page.goto(`${site.url}?again#/read/vsn-names-1/1`)
  await expect(page.getByRole('dialog')).toContainText('Śaṅkara’s commentary')
  await page.getByRole('dialog').getByText('Śaṅkara’s commentary').click()
  await expect(page.getByRole('dialog')).toContainText('the cause of origin, preservation')
})

test('a first visitor is welcomed while the app is still loading, in the same words and places', async ({ page }) => {
  let release = () => {}
  const held = new Promise<void>((done) => (release = done))
  await page.route('**/assets/app-*.js', async (route) => {
    await held
    await route.continue()
  })
  await page.goto('./', { waitUntil: 'commit' })
  const heading = page.getByRole('heading', { name: 'Learn to recite the Viṣṇu Sahasranāma' })
  await expect(page.getByText('Opening…')).toBeVisible()
  await expect(heading).toBeVisible()
  // Safari does not call its typefaces ready before the whole page has loaded, which is held back here.
  await expect.poll(() => page.evaluate(() => [...document.fonts].some(({ status }) => status === 'loading'))).toBe(false)
  const look = async () => ({
    top: Math.round((await heading.boundingBox())!.y),
    text: await page.locator('section').first().locator('p').allInnerTexts(),
  })
  const before = await look()
  release()
  await expect(page.getByText('Opening…')).toHaveCount(0)
  await expect(heading).toBeVisible()
  await page.evaluate(() => document.fonts.ready)
  const after = await look()
  expect(after.text).toEqual(before.text)
  expect(Math.abs(after.top - before.top)).toBeLessThanOrEqual(2)
})

test('somebody who comes back, or follows a link to a verse, does not see the welcome first', async ({ page }) => {
  await page.route('**/assets/app-*.js', (route) => route.abort())
  await page.goto('./#/read/vsn-names-43')
  await expect(page.getByText('Opening…')).toBeVisible()
  await expect(page.locator('.welcome')).toBeHidden()
  await page.evaluate(() => localStorage.setItem('shloka-path-reading-place', 'null'))
  await page.reload()
  await expect(page.getByText('Opening…')).toBeHidden()
})

test('leaving a page that is still being fetched leaves no message behind', async ({ page }) => {
  let arrive = () => {}
  const wait = new Promise<void>((resolve) => { arrive = resolve })
  await page.route('**/assets/Library-*.js', async (route) => {
    await wait
    await route.continue()
  })
  await page.goto('./#/today')
  await expect(page.getByRole('heading', { level: 1, name: 'Today' })).toBeVisible()
  await page.evaluate(() => { location.hash = '#/library' })
  await page.evaluate(() => { location.hash = '#/settings' })
  await expect(page.getByRole('heading', { level: 1, name: 'Settings' })).toBeVisible()
  await page.waitForTimeout(600) // The message comes after 400 ms.
  await expect(page.getByText('Opening…')).toHaveCount(0)
  arrive()
  await expect(page.getByRole('heading', { level: 1, name: 'Settings' })).toBeVisible()
})
