import { expect, test, type Page } from '@playwright/test'
import { noteTaps, printTaps } from './taps'

test.beforeEach(({ page }) => noteTaps(page))
test.afterEach(({ page }, info) => printTaps(page, info))

const press = (page: Page, name: string) => page.getByRole('button', { name, exact: true }).click()
const verse = (page: Page) => page.getByTestId('by-heart')
const blanks = (page: Page) => verse(page).getByRole('button', { name: /^Hidden word/ })

/** Presses on until every word is hidden. */
async function hideAll(page: Page) {
  await press(page, 'Hide some words')
  while (await page.getByRole('button', { name: 'Hide more words' }).isVisible()) await press(page, 'Hide more words')
  await expect(page.getByText('Every word is hidden.')).toBeVisible()
}

test('words disappear a few at a time, and the verse is then known', async ({ page }) => {
  await page.goto('./#/practise')
  await page.getByRole('link', { name: 'Learn by heart' }).click()
  await page.getByRole('link', { name: 'Start: Verse 1' }).click()
  await expect(verse(page)).toContainText('viṣṇur-vaṣaṭ-kāro')
  await expect(blanks(page)).toHaveCount(0)

  await press(page, 'Hide some words')
  const few = await blanks(page).count()
  expect(few).toBeGreaterThan(0)
  await press(page, 'Hide more words')
  expect(await blanks(page).count()).toBeGreaterThan(few)
  await press(page, 'Hide fewer')
  await expect(blanks(page)).toHaveCount(few)

  await press(page, 'Hide more words')
  await press(page, 'Hide more words')
  await expect(page.getByText('Every word is hidden.')).toBeVisible()
  await expect(verse(page)).not.toContainText('viṣ')
  await press(page, 'I have said it')
  await expect(verse(page)).toContainText('viṣṇur-vaṣaṭ-kāro')
  await press(page, 'Easy')
  await expect(page.getByRole('link', { name: 'Next: Verse 2' })).toBeVisible()

  await page.goto('./#/by-heart')
  await expect(page.getByRole('link', { name: 'Continue: Verse 2' })).toBeVisible()
  await expect(page.getByRole('listitem').filter({ hasText: '1 by heart' }).last()).toContainText('Viṣṇu Sahasranāma')
  await page.getByRole('link', { name: 'Viṣṇu Sahasranāma' }).last().click()
  await expect(page.getByText('1 of 10 by heart')).toBeVisible()
})

test('a blank gives its first syllable, then the word, and a line can be shown again', async ({ page }) => {
  await page.goto('./#/by-heart/vsn-names-1')
  await hideAll(page)
  const all = await blanks(page).count()
  await blanks(page).nth(1).click()
  await expect(blanks(page).nth(1)).toHaveText('vi')
  await blanks(page).nth(1).click()
  await expect(verse(page)).toContainText('viṣṇur-vaṣaṭ-kāro')
  await expect(blanks(page)).toHaveCount(all - 1)

  await press(page, 'Show line 2')
  await expect(page.getByRole('button', { name: 'Show line 2' })).toHaveCount(0)
  await expect(page.getByRole('button', { name: 'Show line 1' })).toBeVisible()

  await press(page, 'Hide fewer')
  await press(page, 'Hide more words')
  await expect(blanks(page)).toHaveCount(all)
  await press(page, 'First syllables')
  await expect(blanks(page).nth(1)).toHaveText('vi')
})

test('one tap gives only the first syllable, also after the line was shown whole', async ({ page }) => {
  await page.goto('./#/by-heart/vsn-names-1')
  await press(page, 'Hide some words')
  await press(page, 'Hide fewer')
  await press(page, 'Hide some words')
  const all = await blanks(page).count()
  await blanks(page).first().click()
  await expect(verse(page).getByRole('button', { name: /starts with/ })).toHaveCount(1)
  await expect(blanks(page)).toHaveCount(all)
})

test('a missed verse shows a few words again', async ({ page }) => {
  await page.goto('./#/by-heart/vsn-names-1')
  await hideAll(page)
  await press(page, 'I have said it')
  await press(page, 'Missed')
  await press(page, 'Go on without choosing')
  await expect(page.getByText('Here are a few of the words again.')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Hide more words' })).toBeVisible()
})

test('a verse comes back the next day, with every word hidden', async ({ page }) => {
  await page.clock.install({ time: new Date('2026-12-21T09:00:00') })
  await page.goto('./#/by-heart/vsn-names-1')
  await hideAll(page)
  await press(page, 'I have said it')
  await press(page, 'Easy')
  await expect(page.getByRole('link', { name: 'Next: Verse 2' })).toBeVisible()

  await page.clock.setFixedTime(new Date('2026-12-22T09:00:00'))
  await page.goto('./#/by-heart')
  await page.reload()
  await page.getByRole('link', { name: 'Say again: Verse 1' }).click()
  await expect(page.getByText('Every word is hidden.')).toBeVisible()
})

for (const script of ['roman', 'devanagari', 'tamil']) {
  test(`the longest verses fit a narrow phone with large text in ${script}`, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 })
    await page.addInitScript((script) => localStorage.setItem('shloka-path-settings', JSON.stringify({ size: 'huge', script })), script)
    for (const id of ['vsn-names-1', 'vsn-names-43']) {
      await page.goto(`./#/by-heart/${id}`)
      await press(page, 'Hide some words')
      await press(page, 'First syllables')
      expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), id).toBeLessThanOrEqual(0)
    }
  })
}
