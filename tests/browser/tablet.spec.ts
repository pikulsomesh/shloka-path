import { expect, type Page } from '@playwright/test'
import { test } from './scroll'

// The layout follows the window, not the name of the device, so a few sizes stand for all tablets. docs/devices/tablets.md lists them.
test.use({ viewport: { width: 820, height: 1180 }, hasTouch: true })
test.beforeEach(({ browserName }, { project }) => {
  test.skip(browserName === 'firefox' || !project.use.isMobile, 'Only the browsers that can play the part of a touch screen')
})

const upright = [[744, 1133], [800, 1280], [820, 1180], [1032, 1376]] as const
const sideways = [[1133, 744], [1180, 700], [1280, 670], [1480, 800]] as const
const pages = ['today', 'read', 'read/text/vsn', 'listen', 'listen/now', 'verse/vsn-names-7', 'practise', 'practise/text/vsn', 'practise/vsn-names-7', 'ekadashi', 'ekadashi/read', 'settings']

async function open(page: Page, name: string, [width, height]: readonly [number, number]) {
  await page.setViewportSize({ width, height })
  await page.goto(`./#/${name}`)
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
}

/** Moves the reading mode to verse 40. It starts at the top once the typefaces are there, which can undo a jump made too early. */
const goTo40 = (page: Page) =>
  expect(async () => {
    await page.locator('#vsn-names-40').evaluate((verse) => verse.scrollIntoView())
    await expect(page.locator('.place')).toContainText('Verse 40', { timeout: 1000 })
  }).toPass({ timeout: 10_000 })

const boxOf = async (page: Page, selector: string) => (await page.locator(selector).first().boundingBox())!
const menu = 'nav[aria-label="Main"]'

test('the menu is at the bottom when a tablet is upright and at the left when it is sideways', async ({ page }) => {
  for (const size of upright) {
    await open(page, 'today', size)
    const box = await boxOf(page, menu)
    expect(Math.round(box.y + box.height), `${size}`).toBe(size[1])
    expect(box.width).toBe(size[0])
  }
  for (const size of sideways) {
    await open(page, 'today', size)
    const box = await boxOf(page, menu)
    expect(box.x, `${size}`).toBe(0)
    expect(box.height).toBe(size[1])
    expect((await boxOf(page, 'main h1')).x).toBeGreaterThan(box.width)
  }
})

test('half of a split screen looks like a phone', async ({ page }) => {
  for (const size of [[375, 1180], [590, 820], [688, 1032]] as const) {
    await open(page, 'read/text/vsn', size)
    expect((await boxOf(page, menu)).y).toBeGreaterThan(size[1] - 100)
    const verse = await boxOf(page, 'article .line')
    expect((await boxOf(page, 'article > .meaning')).y, `${size}`).toBeGreaterThan(verse.y + verse.height)
  }
})

test('the meaning is beside the verse on an upright tablet', async ({ page }) => {
  for (const size of upright) {
    await open(page, 'read/text/vsn', size)
    const verse = await boxOf(page, 'article .line')
    const meaning = await boxOf(page, 'article > .meaning')
    expect(meaning.x, `${size}`).toBeGreaterThanOrEqual(verse.x + verse.width)
    expect(Math.abs(meaning.y - verse.y)).toBeLessThan(30)
  }
})

test('one verse has its words and meanings beside it', async ({ page }) => {
  for (const size of [...upright, ...sideways]) {
    await open(page, 'verse/vsn-names-7', size)
    const verse = await boxOf(page, '.verse')
    expect((await page.getByRole('heading', { name: 'Word by word' }).boundingBox())!.x, `${size}`).toBeGreaterThan(verse.x + verse.width)
  }
})

for (const size of ['small', 'huge']) {
  for (const name of pages) {
    test(`${name} is never wider than a tablet, with ${size} letters`, async ({ page }) => {
      await page.addInitScript((size) => localStorage.setItem('shloka-path-settings', JSON.stringify({ size })), size)
      for (const window of [...upright, ...sideways]) {
        await open(page, name, window)
        expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), `${name} at ${window}`).toBeLessThanOrEqual(0)
      }
    })
  }
}

