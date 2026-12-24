import { expect, type Page } from '@playwright/test'
import { test } from './scroll'

const place = (page: Page) => page.evaluate(() => localStorage.getItem('shloka-path-ekadashi-place'))

/** Goes to a verse and waits until the page has settled. The verses above take their real height only then, which can move
    this one down again. The app's own jumps hold the verse in place meanwhile. */
async function goTo(page: Page, id: string) {
  await expect(async () => {
    await page.locator(`#${id}`).evaluate((verse) => verse.scrollIntoView())
    await page.waitForTimeout(400)
    expect(await place(page)).toBe(id)
  }).toPass()
}

const topOf = (page: Page, id: string) => page.locator(`#${id}`).evaluate((verse) => verse.getBoundingClientRect().top)

test('Today says nothing about Ekadashi on other days, and the dates open from Read', async ({ page }) => {
  // A day to break the fast, the day before an Ekadashi, and a day like any other.
  for (const day of [new Date(2027, 0, 19, 6), new Date(2027, 0, 1, 9), new Date(2026, 11, 21, 9)]) {
    await page.clock.setFixedTime(day)
    await page.goto('./#/today')
    await page.reload()
    await expect(page.getByRole('region', { name: 'Start here' }).getByRole('heading')).toBeVisible()
    await expect(page.getByRole('main')).not.toContainText('Ekadashi')
  }
  await page.goto('./#/read')
  await page.getByRole('link', { name: 'Ekadashi days' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Ekadashi' })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Saphalā Ekadashi is in 12 days' })).toBeVisible()
  await expect(page.getByText('Saturday, January 2')).toBeVisible()
  await expect(page.getByText('Vaishnava: Wed, Feb 17, 2027')).toBeVisible()
  const dates = page.getByRole('listitem').filter({ hasText: /, 20\d\d/ })
  await expect(dates).toHaveCount(6)
  await page.getByRole('button', { name: 'Show more dates' }).click()
  await expect(dates).toHaveCount(24)
})

test('both days are shown when they differ', async ({ page }) => {
  await page.clock.setFixedTime(new Date(2026, 11, 20, 9))
  await page.goto('./')
  await expect(page.getByRole('link', { name: 'Start the full reading' })).toBeVisible()
  await page.goto('./#/ekadashi')
  await expect(page.getByRole('heading', { level: 1, name: 'Ekadashi' })).toBeVisible() // Today names the day in the same words.
  await expect(page.getByRole('heading', { name: 'Mokṣadā Ekadashi is today for Vaishnavas' })).toBeVisible()
  await expect(page.getByText('Smarta: Saturday, December 19')).toBeVisible()
})

test('the day after a fast, the time to break it comes first', async ({ page }) => {
  await page.clock.setFixedTime(new Date(2027, 0, 19, 6))
  await page.goto('./#/ekadashi')
  await expect(page.getByRole('heading', { name: 'Break the fast today' })).toBeVisible()
  await expect(page.getByText('Vaishnava: 7:29 AM to 10:54 AM').first()).toBeVisible()
  await expect(page.getByRole('heading', { name: 'When to break the fast' })).toBeVisible()
})

