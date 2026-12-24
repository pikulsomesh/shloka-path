import { expect, test, type Page } from '@playwright/test'
import { test as longPage } from './scroll'
import { expectPlace } from './place'

/** The files of chapters that the page has asked for. */
function chaptersAsked(page: Page): string[] {
  const asked: string[] = []
  page.on('request', (request) => {
    const chapter = /assets\/(\d\d)-chapter-/.exec(request.url())?.[1]
    if (chapter && !request.serviceWorker()) asked.push(chapter)
  })
  return asked
}

/**
 * Keeps these files from the page. The answer brings the connection back, but only once the page is opened again. The
 * page also asks for a missing chapter by itself, which on a slow machine came before the tap on "Try again".
 */
async function cutOff(page: Page, files: string): Promise<() => void> {
  let off = true
  await page.route(files, (route) => (off ? route.abort() : route.continue()))
  return () => page.on('request', (request) => { if (request.isNavigationRequest()) off = false })
}

test.use({ serviceWorkers: 'block' })
longPage.use({ serviceWorkers: 'block' })

longPage('no chapter is fetched until it is needed, and then only that one', async ({ page }) => {
  const asked = chaptersAsked(page)
  for (const address of ['today', 'read', 'listen', 'practise', 'practise/text/gita', 'by-heart/text/gita']) {
    await page.goto(`./#/${address}`)
    await expect(page.locator('main h1, main h2').first()).toBeVisible()
  }
  await page.waitForLoadState('networkidle')
  expect(asked).toEqual([])
  await page.goto('./#/read/gita-2-47')
  const verse = page.locator('#gita-2-47')
  await expect(verse).toBeInViewport()
  await expect(verse).toContainText('phaleṣu')
  await expect(verse.locator('.meaning')).toContainText('action')
  expect(asked).toEqual(['02'])
  await expect(page.locator('article')).toHaveCount(72)
})

longPage('a verse deep in a chapter opens in its place and stays there', async ({ page }) => {
  await page.goto('./#/read/gita-18-66')
  const place = () => page.locator('#gita-18-66').evaluate((verse) => Math.round(verse.getBoundingClientRect().top - parseFloat(getComputedStyle(verse).scrollMarginTop)))
  await expect.poll(async () => Math.abs(await place())).toBeLessThanOrEqual(1)
  await page.waitForTimeout(500)
  expect(Math.abs(await place())).toBeLessThanOrEqual(1)
})

longPage('chapters lead to each other, Back returns, and the book opens where it was left', async ({ page }) => {
  await page.goto('./#/read/text/gita')
  await expect(page.locator('#gita-1-1')).toContainText('dharma')
  const chapters = page.getByRole('navigation', { name: 'Chapters' })
  await expect(chapters.getByRole('link')).toHaveText([/Chapter 2/])
  await chapters.getByRole('link').scrollIntoViewIfNeeded()
  await expect.poll(() => page.evaluate(() => localStorage.getItem('shloka-path-reading-place'))).toMatch(/gita-1-4\d/)
  await chapters.getByRole('link').click()
  await expect(page.locator('#gita-2-1')).toBeInViewport()
  await expect(page.locator('#gita-1-1')).toHaveCount(0)
  await expect.poll(() => page.evaluate(() => localStorage.getItem('shloka-path-reading-place'))).toContain('gita-2-')
  await page.goBack()
  await expect(page.locator('#gita-1-47')).toBeInViewport()
  await expect.poll(() => page.evaluate(() => localStorage.getItem('shloka-path-reading-place'))).toMatch(/gita-1-4\d/)
  // Also from a chapter that was not scrolled.
  await page.goto('./#/today')
  await page.goto('./#/read/text/gita')
  await expect(page.locator('#gita-1-1')).toHaveCount(1)
  await page.goto('./#/read/gita-5-1')
  await expect(page.locator('#gita-5-1')).toBeInViewport()
  await page.goBack()
  await expect(page.locator('#gita-1-1')).toHaveCount(1)
  await page.goto('./#/today')
  await page.goto('./#/read/gita-3-1')
  await expect.poll(() => page.evaluate(() => localStorage.getItem('shloka-path-reading-place'))).toContain('gita-3-')
  await page.goto('./#/read')
  await page.goto('./#/read/text/gita')
  await expect(page.locator('#gita-3-1')).toHaveCount(1)
})

