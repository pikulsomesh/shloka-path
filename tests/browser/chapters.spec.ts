import { expect, test as pages, type Page } from '@playwright/test'
import { test } from './scroll'

/** The files of chapters that the page has asked for. */
function chaptersAsked(page: Page): string[] {
  const asked: string[] = []
  page.on('request', (request) => {
    const chapter = /assets\/(\d\d)-chapter-/.exec(request.url())?.[1]
    if (chapter && !request.serviceWorker()) asked.push(chapter)
  })
  return asked
}

test.use({ serviceWorkers: 'block' })

test('no chapter is fetched until it is needed, and then only that one', async ({ page }) => {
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

test('a verse deep in a chapter opens in its place and stays there', async ({ page }) => {
  await page.goto('./#/read/gita-18-66')
  const place = () => page.locator('#gita-18-66').evaluate((verse) => Math.round(verse.getBoundingClientRect().top - parseFloat(getComputedStyle(verse).scrollMarginTop)))
  await expect.poll(async () => Math.abs(await place())).toBeLessThanOrEqual(1)
  await page.waitForTimeout(500)
  expect(Math.abs(await place())).toBeLessThanOrEqual(1)
})

test('chapters lead to each other, Back returns, and the book opens where it was left', async ({ page }) => {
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
  await page.route('**/05-chapter-*', (route) => route.abort())
  await page.goto('./#/read/gita-5-1')
  await expect(page.getByRole('alert')).toContainText('could not be fetched')
  await page.unroute('**/05-chapter-*')
  await page.getByRole('button', { name: 'Try again' }).click()
  await expect(page.locator('#gita-5-1')).toContainText('saṃnyāsaṃ')
})

pages('with several verses to a page, the next chapter still fits when its words arrive', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('shloka-path-settings', JSON.stringify({ pages: 'fit' })))
  await page.goto('./#/read/gita-1-46')
  const next = page.getByRole('button', { name: 'Next', exact: true })
  while (!(await page.locator('#gita-2-2').count())) await next.click()
  await expect(page.locator('#gita-2-2')).toContainText('From where has this faintness')
  const over = () => page.evaluate(() => (document.querySelectorAll('article').length > 1 ? document.documentElement.scrollHeight - innerHeight : 0))
  await expect.poll(over).toBeLessThanOrEqual(1)
})
