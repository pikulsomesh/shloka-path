import { expect, test, type Page } from '@playwright/test'

// What someone at a laptop or desktop gets. The sizes are common screens after the browser's bars and Windows' own
// enlarging: 1366 by 768 at 125%, and 1920 by 1080 at 150% and at 100%.
const windows = [
  { width: 1093, height: 500 },
  { width: 1280, height: 580 },
  { width: 1920, height: 950 },
]

test.skip(({ isMobile }) => isMobile, 'For computers only.')

const topOf = (page: Page, id: string) => page.locator(`#${id}`).evaluate((verse) => Math.round(verse.getBoundingClientRect().top))

for (const viewport of windows) {
  test.describe(`${viewport.width} by ${viewport.height}`, () => {
    test.use({ viewport })

    test('a word opens beside the text and leaves it in view', async ({ page }) => {
      await page.goto('./#/read/vsn-names-7')
      await expect(page.locator('#vsn-names-7')).toBeInViewport()
      const before = await topOf(page, 'vsn-names-7')
      await page.locator('#vsn-names-7').getByRole('button', { name: /kṛṣṇo/ }).click()
      const details = page.getByRole('dialog')
      await expect(details).toContainText('Name 58')
      await expect(details).toBeInViewport()
      expect(await topOf(page, 'vsn-names-7')).toBe(before)
      const [text, side] = [await page.locator('#vsn-names-7').boundingBox(), await details.boundingBox()]
      expect(side!.x).toBeGreaterThanOrEqual(text!.x + text!.width)

      // The next word takes its place without closing the first.
      await page.locator('#vsn-names-7').getByRole('button', { name: /śāśvataḥ/ }).click()
      await expect(details).toContainText('Name 57')
      await page.keyboard.press('Escape')
      await expect(details).toBeHidden()
      await expect(page.getByRole('heading', { name: 'Contents' })).toBeVisible()
    })

    test('Play is in view without scrolling', async ({ page }) => {
      await page.goto('./#/listen/vsn-names-7')
      await expect(page.getByRole('button', { name: 'Play', exact: true })).toBeInViewport({ ratio: 1 })
    })

    test('no page is wider than the window', async ({ page }) => {
      for (const address of ['today', 'read', 'read/text/vsn', 'listen', 'listen/now', 'practise', 'practise/vsn-names-1', 'ekadashi', 'ekadashi/read', 'settings', 'help']) {
        await page.goto(`./#/${address}`)
        await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
        expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), address).toBeLessThanOrEqual(0)
      }
    })
  })
}

for (const address of ['read/vsn-names-7', 'ekadashi/read']) {
  test(`the arrow keys go from verse to verse in ${address}`, async ({ page }) => {
    await page.goto(`./#/${address}`)
    await page.evaluate(() => document.fonts.ready)
    await expect(page.getByRole('heading', { level: 1 })).toHaveCount(1)
    await page.locator('#vsn-names-7').evaluate((verse) => verse.scrollIntoView())
    // Verses are laid out as they come near the screen, which can still move this one a little.
    let start = NaN
    await expect.poll(async () => {
      const before = start
      start = await topOf(page, 'vsn-names-7')
      return start - before
    }, { intervals: [250] }).toBe(0)
    await page.keyboard.press('ArrowRight')
    await expect.poll(async () => Math.abs((await topOf(page, 'vsn-names-8')) - start)).toBeLessThanOrEqual(1)
    await page.keyboard.press('ArrowLeft')
    await expect.poll(async () => Math.abs((await topOf(page, 'vsn-names-7')) - start)).toBeLessThanOrEqual(1)
    await page.keyboard.press('ArrowLeft')
    await expect.poll(async () => Math.abs((await topOf(page, 'vsn-names-6')) - start)).toBeLessThanOrEqual(1)
  })
}

test('the arrow keys open the next and previous verse on the page for one verse', async ({ page }) => {
  await page.goto('./#/verse/vsn-names-7')
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Verse 7')
  await page.keyboard.press('ArrowRight')
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Verse 8')
  await page.keyboard.press('ArrowLeft')
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Verse 7')
})