const next = (page: Page) => page.getByRole('button', { name: 'Next', exact: true })
const back = (page: Page) => page.getByRole('button', { name: 'Back', exact: true })

test('pages turn from one chapter into the next and back, and the book opens where it was left', async ({ page }) => {
  const asked = chaptersAsked(page)
  await page.goto('./#/read/gita-18-30')
  await expect(page.locator('#gita-18-30')).toContainText('pravṛttiṃ')
  await expectPlace(page, 'Chapter 18 · Verse 30 of 78')
  await page.waitForLoadState('networkidle')
  expect(asked).toEqual(['18'])
  await page.goto('./#/read/gita-1-47')
  await expect(page.locator('#gita-1-47')).toBeVisible()
  await next(page).click()
  await expect(page.locator('#gita-2-1')).toContainText('Madhusūdana spoke')
  await expect(page).toHaveURL(/#\/read\/gita-2-1$/)
  await page.goto('./#/read/gita-4-1')
  await expect(page.locator('#gita-4-1')).toBeVisible()
  await back(page).click()
  await expect(page.locator('#gita-3-43')).toContainText('durāsadam')
  await page.goto('./#/read')
  await page.goto('./#/read/text/gita')
  await expect(page.locator('#gita-3-43')).toContainText('durāsadam')
})

test('a full screen of verses still fits when a chapter arrives late', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('shloka-path-settings', JSON.stringify({ pages: 'fit', withMeaning: 'off' })))
  await page.setViewportSize({ width: 412, height: 839 }) // On a lower screen the next chapter begins on a page of its own.
  await page.route('**/06-chapter-*', async (route) => {
    await new Promise((later) => setTimeout(later, 800))
    await route.continue()
  })
  await page.goto('./#/read/gita-5-29')
  await expect(page.locator('#gita-6-1')).toContainText('anāśritaḥ')
  const over = () => page.locator('article').evaluateAll((all) => all.at(-1)!.getBoundingClientRect().bottom - document.querySelector('nav[aria-label=Pages]')!.getBoundingClientRect().top)
  await expect.poll(over).toBeLessThanOrEqual(1)
})

test('a page whose chapter cannot be fetched says so', async ({ page }) => {
  const connect = await cutOff(page, '**/02-chapter-*')
  await page.goto('./#/read/gita-1-47')
  await next(page).click()
  await expect(page.getByRole('alert')).toContainText('could not be fetched')
  connect()
  await page.getByRole('button', { name: 'Try again' }).click()
  await expect(page.locator('#gita-2-1')).toContainText('Madhusūdana spoke')
})

test('search looks through every chapter', async ({ page }) => {
  await page.goto('./#/read')
  await page.getByRole('searchbox').fill('sarvadharmān parityajya')
  await expect(page.getByRole('link', { name: /Chapter 18/ }).first()).toBeVisible()
})

test('pages that show one verse draw it when its chapter arrives', async ({ page }) => {
  await page.goto('./#/verse/gita-4-7')
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Verse 4.7')
  await expect(page.locator('main')).toContainText('yadā')
  await page.goto('./#/practise/gita-6-5')
  await expect(page.locator('main')).toContainText('ātman')
  await page.goto('./#/print/gita')
  await expect(page.locator('main')).toContainText('sañjaya')
})

test('a chapter that cannot be fetched says so, and can be tried again', async ({ page }) => {
  const connect = await cutOff(page, '**/05-chapter-*')
  await page.goto('./#/read/gita-5-1')
  await expect(page.getByRole('alert')).toContainText('could not be fetched')
  connect()
  await page.getByRole('button', { name: 'Try again' }).click()
  await expect(page.locator('#gita-5-1')).toContainText('saṃnyāsaṃ')
})