test('Play stays near the thumbs and covers nothing at the end of the page', async ({ page }) => {
  for (const size of [upright[2], sideways[1]]) {
    await open(page, 'listen/now', size)
    const play = page.getByRole('button', { name: 'Play', exact: true })
    expect((await play.boundingBox())!.y).toBeGreaterThan(size[1] * 0.75)
    await expect(page.getByRole('checkbox', { name: 'Show meanings' })).toBeChecked()
    await page.locator('.choices details', { hasText: 'Choose what and how it plays' }).evaluate((details: HTMLDetailsElement) => (details.open = true))
    await page.evaluate(() => scrollTo(0, document.documentElement.scrollHeight))
    const timer = (await page.getByLabel('Sleep timer').boundingBox())!
    expect(timer.y + timer.height, `${size}`).toBeLessThan((await boxOf(page, '.play')).y)
  }
})

test('turning the tablet keeps the verse', async ({ page }) => {
  await open(page, 'ekadashi/read', upright[2])
  await goTo40(page)
  for (const [width, height] of [[1180, 820], [820, 1180]] as const) {
    await page.setViewportSize({ width, height })
    await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))))
    await expect(page.locator('.place')).toContainText('Verse 40')
  }

  await open(page, 'read/vsn-names-40', upright[2])
  await expect.poll(() => page.evaluate(() => history.state?.place?.id)).toBe('vsn-names-40')
  await page.setViewportSize({ width: 1180, height: 820 })
  await page.waitForTimeout(400) // The place is noted a moment after the page stops moving.
  expect(await page.evaluate(() => history.state.place.id)).toBe('vsn-names-40')
  await expect(page.locator('#vsn-names-40')).toBeInViewport()
})

test('turning the tablet keeps the verse even when the browser reports the new size late', async ({ page }) => {
  await page.addInitScript(() => {
    let late = false
    addEventListener('resize', (event) => {
      if (late) return
      event.stopImmediatePropagation()
      setTimeout(() => {
        late = true
        dispatchEvent(new Event('resize'))
        late = false
      }, 60)
    })
  })
  await open(page, 'ekadashi/read', upright[2])
  await goTo40(page)
  await page.setViewportSize({ width: 1180, height: 820 })
  await page.waitForTimeout(500)
  await expect(page.locator('.place')).toContainText('Verse 40')
  await expect(page.locator('#vsn-names-40')).toBeInViewport()
})

test('a place noted before the browser reports the new size is not taken for where the reader was', async ({ page }) => {
  await page.addInitScript(() => {
    let late = false
    addEventListener('resize', (event) => {
      if (late || innerWidth !== 1180) return
      event.stopImmediatePropagation()
      // A browser without scroll anchoring shows other verses now, and says that it scrolled.
      scrollBy(0, -1500)
      setTimeout(() => {
        late = true
        dispatchEvent(new Event('resize'))
      }, 400)
    })
  })
  await open(page, 'read/vsn-names-40', upright[2])
  await expect.poll(() => page.evaluate(() => history.state?.place?.id)).toBe('vsn-names-40')
  await page.waitForTimeout(500) // The app holds the verse in place until the page has settled.
  await page.setViewportSize({ width: 1180, height: 820 })
  await page.waitForTimeout(1000)
  expect(await page.evaluate(() => history.state.place.id)).toBe('vsn-names-40')
  await expect(page.locator('#vsn-names-40')).toBeInViewport()
})

for (const anchoring of ['auto', 'none']) {
  // Safari has no scroll anchoring before version 27.
  test(`somebody who starts scrolling before the letters have arrived stays there (overflow-anchor: ${anchoring})`, async ({ page }) => {
    await page.addInitScript((value) => addEventListener('DOMContentLoaded', () => document.documentElement.style.setProperty('overflow-anchor', value)), anchoring)
    await page.route('**/*.woff2', async (route) => {
      await new Promise((done) => setTimeout(done, 1500))
      await route.continue()
    })
    await page.goto('./#/ekadashi/read', { waitUntil: 'commit' })
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
    await page.keyboard.press('ArrowRight')
    await page.locator('#vsn-names-40').evaluate((verse) => verse.scrollIntoView())
    await page.evaluate(() => document.fonts.ready.then(() => {}))
    await expect(page.locator('.place')).toContainText('Verse 40')
  })
}

