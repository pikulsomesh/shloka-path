import { expect, type Page } from '@playwright/test'
import { test } from './scroll'

test('shows a verse in three views, with its label', async ({ page }) => {
  await page.goto('./#/read/text/vsn')
  const verse = page.locator('#vsn-names-1')
  await expect(verse.getByText('Unreviewed')).toBeVisible()
  await expect(verse).toContainText('viṣṇur-vaṣaṭ-kāro')
  await page.getByRole('radio', { name: 'As printed' }).check()
  await expect(verse).toContainText('viṣṇurvaṣaṭkāro')
  await page.getByRole('radio', { name: 'By meaning' }).check()
  await expect(verse).toContainText('bhūta + bhavya + bhavat + prabhuḥ')
  await expect(verse).toContainText('The Lord of the past, present and future')
})

test('a tapped word explains its names and can be reported', async ({ page }) => {
  await page.goto('./#/read/text/vsn')
  await page.locator('#vsn-names-2').getByRole('button', { name: /jño/ }).click()
  const details = page.getByRole('dialog')
  await expect(details.getByRole('heading', { name: 'kṣetrajñaḥ' })).toBeVisible()
  await expect(details.getByRole('heading', { name: 'akṣaraḥ' })).toBeVisible()
  await expect(details).toContainText('aḥ + a becomes o, and the a falls silent')
  const report = new URL((await details.getByRole('link', { name: 'Report a mistake' }).getAttribute('href'))!)
  expect(report.pathname).toBe('/pikulsomesh/shloka-path/issues/new')
  expect(report.searchParams.get('body')).toContain('vsn-names-2, line 2')
  await page.keyboard.press('Escape')
  await expect(details).toBeHidden()
  await page.locator('#vsn-names-2').getByRole('button', { name: /jño/ }).click()
  await expect(details).toBeVisible()
})

test('a word opens from the keyboard and gets the focus back', async ({ page }) => {
  await page.goto('./#/read/text/vsn')
  const word = page.locator('#vsn-names-2').getByRole('button', { name: /jño/ })
  await word.focus()
  await page.keyboard.press('Enter')
  await expect(page.getByRole('dialog')).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(word).toBeFocused()
})

test('an address opens a verse and a name', async ({ page }) => {
  await page.goto('./#/read/vsn-names-7/62')
  await expect(page.getByRole('dialog').getByRole('heading', { name: 'trikakubdhāma' })).toBeVisible()
  await expect(page.locator('#vsn-names-7')).toBeInViewport()
})

test('settings change the text and are remembered', async ({ page }) => {
  await page.goto('./#/settings')
  await page.getByLabel('Script', { exact: true }).selectOption('devanagari')
  await page.getByRole('radio', { name: 'Dark' }).check()
  await page.reload()
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')
  await page.getByRole('link', { name: 'Read', exact: true }).click()
  await page.getByRole('link', { name: 'Start reading: Viṣṇu Sahasranāma' }).click()
  await expect(page.locator('#vsn-names-1')).toContainText('विष्णुर्-वषट्-कारो')
})

const topOf = (page: Page, id: string) => page.locator(`#${id}`).evaluate((verse) => Math.round(verse.getBoundingClientRect().top))

test('Back returns to the place the learner had reached', async ({ page }) => {
  for (const address of ['./#/read/text/vsn', './#/read/vsn-names-2']) {
    await page.goto('./#/today')
    await page.goto(address)
    await page.locator('#vsn-names-6').evaluate((verse) => window.scrollBy(0, verse.getBoundingClientRect().top - 100))
    await expect.poll(() => page.evaluate(() => history.state?.place?.id)).toBe('vsn-names-6')
    const before = await topOf(page, 'vsn-names-6') // Safari scrolls by whole pixels, so this can be 101.
    // Pressed without scrolling up to it first: on a slow machine the top of the page would become the place reached.
    await page.getByRole('navigation', { name: 'About this app' }).getByRole('link', { name: 'Settings' }).evaluate((link: HTMLElement) => link.click())
    await expect(page.getByRole('heading', { name: 'Settings' })).toBeVisible()
    await page.goBack()
    // Verses above are measured again, and their fractions of a pixel can round the other way.
    await expect.poll(() => topOf(page, 'vsn-names-6').then((top) => Math.abs(top - before)), address).toBeLessThanOrEqual(1)
  }
})

test('changing the view keeps the verse where it is', async ({ page }) => {
  await page.goto('./#/read/vsn-names-6')
  await expect(page.locator('#vsn-names-6')).toBeInViewport()
  const before = await topOf(page, 'vsn-names-6')
  for (const name of ['By meaning', 'As printed', 'Easy to say']) {
    await page.getByRole('radio', { name }).check()
    await expect.poll(() => topOf(page, 'vsn-names-6').then((top) => Math.abs(top - before)), name).toBeLessThanOrEqual(1)
  }
})

