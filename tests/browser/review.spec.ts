import { expect, test, type Page } from '@playwright/test'
import { readFileSync } from 'node:fs'
import { listItems, readReviewFile, reviewFile } from '../../app/review/model'
import { loadContent } from '../../tools/review/content'

const card = (page: Page) => page.locator('[data-item]')
const idOf = async (page: Page) => (await card(page).getAttribute('data-item'))!
const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true })

test.beforeEach(async ({ page }) => {
  await page.goto('./#/settings')
  // With the keyboard, because Settings can still be growing, and a tap could then land beside the link.
  await page.getByRole('link', { name: 'Check breaks and audio' }).press('Enter')
  await expect(page.getByRole('heading', { name: 'Check breaks and audio' })).toBeVisible({ timeout: 15_000 })
  test.skip((await card(page).count()) === 0, 'Every word break has been reviewed.')
})

/** Answers every single word, because hundreds of them come before the first whole line. */
async function openFirstLine(page: Page) {
  const { content } = loadContent('.')
  const words = listItems(content).filter(({ kind }) => kind === 'meaning' || kind === 'pieces')
  const answers = words.map(({ id, seen }) => ({ id, seen, verdict: 'approve' as const, at: new Date().toISOString() }))
  await page.evaluate((saved) => localStorage.setItem('shloka-path-review', saved), JSON.stringify(reviewFile(answers)))
  await page.reload()
  await expect(card(page)).toHaveAttribute('data-item', /\/line$/)
}

async function exported(page: Page) {
  const download = page.waitForEvent('download')
  await button(page, 'Save review file').click()
  return readReviewFile(readFileSync(await (await download).path(), 'utf8'))
}

test('answers are kept, can be undone and come out in the file', async ({ page }) => {
  // Phones offer to share the file instead of downloading it, and a test cannot see that.
  await page.evaluate(() => Object.defineProperty(navigator, 'canShare', { value: undefined }))
  const first = await idOf(page)
  await button(page, 'Approve').click()
  await expect(card(page)).not.toHaveAttribute('data-item', first)

  const second = await idOf(page)
  await button(page, 'Leave a note').click()
  await button(page, 'Save note').click()
  await expect(page.getByRole('alert')).toContainText('Say what is wrong')
  await page.getByLabel('What is wrong?').fill('Ask a teacher')
  await button(page, 'Save note').click()
  await expect(card(page)).not.toHaveAttribute('data-item', second)

  const third = await idOf(page)
  await button(page, 'Approve').click()
  await button(page, 'Undo last answer').click()
  await expect(card(page)).toHaveAttribute('data-item', third)

  expect((await exported(page)).map(({ id, verdict, note }) => ({ id, verdict, note }))).toEqual([
    { id: first, verdict: 'approve', note: undefined },
    { id: second, verdict: 'redo', note: 'Ask a teacher' },
  ])
  await page.reload()
  await expect(page.getByText('2 answers are saved on this device only')).toBeVisible()
  await expect(card(page)).toHaveAttribute('data-item', third)
})

test('breaks are corrected by tapping, and wrong ones are refused', async ({ page }) => {
  await openFirstLine(page)
  const id = await idOf(page)
  await button(page, 'Correct').click()
  await page.getByRole('group', { name: 'Breaks' }).getByRole('button', { pressed: false }).first().click()
  const parts = page.getByRole('textbox').first()
  const before = await parts.inputValue()
  await parts.fill('xyz')
  await button(page, 'Save correction').click()
  await expect(page.getByRole('alert')).toBeVisible()
  await expect(card(page)).toHaveAttribute('data-item', id)
  await parts.fill(before)
  await button(page, 'Cancel').click()
  await expect(button(page, 'Approve')).toBeVisible()
})

test('answers from another device can be added', async ({ page }) => {
  await button(page, 'Approve').click()
  const saved = await page.evaluate(() => localStorage.getItem('shloka-path-review')!)
  await button(page, 'Undo last answer').click()
  await page.getByLabel('Add answers from a file').setInputFiles({ name: 'a.json', mimeType: 'application/json', buffer: Buffer.from(saved) })
  await expect(page.getByText('1 answer was added.')).toBeVisible()
  await page.getByLabel('Add answers from a file').setInputFiles({ name: 'b.json', mimeType: 'application/json', buffer: Buffer.from('{}') })
  await expect(page.getByText('This is not a review file.')).toBeVisible()
  await expect(page.getByText('1 answer is saved on this device only')).toBeVisible()
})

test('fits the screen while correcting a line', async ({ page }) => {
  await openFirstLine(page)
  await button(page, 'Correct').click()
  await page.getByRole('textbox').first().focus()
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0)
})