test('moving through a page with a keyboard never hides the chosen word behind the menu', async ({ page }) => {
  test.slow() // Sixty presses took 21 to 25 seconds in Safari's engine on GitHub, close to the limit of 30.
  await open(page, 'read/vsn-names-1', upright[2])
  await page.locator('#vsn-names-1 .word').first().focus()
  for (let i = 0; i < 60; i++) {
    await page.keyboard.press('Tab')
    const hidden = await page.evaluate((menu) => {
      const focused = document.activeElement!.getBoundingClientRect()
      return focused.bottom > document.querySelector(menu)!.getBoundingClientRect().top
    }, menu)
    expect(hidden, `after ${i + 1} presses`).toBe(false)
  }
})

test('rating a try has large buttons, beside the verse when there is room', async ({ page }) => {
  await open(page, 'practise/vsn-names-7', sideways[1])
  await page.getByRole('button', { name: 'Whole lines' }).click()
  const easy = (await page.getByRole('button', { name: 'Easy', exact: true }).boundingBox())!
  const verse = await boxOf(page, '[data-testid=verse]')
  expect(easy.x).toBeGreaterThan(verse.x + verse.width)
  expect(easy.height).toBeGreaterThanOrEqual(56)
})

test('the closing mark of a verse never stands alone on a row', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('shloka-path-settings', JSON.stringify({ script: 'odia' })))
  for (const width of [744, 800, 820, 834, 1032]) {
    await open(page, 'read/jagannathashtakam-1', [width, 1180])
    await page.evaluate(() => document.fonts.ready)
    const alone = await page.locator('article .danda').evaluateAll((marks) =>
      marks.filter((mark) => {
        const row = mark.getBoundingClientRect()
        const word = [...mark.closest('.quarter')!.querySelectorAll('[data-at]')].at(-1)!.getClientRects()
        return row.top >= word[word.length - 1]!.bottom
      }).map((mark) => mark.closest('article')!.id))
    expect(alone, `${width}`).toEqual([])
  }
})

test('letters that arrive between a scroll and the news of it do not change the verse', async ({ page }) => {
  // Safari has no scroll anchoring before version 27.
  await page.addInitScript(() => addEventListener('DOMContentLoaded', () => document.documentElement.style.setProperty('overflow-anchor', 'none')))
  let arrive = () => {}
  const arrived = new Promise<void>((done) => (arrive = done))
  await page.route('**/*.woff2', async (route) => {
    await arrived
    await route.continue()
  })
  await page.goto('./#/ekadashi/read', { waitUntil: 'commit' })
  await expect(page.locator('#vsn-names-40')).toBeAttached()
  await page.keyboard.press('ArrowRight')
  setTimeout(arrive, 100)
  // The page is busy while the letters come, so it hears of them and of the scroll at the same time.
  await page.locator('#vsn-names-40').evaluate((verse) => {
    verse.scrollIntoView()
    const end = performance.now() + 600
    while (performance.now() < end);
  })
  await page.evaluate(() => document.fonts.ready.then(() => {}))
  await expect(page.locator('.place')).toContainText('Verse 40')
})

test('a jump to a verse just after letters have arrived counts for the verse it went to', async ({ page }) => {
  await page.addInitScript(() => addEventListener('DOMContentLoaded', () => document.documentElement.style.setProperty('overflow-anchor', 'none')))
  await page.route('**/*.woff2', async (route) => {
    await new Promise((done) => setTimeout(done, 1500))
    await route.continue()
  })
  await page.goto('./#/ekadashi/read', { waitUntil: 'commit' })
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
  await page.keyboard.press('ArrowRight')
  await page.locator('#vsn-names-40').evaluate((verse) => {
    // The lines above get shorter, as with new letters, and the jump follows before the app has looked at the page again.
    document.querySelector<HTMLElement>('article')!.style.marginTop = '-42px'
    verse.scrollIntoView()
  })
  await page.evaluate(() => document.fonts.ready.then(() => {}))
  await expect(page.locator('.place')).toContainText('Verse 40')
})
