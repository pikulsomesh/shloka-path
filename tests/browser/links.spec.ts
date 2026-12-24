import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'

const SETTINGS = 'shloka-path-settings'
const start = (page: Page, settings: object) =>
  page.addInitScript(([key, value]) => { if (!localStorage.getItem(key!)) localStorage.setItem(key!, value!) }, [SETTINGS, JSON.stringify(settings)])
const saved = (page: Page) => page.evaluate((key) => { const { script, meanings } = JSON.parse(localStorage.getItem(key)!); return [script, meanings] }, SETTINGS)
/** What the store that syncs holds. */
const inStore = (page: Page) => page.evaluate(() => new Promise<unknown[]>((done, fail) => {
  const request = indexedDB.open('shloka-path')
  request.onerror = () => fail(request.error)
  request.onsuccess = () => {
    if (!request.result.objectStoreNames.contains('settings')) return done([])
    const all = request.result.transaction('settings').objectStore('settings').getAllKeys()
    all.onsuccess = () => { done(all.result); request.result.close() }
  }
}))
const bar = (page: Page) => page.getByRole('complementary', { name: /Language of this link/ })

test('somebody new sees the app as the link asks, now and later, and nothing is sent to other devices', async ({ page }) => {
  await page.goto('./?language=or&script=odia#/today')
  await expect(page.locator('html')).toHaveAttribute('lang', 'or')
  await expect(page.locator('html')).toHaveAttribute('data-script', 'odia')
  await expect(page).toHaveURL(/shloka-path\/#\/today$/)
  await expect(page.locator('aside')).toHaveCount(0)

  await page.goto('./#/verse/vsn-names-7')
  await expect(page.locator('html')).toHaveAttribute('lang', 'or')
  await expect(page.locator('.verse')).toContainText('ଅଗ୍ରାହ୍ୟଃ')
  expect(await saved(page)).toEqual(['odia', 'or'])
  expect(await inStore(page)).not.toContain('script')
  expect(await inStore(page)).not.toContain('meanings')
})

test('English meanings stay beside Odia letters when the link says so', async ({ page }) => {
  await page.goto('./?language=en&script=odia#/verse/vsn-names-7')
  await expect(page.locator('.verse')).toContainText('ଅଗ୍ରାହ୍ୟଃ')
  await expect(page.getByRole('heading', { name: 'Word by word' })).toBeVisible()
  expect(await saved(page)).toEqual(['odia', 'en'])
})

test('a reader’s own choice comes back with one tap, and is what stays saved', async ({ page }) => {
  await start(page, { script: 'devanagari', meanings: 'en', menus: 'on', languageFrom: 'script' })
  await page.goto('./?language=or&script=odia#/verse/vsn-names-7')
  await expect(page.locator('.verse')).toContainText('ଅଗ୍ରାହ୍ୟଃ')
  expect(await saved(page)).toEqual(['devanagari', 'en'])
  const back = page.getByRole('button', { name: /English · देवनागरी/ })
  await expect(back).toBeVisible()

  await page.reload()
  await expect(page.locator('.verse')).toContainText('ଅଗ୍ରାହ୍ୟଃ')
  await back.click()
  await expect(page.locator('.verse')).toContainText('अग्राह्यः')
  await expect(page.locator('html')).toHaveAttribute('lang', 'en')
  await expect(page.getByRole('main')).toBeFocused()
  await expect(bar(page)).toHaveCount(0)
  await page.reload()
  await expect(page.locator('.verse')).toContainText('अग्राह्यः')
})

test('a reader can keep what the link brought, on a reading page too', async ({ page }) => {
  await start(page, { script: 'roman', meanings: 'en', menus: 'on', languageFrom: 'script' })
  await page.goto('./?language=en&script=telugu#/read/vsn-names-7')
  await expect(bar(page)).toContainText('This link is set to English, with Telugu letters.')
  await bar(page).getByRole('button', { name: 'Keep it' }).click()
  await expect(bar(page)).toHaveCount(0)
  expect(await saved(page)).toEqual(['telugu', 'en'])
  await expect.poll(() => inStore(page)).toContain('script')
})

/** Choices that come from elsewhere, as they do after signing in. */
async function receive(page: Page, settings: Record<string, string>) {
  const at = Date.now() + 1000
  const file = { format: 'shloka-path-progress', version: 1, clearedAt: 0, events: [], settings: Object.fromEntries(Object.entries(settings).map(([key, value]) => [key, { value, at }])) }
  await page.goto('./#/settings/data')
  await page.locator('input[type=file][accept*=json]').first().setInputFiles({ name: 'progress.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(file)) })
}

test('the choices of an account take the place of those a new reader got from a link', async ({ page }) => {
  await page.goto('./?language=or&script=odia#/today')
  await expect(page.locator('html')).toHaveAttribute('lang', 'or')
  await receive(page, { script: 'devanagari' })
  await expect(page.locator('html')).toHaveAttribute('data-script', 'devanagari')
  await expect(page.locator('html')).toHaveAttribute('lang', 'en')
  expect(await saved(page)).toEqual(['devanagari', 'en'])
  expect(await inStore(page)).not.toContain('meanings')
})

test('a choice that arrives while a link is shown waits behind it', async ({ page }) => {
  await start(page, { script: 'devanagari', meanings: 'en', menus: 'on', languageFrom: 'script' })
  await page.goto('./?language=or&script=odia#/today')
  await receive(page, { script: 'telugu' })
  await expect(page.getByRole('button', { name: /English · తెలుగు/ })).toBeVisible()
  await expect(page.locator('html')).toHaveAttribute('data-script', 'odia')
  await page.getByRole('button', { name: /English · తెలుగు/ }).click()
  await expect(page.locator('html')).toHaveAttribute('data-script', 'telugu')
  await expect(page.locator('html')).toHaveAttribute('lang', 'en')
})

test('an older link, and one with unknown words in it, open as ever', async ({ page }) => {
  await page.goto('./?language=klingon&script=xyz#/verse/vsn-names-7')
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Verse 7')
  await expect(page).toHaveURL(/shloka-path\/#\/verse\/vsn-names-7$/)
  await expect(page.locator('html')).toHaveAttribute('data-script', 'roman')
  await expect(bar(page)).toHaveCount(0)
})

test('the app is shared in a language for somebody else, and the reader’s own stays', async ({ page }) => {
  // The clipboard is replaced, because Safari's engine lets no test read it.
  await page.addInitScript(() => {
    const copied: string[] = []
    Object.assign(window, { copied })
    Object.defineProperty(navigator, 'clipboard', { value: { writeText: async (text: string) => void copied.push(text) } })
  })
  await page.goto('./#/credits')
  await page.getByRole('button', { name: 'Share the app' }).click()
  const sheet = page.getByRole('dialog', { name: 'Share the app' })
  await sheet.getByLabel('Their language').selectOption('or')
  await expect(sheet.getByLabel('Letters of the verses')).toHaveValue('odia')
  await expect(sheet).toContainText('ବିଶ୍ୱଂ')
  await sheet.getByLabel('Letters of the verses').selectOption('devanagari')
  await sheet.getByRole('button', { name: 'Copy link' }).click()
  await expect(sheet.getByRole('status')).toHaveText('Copied.')
  expect(await page.evaluate(() => (window as unknown as { copied: string[] }).copied)).toEqual(['https://pikulsomesh.github.io/shloka-path/?language=or&script=devanagari#/today'])
  await page.keyboard.press('Escape')
  await expect(sheet).toBeHidden()
  await expect(page.locator('html')).toHaveAttribute('lang', 'en')
  expect(await saved(page)).toEqual(['roman', 'en'])
})

test('the way back closes the sheet for sharing', async ({ page }) => {
  await page.goto('./#/library')
  await page.goto('./#/credits')
  await page.getByRole('button', { name: 'Share the app' }).click()
  await expect(page.getByRole('dialog', { name: 'Share the app' })).toBeVisible()
  await page.goBack()
  await expect(page.getByRole('heading', { level: 1, name: 'Library' })).toBeVisible()
  await expect(page.getByRole('dialog')).toHaveCount(0)
})

test('a page being read is shared from the panel behind the gear, which stays open', async ({ page }) => {
  await page.goto('./#/read/vsn-names-7')
  await page.getByRole('button', { name: 'Reading settings' }).click()
  await page.getByRole('button', { name: 'Share this page' }).click()
  const sheet = page.getByRole('dialog', { name: 'Share this page' })
  await expect(sheet.getByLabel('Link', { exact: true })).toHaveValue(/language=en&script=roman#\/read\/vsn-names-7$/)
  await page.keyboard.press('Escape')
  await expect(sheet).toBeHidden()
  await expect(page.getByRole('button', { name: 'Share this page' })).toBeVisible()
})

for (const theme of ['light', 'dark']) test(`both can be used by everyone on a small phone, in ${theme} colours`, async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 })
  await start(page, { script: 'devanagari', meanings: 'en', menus: 'on', languageFrom: 'script', theme })
  await page.goto('./?language=hi&script=telugu#/list/text/vsn')
  await expect(page.locator('html')).toHaveAttribute('lang', 'hi')
  await expect(page.locator('aside button')).toHaveCount(2)
  const check = async (part: string) => {
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0)
    const { violations } = await new AxeBuilder({ page }).include(part).withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).analyze()
    expect(violations.map(({ id, nodes }) => `${id} at ${nodes[0]?.target}`)).toEqual([])
  }
  await check('aside')
  await page.locator('aside button').nth(1).click()
  await page.getByRole('button', { name: 'Share this book' }).click()
  const sheet = page.getByRole('dialog', { name: 'Share this book' })
  await expect(sheet).toBeVisible()
  expect(await sheet.evaluate((dialog) => dialog.scrollWidth - dialog.clientWidth)).toBeLessThanOrEqual(0)
  await check('dialog[open]')
})