test('a time to break the fast is not offered once it has passed', async ({ page }) => {
  // Between the end of the Smarta and the Vaishnava time in Dallas, and then in the evening.
  await page.clock.setFixedTime(new Date('2027-01-19T10:20:00-06:00'))
  await page.goto('./#/ekadashi')
  await expect(page.getByRole('heading', { name: 'Break the fast today' })).toBeVisible()
  await expect(page.getByText(/Smarta: .+ \(passed\)/)).toBeVisible()
  await expect(page.getByText('Vaishnava: 7:29 AM to 10:54 AM (passed)')).toBeHidden()
  await page.clock.setFixedTime(new Date('2027-01-19T17:44:00-06:00'))
  await page.reload()
  await expect(page.getByRole('heading', { name: 'time to break the fast has passed' })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Break the fast today' })).toBeHidden()
})

test('the reading keeps its place until it is finished', async ({ page }) => {
  await page.goto('./#/ekadashi')
  await page.getByRole('link', { name: 'Start the full reading' }).click()
  await expect(page.locator('#vsn-names-1')).toContainText('viśvaṃ')
  await page.getByRole('button', { name: 'Reading settings' }).click()
  await expect(page.getByRole('radio', { name: 'Easy to say' })).toBeChecked()
  await page.getByRole('button', { name: 'Reading settings' }).click()

  await goTo(page, 'vsn-names-5')
  await expect(page.getByText('Verse 5 of')).toBeVisible()

  await page.getByRole('button', { name: 'Reading settings' }).click()
  await page.getByRole('radio', { name: 'Huge' }).check()
  await page.getByRole('button', { name: 'Reading settings' }).click()
  await expect.poll(() => topOf(page, 'vsn-names-5')).toBeLessThan(80)
  expect(await place(page)).toBe('vsn-names-5')

  await page.reload()
  await expect.poll(() => topOf(page, 'vsn-names-5')).toBeLessThan(80)
  expect(await topOf(page, 'vsn-names-5')).toBeGreaterThan(-5)

  await page.goto('./#/ekadashi')
  await page.getByRole('link', { name: 'Continue the full reading from verse 5' }).click()
  await expect.poll(() => topOf(page, 'vsn-names-5')).toBeLessThan(80)

  await page.getByRole('button', { name: 'Finish the reading' }).click()
  await expect(page.getByRole('link', { name: 'Start the full reading' })).toBeVisible()
  await expect(page.getByRole('status').filter({ hasText: 'Reading finished. That makes 1 full reading.' })).toBeVisible()
  expect(await place(page)).toBeNull()
  await page.goto('./#/today')
  await expect(page.getByText('Full readings: 1')).toBeVisible()
  await page.goto('./#/ekadashi')
  await expect(page.getByRole('link', { name: 'Start the full reading' })).toBeVisible()
  await expect(page.getByText('Reading finished.')).toHaveCount(0)
})

test('the full reading starts in one tap from Read on any day, and Close goes back there', async ({ page }) => {
  await page.goto('./#/read')
  await page.getByRole('link', { name: 'Start the full reading' }).click()
  await expect(page.locator('#vsn-names-1')).toContainText('viśvaṃ')
  await page.getByRole('link', { name: 'Close' }).click()
  await expect(page).toHaveURL(/#\/read$/)
  await page.getByRole('link', { name: 'Ekadashi days' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Ekadashi' })).toBeVisible()
})

test('on the day itself, Today starts the full reading in one tap, or goes on with it', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2027-01-02T18:00:00Z'))
  await page.goto('./')
  await expect(page.getByRole('link', { name: 'Dates and times' })).toHaveAttribute('href', '#/ekadashi')
  await page.getByRole('link', { name: 'Start the full reading' }).click()
  await goTo(page, 'vsn-names-5')
  await page.getByRole('link', { name: 'Close' }).click()
  await expect(page).toHaveURL(/#\/today$|\/$/)
  await page.getByRole('link', { name: 'Continue the full reading from verse 5' }).click()
  await expect(page.getByText('Verse 5 of')).toBeVisible()
})

test('the screen is kept on only while reading', async ({ page }) => {
  // Test browsers refuse the real lock, so this one only counts.
  await page.addInitScript(() => {
    const held = { count: 0 }
    const request = async () => {
      held.count++
      return { released: false, release: async () => void held.count-- }
    }
    Object.assign(window, { held })
    Object.defineProperty(navigator, 'wakeLock', { value: { request } })
  })
  const held = () => page.evaluate(() => (window as unknown as { held: { count: number } }).held.count)
  await page.goto('./#/ekadashi/read')
  await expect.poll(held).toBe(1)
  await page.getByRole('link', { name: 'Close' }).click()
  await expect.poll(held).toBe(0)
})

test('the Ekadashi pages fit the screen', async ({ page }) => {
  for (const address of ['ekadashi', 'ekadashi/read']) {
    await page.goto(`./#/${address}`)
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), address).toBeLessThanOrEqual(0)
  }
})

test('on the day itself, the full reading has the only filled button on Today', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2027-01-02T18:00:00Z'))
  await page.goto('./')
  await expect(page.locator('main section .filled')).toHaveText(['Start the full reading'])
  await expect(page.locator('main section .filled, main .progress-button.main')).toHaveCount(1)
})
