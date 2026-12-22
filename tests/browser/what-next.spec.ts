import { expect, test, type Page } from '@playwright/test'

const press = (page: Page, name: string) => page.getByRole('button', { name, exact: true }).click()
const lines = (page: Page) => page.getByTestId('what-next')
const blanks = (page: Page) => lines(page).getByRole('button', { name: /^Hidden word/ })
const heading = (page: Page, name: string) => page.getByRole('heading', { level: 1, name, exact: true })

test('one verse leads into the next, and a try goes straight on to the next pair', async ({ page }) => {
  await page.goto('./#/what-next')
  await page.getByRole('link', { name: 'Start: after Verse 1' }).click()
  await expect(heading(page, 'After Verse 1')).toBeVisible()
  await expect(lines(page)).toContainText('bhūta-bhāvanaḥ')
  await expect(lines(page)).not.toContainText('pūt')
  await expect(blanks(page).first()).toBeVisible()

  await press(page, 'I have said it')
  await expect(blanks(page)).toHaveCount(0)
  await expect(lines(page)).toContainText('pūt')
  await press(page, 'Easy')
  await expect(heading(page, 'After Verse 2')).toBeVisible()
  await expect(page.getByText('Saved. Now this one')).toBeVisible()
  await expect(blanks(page).first()).toBeVisible()

  await page.getByRole('link', { name: 'What comes next?' }).click()
  await expect(page.getByRole('link', { name: 'Continue: after Verse 2' })).toBeVisible()
  await expect(page.getByText('1 of 10 tried')).toBeVisible()
})

test('a blank gives its first syllable, then the word', async ({ page }) => {
  await page.goto('./#/what-next/vsn-names-1')
  await expect(blanks(page).first()).toBeVisible()
  const all = await blanks(page).count()
  await blanks(page).first().click()
  await expect(blanks(page).first()).toHaveText('pū')
  await blanks(page).first().click()
  await expect(blanks(page)).toHaveCount(all - 1)
})

test('a missed one can be tried again, and comes back the next day', async ({ page }) => {
  await page.clock.install({ time: new Date('2026-12-21T09:00:00') })
  await page.goto('./#/what-next/vsn-names-7')
  await press(page, 'I have said it')
  await press(page, 'Missed')
  await expect(page.getByText('Say the two lines together a few times')).toBeVisible()
  await expect(blanks(page)).toHaveCount(0)
  await press(page, 'Try again')
  await expect(blanks(page).first()).toBeVisible()
  await press(page, 'I have said it')
  await press(page, 'Easy')
  await expect(heading(page, 'After Verse 8')).toBeVisible()

  await page.clock.setFixedTime(new Date('2026-12-22T09:00:00'))
  await page.goto('./#/what-next')
  await page.reload()
  await page.getByRole('link', { name: 'Say again: after Verse 7' }).click()
  await expect(heading(page, 'After Verse 7')).toBeVisible()
})

test('another text can be chosen, and Back returns to the one before', async ({ page }) => {
  await page.goto('./#/what-next')
  await page.getByLabel('Text', { exact: true }).selectOption('gita')
  await expect(page).toHaveURL(/#\/what-next\/text\/gita$/)
  await expect(page.getByRole('link', { name: /^Start: after/ })).toHaveAttribute('href', '#/what-next/gita-1-1')
  await page.goBack()
  await expect(page.getByLabel('Text', { exact: true })).toHaveValue('vsn')
})

test('a verse whose number says little names the chapter', async ({ page }) => {
  await page.goto('./#/what-next/gita-15-1')
  await expect(heading(page, 'After Verse 15.1')).toBeVisible()
  await expect(page.getByText('Chapter 15: Puruṣottama Yoga')).toBeVisible()
})

test('a verse said by heart leads here', async ({ page }) => {
  await page.goto('./#/by-heart/vsn-names-1')
  await press(page, 'Hide some words')
  while (await page.getByRole('button', { name: 'Hide more words' }).isVisible()) await press(page, 'Hide more words')
  await press(page, 'I have said it')
  await press(page, 'Easy')
  await page.getByRole('link', { name: 'What comes next after this verse?' }).click()
  await expect(heading(page, 'After Verse 1')).toBeVisible()
})

for (const script of ['roman', 'devanagari', 'tamil']) {
  test(`the longest lines fit a narrow phone with large text in ${script}`, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 })
    await page.addInitScript((script) => localStorage.setItem('shloka-path-settings', JSON.stringify({ size: 'huge', script })), script)
    for (const path of ['', '/text/lsn', '/vsn-names-42', '/lsn-dhyana-1', '/jagannathashtakam-6']) {
      await page.goto(`./#/what-next${path}`)
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
      expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), path).toBeLessThanOrEqual(0)
    }
  })
}
