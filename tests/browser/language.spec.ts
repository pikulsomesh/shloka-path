import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'
import { serveCopy } from './site'

const SETTINGS = 'shloka-path-settings'
const start = (page: Page, settings: object) =>
  page.addInitScript(([key, value]) => { if (!localStorage.getItem(key!)) localStorage.setItem(key!, value!) }, [SETTINGS, JSON.stringify(settings)])

test('one choice puts meanings and menus in Hindi, and a tick puts the menus back', async ({ page }) => {
  await page.goto('./#/settings')
  await page.getByRole('main').getByLabel('Language', { exact: true }).selectOption('hi')
  await expect(page.getByRole('heading', { level: 1, name: 'सेटिंग' })).toBeVisible()
  await expect(page.locator('html')).toHaveAttribute('lang', 'hi')
  await expect(page.getByText('Claude', { exact: false }).first()).toBeVisible()
  await page.getByRole('checkbox', { name: 'मेन्यू और बटन भी' }).uncheck()
  await expect(page.getByRole('heading', { level: 1, name: 'Settings' })).toBeVisible()
  await expect(page.locator('html')).toHaveAttribute('lang', 'en')
  await expect(page.getByRole('main').getByLabel('Language', { exact: true })).toHaveValue('hi')
})

test('a language with no menus of its own does not offer them', async ({ page }) => {
  await page.goto('./#/settings')
  await page.getByRole('main').getByLabel('Language', { exact: true }).selectOption('ta')
  await expect(page.getByText('Menus and buttons stay in English for now.')).toBeVisible()
  await expect(page.getByRole('checkbox', { name: 'Menus and buttons too' })).toHaveCount(0)
})

test('whoever had chosen Odia meanings before keeps English menus', async ({ page }) => {
  await start(page, { meanings: 'or' })
  await page.goto('./#/settings')
  await expect(page.getByRole('heading', { level: 1, name: 'Settings' })).toBeVisible()
  await expect(page.getByRole('checkbox', { name: 'Menus and buttons too' })).not.toBeChecked()
})

for (const language of ['hi', 'or']) {
  test(`in ${language}, the menu stays on one row on a narrow phone and every main screen fits`, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 })
    await start(page, { meanings: language, menus: 'on' })
    for (const route of ['', 'read', 'read/text/vsn', 'listen', 'listen/now', 'practise', 'practise/text/vsn', 'by-heart', 'ekadashi', 'settings', 'ekadashi-day']) {
      await page.goto(`./#/${route}`)
      await expect(page.locator('html')).toHaveAttribute('lang', language)
      await expect(page.getByRole('heading', { level: 1 })).toHaveText(/[\u0900-\u0b7f]/)
      expect(await page.evaluate(() => document.documentElement.scrollWidth), route).toBeLessThanOrEqual(320)
    }
    const entries = page.locator('nav.menu a[href]')
    await expect(entries).toHaveCount(5)
    const boxes = await entries.evaluateAll((links) => links.map((link) => {
      const { top, height, left, right } = link.getBoundingClientRect()
      return { top, height, left, right, spill: link.scrollWidth - link.clientWidth }
    }))
    expect(new Set(boxes.map(({ top }) => top)).size).toBe(1)
    expect(new Set(boxes.map(({ height }) => height)).size).toBe(1)
    expect(Math.min(...boxes.map(({ left }) => left))).toBeGreaterThanOrEqual(0)
    expect(Math.max(...boxes.map(({ right }) => right))).toBeLessThanOrEqual(320)
    expect(Math.max(...boxes.map(({ spill }) => spill))).toBeLessThanOrEqual(0)
  })
}

test('settings in Odia pass the accessibility check', async ({ page }) => {
  await start(page, { meanings: 'or', menus: 'on' })
  await page.goto('./#/settings')
  await expect(page.getByRole('heading', { level: 1, name: 'ସେଟିଂ' })).toBeVisible()
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([])
})

test('the words are fetched only when they are chosen, and then work offline', async ({ page, context }) => {
  const site = await serveCopy()
  try {
    const fetched = () => site.requests.filter((path) => /^assets\/labels-.*\.json$/.test(path))
    await page.goto(site.url)
    await expect(page.locator('[data-offline=ready]')).toBeVisible({ timeout: 20_000 })
    expect(fetched()).toEqual([])
    await page.goto(`${site.url}#/settings`)
    await page.getByRole('main').getByLabel('Language', { exact: true }).selectOption('or')
    await expect(page.getByRole('heading', { level: 1, name: 'ସେଟିଂ' })).toBeVisible()
    expect(site.requests.some((path) => path.startsWith('assets/labels-or-'))).toBe(true)
    await page.waitForTimeout(500)
    await context.setOffline(true)
    await page.reload()
    await expect(page.getByRole('heading', { level: 1, name: 'ସେଟିଂ' })).toBeVisible()
  } finally {
    site.close()
  }
})

