import { expect, test, type Page } from '@playwright/test'

/** The recorded chanting of a long book. tools/audio/fetch.mjs must have put the clips into dist/audio. */
const CHAPTER = './#/book/devi-mahatmyam/1/11'

const verse = (page: Page, number: string) => page.locator('.block', { has: page.locator('.number', { hasText: new RegExp(`^(Verse )?${number}$`) }) })

test('a recorded chapter plays from any verse without the computer voice, and says that nobody has checked it', async ({ page }) => {
  await page.goto(`${CHAPTER}/9`)
  await verse(page, '9').getByRole('button', { name: 'Play Verse 9' }).click()
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await expect(verse(page, '9').locator('.heard').first()).toBeVisible()
  await expect(verse(page, '9')).toContainText('Unreviewed A computer voice made this chanting, and no person has checked it yet.')
  await verse(page, '9').getByRole('button', { name: 'Pause Verse 9' }).click()
  await expect(verse(page, '9').getByRole('button', { name: 'Play Verse 9' })).toBeVisible()
})

test('the chanting goes on when the reader leaves, and the bar leads back to the verse', async ({ page }) => {
  await page.goto(`${CHAPTER}/9`)
  await verse(page, '9').getByRole('button', { name: 'Play Verse 9' }).click()
  await expect(verse(page, '9').locator('.heard').first()).toBeVisible()
  await page.goto('./#/settings')
  await page.getByRole('region', { name: 'Playing' }).getByRole('link', { name: 'Verse 9' }).click()
  await expect(page).toHaveURL(/devi-mahatmyam\/1\/11\/9$/)
  await expect(verse(page, '9').locator('.heard').first()).toBeVisible()
})

test('the Library says how much of a long book has chanting, and Listen leads to it', async ({ page }) => {
  await page.goto('./#/library')
  const row = page.getByRole('list', { name: 'Books', exact: true }).locator('li', { has: page.getByRole('heading', { name: 'Devī Māhātmya', exact: true }) })
  await expect(row).toContainText(/Chanting ready, \d+ lines missing/)
  await row.getByRole('link', { name: /^Listen/ }).click()
  await expect(page).toHaveURL(/#\/book\/devi-mahatmyam$/)
})
