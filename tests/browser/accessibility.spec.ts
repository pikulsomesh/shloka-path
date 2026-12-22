import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'
import { test as longPage } from './scroll'

// One on each line, so that features built side by side can each add theirs.
const pages = [
  'today',
  'read',
  'read/text/vsn',
  'read/vsn-names-43',
  'list/text/vsn',
  'listen',
  'practise',
  'practise/text/vsn',
  'by-heart/text/vsn',
  'help',
  'ekadashi',
  'ekadashi/read',
  'ekadashi/city',
  'ekadashi/calendar',
  'verse/vsn-names-43',
  'festivals',
  'by-heart',
  'by-heart/vsn-names-43',
  'what-next',
  'what-next/vsn-names-43',
  'my-verses',
  'japa',
  'japa/count',
  'japa/sit',
  'saved',
  'settings',
  'settings/marks',
  'settings/sound',
  'settings/device',
  'settings/data',
  'about-app',
  'status',
  'credits',
  'ekadashi-day',
  'about/vsn',
  'names',
  'birth-star',
  'names/avatars',
  'names/repeats',
  'names/others',
  'sounds',
  'sounds/long-and-short',
  'sounds/verse-beat',
  'sounds/why-h-changes',
  'learn-script',
  'learn-script/devanagari/rama',
  'learn-script/odia/vishnu',
  'prayers',
  'names/commentaries',
  'names/lsn',
  'names/lsn/form',
  'name/lsn/109',
  'names/questions',
  'offering',
  'offering/say',
  'stories',
  'stories/fish',
  'vow',
  'vow/family',
  'vow/part/vsn-names-1/vsn-names-3',
  'progress',
  'voice',
  'voice/vsn-names-43',
  'voice/vsn-names-43/file',
  'download/gita',
  'download/padma-purana',
]

const scripts = ['bengali', 'gujarati', 'kannada', 'malayalam', 'odia', 'tamil', 'telugu']
const cases = [
  ...['light', 'dark'].flatMap((theme) => ['roman', 'devanagari'].map((script) => ({ theme, script, pages }))),
  // Colours do not depend on the script, so the others are checked once, on the pages that differ.
  ...scripts.map((script) => ({ theme: 'light', script, pages: ['read/text/vsn', 'name/1', 'help', 'settings'] })),
]

// One test for each page, because checking the whole text takes a few seconds by itself.
for (const { theme, script, pages } of cases) {
  for (const name of pages) {
    test(`${name} can be read and used, in ${theme} colours and ${script}`, async ({ page }) => {
      await page.addInitScript((saved) => localStorage.setItem('shloka-path-settings', saved), JSON.stringify({ theme, script, size: 'small' })) // Small text has the smallest tap areas.
      await page.goto(`./#/${name}`)
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
      const keys = page.locator('summary').filter({ visible: true })
      if ((await keys.count()) > 0) await keys.first().click()
      // Verses far from the screen only have a guessed height, so their words can seem to overlap the next verse. Lay out
      // all of them, as each one is by the time it can be seen.
      await page.addStyleTag({ content: 'article { content-visibility: visible !important } .book .foot { position: static !important }' }) // The row with Next lies over part of a word until the reader scrolls.
      const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).analyze()
      expect(violations.map(({ id, nodes }) => `${name}: ${id} at ${nodes[0]?.target}`)).toEqual([])
    })
  }
}

for (const script of ['roman', 'devanagari', ...scripts]) test(`the largest text still fits a narrow phone in ${script}`, async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 })
  await page.addInitScript((script) => localStorage.setItem('shloka-path-settings', JSON.stringify({ size: 'huge', script })), script)
  for (const name of pages) {
    await page.goto(`./#/${name}`)
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), name).toBeLessThanOrEqual(0)
  }
})

test('only a link inside a sentence is underlined', async ({ page }) => {
  for (const name of pages) {
    await page.goto(`./#/${name}`)
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
    const underlined = await page.locator('a, button, summary').evaluateAll((all) => all.filter((one) => {
      const styles = [one, ...one.querySelectorAll(':not(.long)')].map((part) => getComputedStyle(part).textDecorationLine)
      if (!styles.includes('underline')) return false
      const around = one.parentElement!.cloneNode(true) as HTMLElement
      around.querySelectorAll('a, button').forEach((link) => link.remove())
      return !/\p{L}/u.test(around.textContent ?? '')
    }).map((one) => one.textContent?.trim()))
    expect(underlined, name).toEqual([])
  }
})

test('all of a card or row opens its page', async ({ page }) => {
  await page.goto('./#/status')
  const row = page.locator('li.opens').first()
  const address = await row.getByRole('link').getAttribute('href')
  const box = (await row.boundingBox())!
  await row.click({ position: { x: box.width - 4, y: box.height - 4 } })
  await expect.poll(() => page.evaluate(() => location.hash)).toBe(address)
})

longPage('the reading marks can be turned off', async ({ page }) => {
  await page.goto('./#/read/text/vsn')
  const changed = page.locator('#vsn-names-1 .changed').first()
  const plain = 'rgba(0, 0, 0, 0)'
  await expect(changed).not.toHaveCSS('background-color', plain)
  await page.goto('./#/settings/marks')
  await page.getByRole('group', { name: /Reading marks/ }).getByRole('radio', { name: 'Off' }).check()
  await page.goto('./#/read/text/vsn')
  await expect(changed).toHaveCSS('background-color', plain)
  await expect(page.locator('#vsn-names-1')).toContainText('viṣṇur-vaṣaṭ-kāro')
})
