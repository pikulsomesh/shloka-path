import { expect, test, type Page } from '@playwright/test'
import { expectPlace } from './place'

const next = (page: Page) => page.getByRole('button', { name: 'Next', exact: true })
const back = (page: Page) => page.getByRole('button', { name: 'Back', exact: true })
const shown = (page: Page) => page.locator('article').evaluateAll((all) => all.map(({ id }) => id))
const saved = (page: Page, settings: object) => page.addInitScript((value) => localStorage.setItem('shloka-path-settings', value), JSON.stringify(settings))
const swipe = (page: Page, from: number, to: number) =>
  page.evaluate(([from, to]) => {
    // Safari's engine lets no script make a Touch, so the events carry only what the app reads.
    const finger = (type: string, x: number, down: boolean) => {
      const at = { identifier: 1, clientX: x, clientY: 300 }
      window.dispatchEvent(Object.assign(new Event(type), { touches: down ? [at] : [], changedTouches: [at] }))
    }
    finger('touchstart', from!, true)
    finger('touchend', to!, false)
  }, [from, to])

test('a book opens on one verse with its meaning in view, and turns page by page', async ({ page }) => {
  await page.goto('./#/read')
  await page.getByRole('link', { name: 'Start reading: Viṣṇu Sahasranāma' }).click()
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Viṣṇu Sahasranāma')
  await expect(page.locator('article')).toHaveCount(1)
  await expect(page.getByText('Let one meditate on Viṣṇu')).toBeInViewport()
  await expect(page.getByRole('navigation', { name: 'Main' })).toHaveCount(0)
  await expect(back(page)).toBeDisabled()

  await page.goto('./#/read/vsn-names-43')
  await expectPlace(page, 'Verse 43 of 107')
  await expect(page.getByText('in whom yogis delight').first()).toBeInViewport()
  await expect(page.locator('details:not(.panel *)')).toHaveCount(0) // Nothing is folded away.
  await next(page).click()
  await expect(page.locator('#vsn-names-44')).toBeInViewport()
  expect(await shown(page)).toEqual(['vsn-names-44'])
  await expect(page).toHaveURL(/#\/read\/vsn-names-44$/)
  await page.keyboard.press('ArrowRight')
  await expect(page.locator('#vsn-names-45')).toBeVisible()
  await page.keyboard.press('ArrowLeft')
  await back(page).click()
  await expect(page.locator('#vsn-names-43')).toBeVisible()
})

test('a swipe turns the page, but not from the edge of the screen', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'Only with a touch screen')
  const right = page.viewportSize()!.width - 60 // Clear of the edge, also on a narrow phone.
  await page.goto('./#/read/vsn-names-43')
  await expect(page.locator('#vsn-names-43')).toBeVisible()
  await swipe(page, right, 100)
  await expect(page.locator('#vsn-names-44')).toBeVisible()
  await swipe(page, 100, right)
  await expect(page.locator('#vsn-names-43')).toBeVisible()
  await swipe(page, 5, right)
  await page.waitForTimeout(200)
  expect(await shown(page)).toEqual(['vsn-names-43'])
})

test('a full screen of verses never needs scrolling, and no verse is passed over', async ({ page }) => {
  await page.setViewportSize({ width: 900, height: 1000 })
  await saved(page, { pages: 'fit' })
  await page.goto('./#/read/gita-17-1')
  await expect(page.locator('#gita-17-1')).toBeVisible()
  await page.evaluate(() => document.fonts.ready)
  await expect.poll(async () => (await shown(page)).length).toBeGreaterThan(1)
  const pages: string[][] = []
  for (;;) {
    const here = await shown(page)
    pages.push(here)
    expect(await page.evaluate(() => document.documentElement.scrollHeight - innerHeight), here.join()).toBeLessThanOrEqual(1)
    if (!(await next(page).isVisible())) break
    await next(page).click()
    await expect.poll(async () => (await shown(page))[0]).not.toBe(here[0])
  }
  const verses = pages.flat()
  // Chapters 17 and 18.
  expect(verses).toEqual([...Array.from({ length: 28 }, (_, i) => `gita-17-${i + 1}`), ...Array.from({ length: 78 }, (_, i) => `gita-18-${i + 1}`)])
  await back(page).click()
  await expect.poll(async () => (await shown(page)).at(-1)).toBe(verses[verses.indexOf(pages.at(-1)![0]!) - 1])
})

test('the last page keeps room for what stands below the last verse', async ({ page }) => {
  await page.setViewportSize({ width: 820, height: 1180 })
  await saved(page, { pages: 'fit', script: 'odia', meanings: 'or' })
  await page.goto('./#/book/shanti-mantras/text/1')
  await expect(page.locator('#block-0')).toBeVisible()
  await page.evaluate(() => document.fonts.ready)
  // By its place, because the menus are in Odia.
  const next = page.locator('button.next')
  for (;;) {
    const place = await page.getByRole('status').first().textContent()
    expect(await page.evaluate(() => document.documentElement.scrollHeight - innerHeight), place!).toBeLessThanOrEqual(1)
    if (!(await next.isVisible())) break
    await next.click()
  }
  await expect(page.locator('.page > p a.go')).toBeInViewport()
})