test.describe('with a browser that asks for Hindi', () => {
  test.use({ locale: 'hi-IN' })

  test('every language is offered once by its own name, and the app stays in English until then', async ({ page }) => {
    await page.goto('./')
    await expect(page.getByRole('heading', { level: 1, name: 'Home' })).toBeVisible()
    const choice = page.getByRole('group', { name: 'Choose your language' })
    await expect(choice.getByRole('button')).toHaveText(['English', 'हिन्दी', 'ଓଡ଼ିଆ', 'বাংলা', 'ગુજરાતી', 'ಕನ್ನಡ', 'മലയാളം', 'தமிழ்', 'తెలుగు'])
    await choice.getByRole('button', { name: 'हिन्दी' }).click()
    await expect(page.getByRole('heading', { level: 1, name: 'होम' })).toBeVisible()
    await expect(page.getByRole('main').getByRole('status').first()).toBeFocused()
    await page.reload()
    await expect(page.getByRole('heading', { level: 1, name: 'होम' })).toBeVisible()
    await expect(page.getByRole('button', { name: 'বাংলা' })).toHaveCount(0)
  })

  test('choosing English is remembered', async ({ page }) => {
    await page.goto('./')
    await page.getByRole('group', { name: 'Choose your language' }).getByRole('button', { name: 'English' }).click()
    await page.reload()
    await expect(page.getByRole('heading', { level: 1, name: 'Home' })).toBeVisible()
    await expect(page.getByRole('group', { name: 'Choose your language' })).toHaveCount(0)
  })
})

test('search finds a verse by a Hindi word, and says so in Hindi', async ({ page }) => {
  await start(page, { meanings: 'hi', menus: 'on' })
  await page.goto('./#/list/text/vsn')
  await page.getByLabel('ग्रंथ, श्लोक, कथा या पन्ना खोजें').fill('जगत')
  await expect(page.getByRole('status').filter({ hasText: /मिले|मिला/ })).toBeVisible()
})

for (const language of ['hi', 'or']) for (const signedIn of [false, true]) {
  test(`in ${language}, the top of the page stays on one row when signed ${signedIn ? 'in' : 'out'}`, async ({ page }) => {
    await page.route(/assets\/firebase/, (route) => route.abort())
    await start(page, { meanings: language, menus: 'on' })
    if (signedIn) await page.addInitScript(() => localStorage.setItem('shloka-path-sync', JSON.stringify({ uid: 'x', signedIn: true, joined: true })))
    await page.goto('./#/credits')
    await expect(page.locator('html')).toHaveAttribute('lang', language)
    const parts = [page.locator('header a.name'), page.locator('header .language'), page.locator('header .script'), page.locator('header .theme'), page.locator('header .account')]
    for (const width of [320, 360, 412, 700, 768, 800, 1000, 1100]) {
      await page.setViewportSize({ width, height: 800 })
      const middles = await Promise.all(parts.map(async (part) => { const box = (await part.boundingBox())!; return Math.round(box.y + box.height / 2) }))
      if (width >= 360) expect(Math.max(...middles) - Math.min(...middles), `${width}: ${middles}`).toBeLessThanOrEqual(2)
      expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), String(width)).toBeLessThanOrEqual(0)
      const menu = (await page.locator('header nav').boundingBox())!
      if (width >= 768 && !(await page.evaluate(() => matchMedia('(pointer: coarse)').matches))) expect(menu.y, String(width)).toBeLessThan(middles[0]!)
    }
  })
}

test.describe('on a tablet held sideways', () => {
  test.use({ viewport: { width: 1180, height: 820 }, hasTouch: true, isMobile: true })

  test('the page keeps clear of the menu at the left, whatever the language', async ({ page }) => {
    await start(page, { meanings: 'hi', menus: 'on' })
    await page.goto('./#/read')
    await expect(page.locator('html')).toHaveAttribute('lang', 'hi')
    const menu = (await page.locator('header nav').boundingBox())!
    const heading = (await page.getByRole('heading', { level: 1 }).boundingBox())!
    expect(heading.x).toBeGreaterThanOrEqual(menu.x + menu.width)
  })
})
