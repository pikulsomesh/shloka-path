import { expect, test, type Page } from '@playwright/test'

// Each test crosses screens that were built apart. What happens inside one screen is tested in its own file.

const open = (page: Page, name: string) => page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name, exact: true }).click()
const title = (page: Page, name: string) => expect(page.getByRole('heading', { level: 1, name, exact: true })).toBeVisible()

/** Collects everything the browser complains about. */
function complaints(page: Page): string[] {
  const found: string[] = []
  page.on('pageerror', (error) => found.push(error.message))
  page.on('console', (message) => {
    if (['error', 'warning'].includes(message.type())) found.push(message.text())
  })
  return found
}

test('every screen still works the second time it is opened', async ({ page }) => {
  const found = complaints(page)
  await page.goto('./')
  const names = await page.getByRole('navigation', { name: 'Main' }).getByRole('link').allTextContents()
  expect(names.length).toBeGreaterThan(3)
  for (const name of [...names, ...names]) {
    await open(page, name.trim())
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
  }
  expect(found).toEqual([])
})

test('listening follows a choice made after reading something else', async ({ page }) => {
  await page.goto('./#/listen/vsn-names-3')
  const playing = page.getByRole('region', { name: 'Now playing' })
  await expect(playing).toContainText('Verse 3')
  await open(page, 'Read')
  await title(page, 'Viṣṇu Sahasranāma')
  await page.goto('./#/listen/vsn-names-8')
  await expect(playing).toContainText('Verse 8')
  await page.getByRole('button', { name: 'Play', exact: true }).click()
  await expect(page.getByTestId('place')).toContainText('1 of 1')
  await expect(playing).toContainText('Verse 8')
  await page.goto('./#/drive')
  await page.getByRole('button', { name: 'End' }).click()
  await expect(page.getByRole('main')).toContainText('Verse 8')
})

test('a lesson waits while the learner looks up a word', async ({ page }) => {
  await page.goto('./')
  await page.getByRole('link', { name: 'Start learning: Verse 1' }).click()
  await page.getByRole('button', { name: 'I have read it' }).click()
  const step = page.locator('[aria-current=step]')
  await expect(step).toContainText('In pieces')

  await open(page, 'Read')
  await page.getByRole('searchbox').fill('trivikrama')
  await page.getByRole('searchbox').press('Enter')
  await expect(page.getByRole('dialog').getByRole('heading', { name: 'trivikramaḥ' })).toBeVisible()
  await page.keyboard.press('Escape')

  await open(page, 'Today')
  await expect(page.getByText('Next step: say it in pieces.')).toBeVisible()
  await page.getByRole('link', { name: 'Continue: Verse 1' }).click()
  await expect(step).toContainText('In pieces')
})

test('searching for the same verse again goes back to it', async ({ page }) => {
  await page.goto('./#/read')
  for (let turn = 0; turn < 2; turn++) {
    await page.getByRole('searchbox').fill('9')
    await page.getByRole('searchbox').press('Enter')
    await expect(page.locator('#vsn-names-9')).toBeInViewport()
    await page.evaluate(() => scrollTo(0, 0))
    // Wait until the reader has noted the new place, as it does for anyone who pauses.
    await expect.poll(() => page.evaluate(() => history.state?.place?.id ?? null)).not.toBe('vsn-names-9')
    await expect.poll(() => page.evaluate(() => history.state?.place ?? null)).not.toBeNull()
  }
})

test('the script chosen in Settings is used on every screen', async ({ page }) => {
  await page.goto('./#/settings')
  await page.getByRole('radio', { name: 'Devanagari' }).check()
  for (const address of ['read', 'listen/vsn-names-1', 'practise/vsn-names-1', 'ekadashi/read']) {
    await page.goto(`./#/${address}`)
    await expect(page.getByRole('main'), address).toContainText('विश्वं')
  }
})

test('a day of practice without a connection is still there afterwards', async ({ page, context, browserName }) => {
  test.skip(browserName === 'webkit', 'The test version of Safari cannot open a saved page offline.')
  await page.goto('./')
  await expect(page.locator('[data-offline=ready]')).toBeVisible()
  await context.setOffline(true)
  await page.reload()
  await page.getByRole('link', { name: 'Start learning: Verse 1' }).click()
  await page.getByRole('button', { name: 'I have read it' }).click()
  await expect(page.locator('[aria-current=step]')).toContainText('In pieces')
  await open(page, 'Read')
  await page.getByRole('searchbox').fill('7')
  await page.getByRole('searchbox').press('Enter')
  await expect(page.locator('#vsn-names-7')).toBeInViewport()
  await context.setOffline(false)
  await page.goto('./#/today')
  await page.reload()
  await expect(page.getByRole('link', { name: 'Continue: Verse 1' })).toBeVisible()
})