test('the page size and the meanings are chosen in one place and remembered', async ({ page }) => {
  await page.goto('./#/read/vsn-names-43')
  await page.getByRole('button', { name: 'Reading settings' }).click()
  await page.getByRole('radio', { name: 'Full screen' }).check()
  await page.getByRole('group', { name: 'Meaning', exact: true }).getByRole('radio', { name: 'Off' }).check()
  await page.keyboard.press('Escape')
  await expect(page.locator('#vsn-names-43')).toBeVisible()
  await expect(page.getByText('in whom yogis delight')).toHaveCount(0)
  // The lowest screens have room for one verse only.
  if (page.viewportSize()!.height > 600) await expect(page.locator('#vsn-names-44')).toBeVisible()
  const before = await shown(page)
  await page.reload()
  await expect.poll(() => shown(page)).toEqual(before)
  await expect(page.getByText('in whom yogis delight')).toHaveCount(0)
  await page.getByRole('button', { name: 'Reading settings' }).click()
  await page.getByRole('radio', { name: 'Scroll' }).click()
  await expect(page.locator('#vsn-names-43')).toBeInViewport()
  await expect(page.locator('article')).toHaveCount(196)
})

test('the list finds a verse, and leads back to the page that was left', async ({ page }) => {
  await page.goto('./#/read/vsn-names-43')
  await page.getByRole('link', { name: 'All verses' }).click()
  await expect(page.locator('li#vsn-names-43 a')).toBeInViewport()
  await expect(page.locator('li#vsn-names-43 a')).toHaveAttribute('aria-current', 'true')
  await expect(page.getByRole('link', { name: 'Continue: Verse 43' })).toHaveAttribute('href', '#/read/vsn-names-43')
  await page.locator('li#vsn-names-46 a').click()
  await expectPlace(page, 'Verse 46 of 107')
  await page.getByRole('link', { name: 'All verses' }).click()
  await page.getByRole('button', { name: 'Go to verse 91' }).click()
  await expect(page.locator('li#vsn-names-91 a')).toBeInViewport()
  await page.getByRole('searchbox').fill('7')
  await page.keyboard.press('Enter')
  await expectPlace(page, 'Verse 7 of 107')
})

test('every book opens where it was left, and Back in the browser leaves the book', async ({ page }) => {
  await page.goto('./#/read')
  await page.getByRole('list', { name: 'Good ones to begin with' }).getByRole('link', { name: 'Madhurāṣṭakam' }).click()
  await next(page).click()
  await next(page).click()
  await expect(page.locator('#madhurashtakam-3')).toBeVisible()
  await page.goBack()
  await expect(page.getByRole('heading', { level: 1, name: 'Read' })).toBeVisible()
  await page.goto('./#/read/vsn-names-5')
  await expect(page.locator('#vsn-names-5')).toBeVisible()
  await page.goto('./#/read/text/madhurashtakam')
  await expect(page.locator('#madhurashtakam-3')).toBeVisible()
})

test('a word and an address with a name open its explanation', async ({ page }) => {
  await page.goto('./#/read/vsn-names-7/62')
  await expect(page.getByRole('dialog').getByRole('heading', { name: 'trikakubdhāma' })).toBeVisible()
  await page.keyboard.press('Escape')
  await page.locator('#vsn-names-7 .word').first().click()
  await expect(page.getByRole('dialog')).toBeVisible()
  await page.keyboard.press('ArrowRight')
  await expectPlace(page, 'Verse 7 of 107')
})

test('the full reading turns page by page, keeps its place and is finished on the last page', async ({ page }) => {
  await page.goto('./#/ekadashi')
  await page.getByRole('link', { name: 'Start the full reading' }).click()
  await expect(back(page)).toBeDisabled()
  for (let i = 0; i < 3; i++) await next(page).click()
  const place = () => page.evaluate(() => localStorage.getItem('shloka-path-ekadashi-place'))
  const left = await shown(page)
  await expect.poll(place).toBe(left[0])
  await page.reload()
  await expect(page.locator(`#${left[0]}`)).toBeVisible()
  await page.evaluate(() => localStorage.setItem('shloka-path-ekadashi-place', 'vsn-names-107'))
  await page.reload()
  await expectPlace(page, 'Verse 107 of 107')
  const finish = page.getByRole('button', { name: 'Finish the reading' })
  while (!(await finish.isVisible())) await next(page).click()
  await finish.click()
  await expect(page.getByRole('status').filter({ hasText: 'Reading finished. That makes 1 full reading.' })).toBeVisible()
  expect(await place()).toBeNull()
})

test('the pages fit narrow phones with huge letters, in every script', async ({ page }) => {
  test.slow() // Thirty pages, each loaded twice.
  await page.setViewportSize({ width: 320, height: 640 })
  for (const script of ['roman', 'devanagari', 'odia', 'tamil', 'malayalam']) {
    for (const [pages, meanings] of [['one', 'en'], ['fit', 'hi'], ['fit', 'or']]) {
      await page.goto('./#/credits')
      await page.evaluate((value) => localStorage.setItem('shloka-path-settings', value), JSON.stringify({ script, pages, meanings, menus: 'on', size: 'huge' }))
      for (const address of ['read/vsn-names-43', 'list/text/vsn']) {
        await page.goto(`./#/${address}`)
        await page.reload()
        await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
        expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), `${address} ${script} ${pages} ${meanings}`).toBeLessThanOrEqual(0)
      }
    }
  }
})