test('the display choices open over the text and keep the verse where it is', async ({ page }) => {
  await page.goto('./#/read/vsn-names-6')
  await expect(page.locator('#vsn-names-6')).toBeInViewport()
  const before = await topOf(page, 'vsn-names-6')
  const display = page.getByRole('button', { name: 'Reading settings' })
  await display.click()
  expect(await topOf(page, 'vsn-names-6')).toBe(before)
  const kept = (what: string) => expect.poll(() => topOf(page, 'vsn-names-6').then((top) => Math.abs(top - before)), what).toBeLessThanOrEqual(1)
  await page.getByRole('radio', { name: 'Huge' }).check()
  await kept('Huge')
  for (const script of ['devanagari', 'tamil']) {
    await page.getByLabel('Script', { exact: true }).selectOption(script)
    await page.evaluate(() => document.fonts.ready)
    await kept(script)
  }
  await page.keyboard.press('Escape')
  await expect(page.getByRole('radio', { name: 'Huge' })).toBeHidden()
  await expect(display).toBeFocused()
})

test('the verse does not creep when the display is changed many times and the browser scrolls by whole pixels', async ({ page }) => {
  // As Safari does: no part of a pixel, and nothing kept in place by the browser itself.
  await page.addInitScript(() => {
    const to = window.scrollTo.bind(window)
    window.scrollBy = ((by: ScrollToOptions) => to({ top: Math.trunc(scrollY + (by.top ?? 0)), behavior: 'instant' })) as typeof window.scrollBy
    addEventListener('DOMContentLoaded', () => document.head.insertAdjacentHTML('beforeend', '<style>html { overflow-anchor: none !important }</style>'))
  })
  await page.goto('./#/read/vsn-names-6')
  await expect(page.locator('#vsn-names-6')).toBeInViewport()
  await page.waitForTimeout(500)
  const before = await topOf(page, 'vsn-names-6')
  await page.getByRole('button', { name: 'Reading settings' }).click()
  for (const size of ['Huge', 'Large', 'Huge', 'Large', 'Huge', 'Large']) {
    await page.getByRole('radio', { name: size, exact: true }).check()
    await page.waitForTimeout(300)
    await expect.poll(() => topOf(page, 'vsn-names-6').then((top) => Math.abs(top - before)), size).toBeLessThanOrEqual(1)
  }
})

test('a verse opened by its address is not hidden behind the bar on a small phone', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 640 })
  // The widest letters a device is likely to use.
  await page.addInitScript(() => addEventListener('DOMContentLoaded', () => document.documentElement.style.setProperty('--ui', "'DejaVu Sans', Verdana, sans-serif")))
  await page.goto('./#/read/vsn-names-6')
  const bar = page.locator('.views')
  await expect(page.locator('#vsn-names-6')).toBeInViewport()
  expect((await bar.boundingBox())!.height).toBeLessThan(75)
  expect(await topOf(page, 'vsn-names-6')).toBeGreaterThanOrEqual(Math.round((await bar.boundingBox())!.height))
})

test('a word opens from the keyboard', async ({ page }) => {
  await page.goto('./#/read/text/vsn')
  await page.locator('#vsn-names-1').getByRole('button', { name: /viśvaṃ/ }).press('Enter')
  await expect(page.getByRole('dialog')).toBeVisible()
})

test('contents lead to a section and to every tenth verse', async ({ page }) => {
  await page.goto('./#/read/text/vsn')
  await page.getByText('Contents', { exact: true }).click()
  await page.getByRole('link', { name: 'Go to verse 41', exact: true }).click()
  await expect(page.locator('#vsn-names-41')).toBeInViewport()
})

test('the verses can be read in other Indian scripts, with the same breaks', async ({ page }) => {
  await page.goto('./#/settings')
  const choice = page.getByLabel('Script', { exact: true })
  await expect(choice.getByRole('option')).toHaveCount(9)
  for (const [script, start] of [
    ['bengali', 'বিশ্বং বিষ্ণুর্-বষট্-কারো'],
    ['gujarati', 'વિશ્વં વિષ્ણુર્-વષટ્-કારો'],
    ['kannada', 'ವಿಶ್ವಂ ವಿಷ್ಣುರ್-ವಷಟ್-ಕಾರೋ'],
    ['malayalam', 'വിശ്വം വിഷ്ണുർ-വഷട്-കാരോ'],
    ['odia', 'ବିଶ୍ୱଂ ବିଷ୍ଣୁର୍-ବଷଟ୍-କାରୋ'],
    ['tamil', 'விஶ்வம்ʼ விஷ்ணுர்-வஷட்-காரோ'],
    ['telugu', 'విశ్వం విష్ణుర్-వషట్-కారో'],
  ] as const) {
    await page.goto('./#/settings')
    await choice.selectOption(script)
    await page.goto('./#/read/vsn-names-1')
    await expect(page.locator('#vsn-names-1')).toContainText(start)
    await expect(page.locator('#vsn-names-1 .line').first()).toHaveAttribute('lang', /^sa-/)
    await expect.poll(() => page.evaluate(() => [...document.fonts].at(-1)?.status)).toBe('loaded')
  }
})
