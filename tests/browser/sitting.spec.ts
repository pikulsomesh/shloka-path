import { expect, test, type Page } from '@playwright/test'

declare global {
  interface Window {
    /** The sound that was started last. */
    heard?: HTMLMediaElement
  }
}

test.beforeEach(({ page }) =>
  page.addInitScript(() => {
    const play = HTMLMediaElement.prototype.play
    HTMLMediaElement.prototype.play = function () {
      window.heard = this
      return play.call(this)
    }
  }),
)

const time = (page: Page) => page.evaluate(() => window.heard?.currentTime ?? 0)
const goTo = (page: Page, seconds: number) => page.evaluate((to) => void (window.heard!.currentTime = to), seconds)
const start = (page: Page) => page.getByRole('button', { name: 'Start sitting' }).click()
const silence = (page: Page) => expect(page.getByTestId('left')).toBeVisible()

test('a sitting goes from the verse through the silence to the last bell', async ({ page }) => {
  await page.goto('./#/japa')
  await page.getByRole('link', { name: 'Sit in silence with a meditation verse' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Quiet sitting' })).toBeVisible()
  await expect(page.getByRole('region', { name: 'Meditation verse' })).toContainText('of peaceful form')
  await page.getByRole('radio', { name: '5', exact: true }).check()
  await start(page)
  await expect(page.getByRole('navigation', { name: 'Main' })).toHaveCount(0)
  await expect(page.getByTestId('left')).toHaveText('5 minutes left')
  await expect.poll(() => time(page)).toBeGreaterThan(0.2)
  expect(await page.evaluate(() => window.heard!.duration)).toBeCloseTo(310, 1)
  await goTo(page, 245)
  await expect(page.getByTestId('left')).toHaveText('1 minute left')
  await goTo(page, 299)
  await expect(page.getByText('The silence is over.')).toBeVisible()
  // The last bell fades by itself, also when the learner leaves at once.
  await page.getByRole('link', { name: 'Done' }).click()
  await expect(page.getByRole('button', { name: 'Start sitting' })).toBeVisible()
  expect(await page.evaluate(() => window.heard!.paused)).toBe(false)
})

test('a sitting goes on when the browser refuses the sound three times', async ({ page }) => {
  await page.addInitScript(() => {
    const play = HTMLMediaElement.prototype.play
    let refused = 0
    HTMLMediaElement.prototype.play = function () {
      if (refused === 3) return play.call(this)
      refused++
      // A slow phone can report one refusal twice.
      queueMicrotask(() => this.dispatchEvent(new Event('error')))
      setTimeout(() => this.dispatchEvent(new Event('error')), 50)
      return Promise.reject(new DOMException('Refused', 'NotSupportedError'))
    }
  })
  await page.goto('./#/japa/sit')
  await start(page)
  await silence(page)
  await expect.poll(() => time(page)).toBeGreaterThan(0)
})

test('a sitting can be paused, and closing it stops the sound', async ({ page }) => {
  await page.goto('./#/japa/sit')
  await start(page)
  await silence(page)
  await expect.poll(() => time(page)).toBeGreaterThan(0)
  await page.getByRole('button', { name: 'Pause' }).click()
  await expect(page.getByText('Paused')).toBeVisible()
  const stopped = await time(page)
  await page.waitForTimeout(400)
  expect(await time(page)).toBe(stopped)
  await page.getByRole('button', { name: 'Go on' }).click()
  await expect.poll(() => time(page)).toBeGreaterThan(stopped)
  // As when headphones are unplugged.
  await page.evaluate(() => window.heard!.pause())
  await expect(page.getByText('Paused')).toBeVisible()
  await page.getByRole('button', { name: 'Go on' }).click()
  await page.getByRole('link', { name: 'Close' }).click()
  await expect(page.getByRole('button', { name: 'Start sitting' })).toBeVisible()
  expect(await page.evaluate(() => window.heard!.paused)).toBe(true)
})

test('the verse and the minutes are kept until the learner deletes their data', async ({ page }) => {
  await page.goto('./#/japa/sit')
  await page.getByText('Choose another verse').click()
  await page.getByRole('button', { name: /^meghaśyāmaṃ/ }).click()
  await expect(page.getByRole('region', { name: 'Meditation verse' })).toBeFocused()
  await page.getByRole('radio', { name: '20' }).check()
  await page.reload()
  await expect(page.getByRole('region', { name: 'Meditation verse' })).toContainText('dark as a cloud')
  await expect(page.getByRole('radio', { name: '20' })).toBeChecked()
  await page.goto('./#/settings/data')
  await page.getByRole('button', { name: 'Delete my data' }).click()
  await page.getByRole('button', { name: 'Delete it all' }).click()
  await expect(page.getByText('Your progress was deleted.')).toBeVisible()
  await page.goto('./#/japa/sit')
  await expect(page.getByRole('radio', { name: '10' })).toBeChecked()
})

test('the silence opened by itself leads back to the verse', async ({ page }) => {
  await page.goto('./#/japa/sit/now')
  await expect(page.getByRole('button', { name: 'Start sitting' })).toBeVisible()
})

test('chanting that plays is paused, and its lock-screen buttons come back afterwards', async ({ page }) => {
  await page.addInitScript(() => {
    const own = MediaSession.prototype.setActionHandler
    const now = ((window as unknown as { buttons: Record<string, (() => void) | null> }).buttons = {})
    // Not on the object itself: Safari's engine may make it anew when nothing holds it.
    MediaSession.prototype.setActionHandler = function (action, handler) {
      Object.assign(now, { [action]: handler })
      own.call(this, action, handler)
    }
  })
  await page.goto('./#/listen/now')
  await page.getByRole('button', { name: 'Play', exact: true }).first().click()
  await expect.poll(() => page.evaluate(() => navigator.mediaSession.playbackState)).toBe('playing')
  const title = await page.evaluate(() => navigator.mediaSession.metadata?.title)
  await page.evaluate(() => void Object.assign(window, { chanting: window.heard }))
  await page.goto('./#/japa/sit')
  await start(page)
  await silence(page)
  expect(await page.evaluate(() => (window as unknown as { chanting: HTMLMediaElement }).chanting.paused)).toBe(true)
  expect(await page.evaluate(() => navigator.mediaSession.metadata?.title)).toBe('Quiet sitting')
  await page.evaluate(() => (window as unknown as { buttons: Record<string, () => void> }).buttons.pause!())
  await expect(page.getByText('Paused')).toBeVisible()
  await page.getByRole('link', { name: 'Close' }).click()
  await expect(page.getByRole('button', { name: 'Start sitting' })).toBeVisible()
  expect(await page.evaluate(() => navigator.mediaSession.metadata?.title)).toBe(title)
  await page.evaluate(() => (window as unknown as { buttons: Record<string, () => void> }).buttons.play!())
  await expect.poll(() => page.evaluate(() => (window as unknown as { chanting: HTMLMediaElement }).chanting.paused)).toBe(false)
})

test('the silence fits a small phone, with nothing to scroll', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 640 })
  await page.goto('./#/japa/sit')
  await start(page)
  await silence(page)
  expect(await page.evaluate(() => document.documentElement.scrollHeight - innerHeight)).toBeLessThanOrEqual(0)
})

test('the page and the silence can be read in Odia', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('shloka-path-settings', JSON.stringify({ meanings: 'or', menus: true })))
  await page.goto('./#/japa/sit')
  const verse = page.locator('main section')
  await expect(verse.locator('.translated')).toHaveAttribute('lang', 'or')
  await page.locator('button.filled').click()
  await expect(page.getByTestId('left')).toHaveText('10 ମିନିଟ୍ ବାକି')
})
