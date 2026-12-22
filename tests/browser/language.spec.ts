import AxeBuilder from '@axe-core/playwright'
import { expect, type Page } from '@playwright/test'
import { test } from './scroll'
import { serveCopy } from './site'

const SETTINGS = 'shloka-path-settings'
const start = (page: Page, settings: object) =>
  page.addInitScript(([key, value]) => { if (!localStorage.getItem(key!)) localStorage.setItem(key!, value!) }, [SETTINGS, JSON.stringify(settings)])

test('one choice puts meanings and menus in Hindi, and a tick puts the menus back', async ({ page }) => {
  await page.goto('./#/settings')
  await page.getByLabel('Language', { exact: true }).selectOption('hi')
  await expect(page.getByRole('heading', { level: 1, name: 'सेटिंग' })).toBeVisible()
  await expect(page.locator('html')).toHaveAttribute('lang', 'hi')
  await expect(page.getByText('Claude', { exact: false }).first()).toBeVisible()
  await page.getByRole('checkbox', { name: 'मेन्यू और बटन भी' }).uncheck()
  await expect(page.getByRole('heading', { level: 1, name: 'Settings' })).toBeVisible()
  await expect(page.locator('html')).toHaveAttribute('lang', 'en')
  await expect(page.getByLabel('Language', { exact: true })).toHaveValue('hi')
})

test('a language with no menus of its own does not offer them', async ({ page }) => {
  await page.goto('./#/settings')
  await page.getByLabel('Language', { exact: true }).selectOption('ta')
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
    const entries = page.locator('nav a[href]').filter({ has: page.locator('svg') })
    await expect(entries).toHaveCount(4)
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
    const fetched = () => site.requests.filter((path) => path.startsWith('assets/labels-'))
    await page.goto(site.url)
    await expect(page.locator('[data-offline=ready]')).toBeVisible()
    expect(fetched()).toEqual([])
    await page.goto(`${site.url}#/settings`)
    await page.getByLabel('Language', { exact: true }).selectOption('or')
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

  test('Hindi is offered once, in Hindi, and the app stays in English until then', async ({ page }) => {
    await page.goto('./')
    await expect(page.getByRole('heading', { level: 1, name: 'Today' })).toBeVisible()
    await page.getByRole('button', { name: 'हिन्दी में दिखाएँ' }).click()
    await expect(page.getByRole('heading', { level: 1, name: 'आज' })).toBeVisible()
  })

  test('an answer of no is remembered', async ({ page }) => {
    await page.goto('./')
    await page.getByRole('button', { name: 'Keep English' }).click()
    await page.reload()
    await expect(page.getByRole('heading', { level: 1, name: 'Today' })).toBeVisible()
    await expect(page.getByRole('button', { name: 'Keep English' })).toHaveCount(0)
  })
})

test('search finds a verse by a Hindi word, and says so in Hindi', async ({ page }) => {
  await start(page, { meanings: 'hi', menus: 'on' })
  await page.goto('./#/read/text/vsn')
  await page.getByLabel('ग्रंथ, श्लोक, कथा या पन्ना खोजें').fill('जगत')
  await expect(page.getByRole('status').filter({ hasText: /मिले|मिला/ })).toBeVisible()
})