test('the arrow keys still choose the view when the choice has the focus', async ({ page }) => {
  await page.goto('./#/read/vsn-names-7')
  await page.getByRole('radio', { name: 'Easy to say' }).focus()
  await page.keyboard.press('ArrowRight')
  await expect(page.getByRole('radio', { name: 'As printed' })).toBeChecked()
  await expect(page.locator('#vsn-names-7')).toBeInViewport()
})

test('Space plays and pauses, and the arrows change the verse, in Listen', async ({ page }) => {
  await page.goto('./#/listen/now')
  await expect(page.getByRole('button', { name: 'Play', exact: true })).toBeVisible()
  await page.keyboard.press('Space')
  await expect(page.getByRole('button', { name: 'Pause' })).toBeVisible()
  await page.keyboard.press('ArrowRight')
  await expect(page.getByTestId('place')).toContainText('2 of')
  await page.keyboard.press('ArrowLeft')
  await expect(page.getByTestId('place')).toContainText('1 of')
  await page.keyboard.press('Space')
  await expect(page.getByRole('button', { name: 'Resume' })).toBeVisible()
  // On a button Space presses that button, once.
  await page.getByRole('button', { name: 'Resume' }).focus()
  await page.keyboard.press('Space')
  await expect(page.getByRole('button', { name: 'Pause' })).toBeVisible()
})

test('Control and K goes to the search field from any page', async ({ page }) => {
  await page.goto('./#/settings')
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
  await page.keyboard.press('ControlOrMeta+k')
  await expect(page.getByRole('searchbox')).toBeFocused()
  await page.keyboard.type('trivikrama')
  await page.keyboard.press('Enter')
  await expect(page.getByRole('dialog').getByRole('heading', { name: 'trivikramaḥ' })).toBeVisible()
  await page.keyboard.press('ControlOrMeta+k')
  await expect(page.getByRole('searchbox')).toBeFocused()
})

test('a printed page is dark on white and holds only the text', async ({ page }) => {
  await page.goto('./#/settings')
  await page.getByRole('radio', { name: 'Dark' }).check()
  await page.goto('./#/read/text/vsn')
  await page.emulateMedia({ media: 'print' })
  await expect(page.locator('#vsn-names-1')).toBeVisible()
  await expect(page.getByRole('searchbox')).toBeHidden()
  await expect(page.getByRole('navigation', { name: 'Main' })).toBeHidden()
  await expect(page.locator('#vsn-names-1 .line').first()).toHaveCSS('color', 'rgb(51, 32, 26)')
})

test('one tap on any page switches between light and dark, and the choice is kept', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'light' })
  await page.goto('./#/read/text/vsn')
  const paper = page.locator('body')
  await expect(paper).toHaveCSS('background-color', 'rgb(255, 248, 241)')
  // Until something is chosen, the app and the button follow the device.
  await page.emulateMedia({ colorScheme: 'dark' })
  await expect(paper).toHaveCSS('background-color', 'rgb(26, 17, 13)')
  await page.getByRole('button', { name: 'Light colours' }).click()
  await expect(paper).toHaveCSS('background-color', 'rgb(255, 248, 241)')
  await expect(page.locator('meta[name=theme-color]').last()).toHaveAttribute('content', '#fff8f1')
  await page.getByRole('button', { name: 'Dark colours' }).click()
  await page.emulateMedia({ colorScheme: 'light' })
  await page.goto('./#/settings')
  await page.reload()
  await expect(paper).toHaveCSS('background-color', 'rgb(26, 17, 13)')
  await expect(page.getByRole('radio', { name: 'Dark' })).toBeChecked()
  await page.getByRole('radio', { name: 'Same as device' }).check()
  await expect(paper).toHaveCSS('background-color', 'rgb(255, 248, 241)')
})

test('a dark app is dark before it has loaded', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'light' })
  await page.addInitScript(() => localStorage.setItem('shloka-path-settings', '{"theme":"dark"}'))
  await page.route('**/*.js', (route) => route.abort())
  await page.goto('./')
  await expect(page.locator('body')).toHaveCSS('background-color', 'rgb(26, 17, 13)')
})

test('the title bar follows the chosen colours', async ({ page }) => {
  await page.goto('./#/settings')
  await page.getByRole('radio', { name: 'Dark' }).check()
  await expect(page.locator('meta[name=theme-color]').first()).toHaveAttribute('content', '#1a110d')
})
