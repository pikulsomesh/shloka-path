import { expect } from '@playwright/test'
import { test } from './scroll'

const noSideways = async (page: import('@playwright/test').Page) =>
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0)

test('a vow of daily parts survives a missed day and ends on the last verse', async ({ page }) => {
  await page.clock.install({ time: new Date('2026-12-28T09:00:00') })
  await page.goto('./#/read')
  await page.getByRole('link', { name: 'A reading vow' }).click()
  await page.getByRole('combobox', { name: 'Text' }).selectOption({ label: 'Śrī Pañcāyudha Stotram' })
  await page.getByLabel('Number of days').fill('99')
  await expect(page.getByText('Choose a whole number from 1 to 8.')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Begin' })).toBeDisabled()
  await page.getByLabel('Number of days').fill('2')
  await expect(page.getByText('the last day is Tue, Dec 29, 2026')).toBeVisible()
  await page.getByLabel('Your intention, if you like').fill('For my mother')
  await noSideways(page)
  await page.getByRole('button', { name: 'Begin' }).click()
  await expect(page.getByText('For my mother')).toBeVisible()
  await expect(page.getByText('0 of 2 parts done.')).toBeVisible()

  await page.goto('./#/today')
  const card = page.getByRole('region', { name: 'Your reading vow' })
  await expect(card).toContainText('Part 1 of 2')
  await expect(card).not.toContainText('For my mother')
  await card.getByRole('link', { name: 'Continue your vow' }).click()
  await expect(page.getByRole('article').first()).toBeVisible()
  const first = await page.getByRole('article').count()
  await noSideways(page)
  await page.getByRole('button', { name: 'I have read this' }).click()
  await expect(page.getByText('Today’s reading is done.')).toBeVisible()
  await page.goto('./#/today')
  await expect(card).toContainText('Done for today: 1 of 2.')

  // Four days later than planned.
  await page.clock.setFixedTime(new Date('2027-01-02T09:00:00'))
  await page.goto('./#/vow')
  await page.reload()
  await expect(page.getByText('the last day is Sat, Jan 2, 2027')).toBeVisible()
  await page.getByRole('link', { name: 'Read it now' }).click()
  await expect(page.getByRole('article')).toHaveCount(8 - first)
  await page.getByRole('button', { name: 'I have read this' }).click()
  await expect(page.getByText('Your vow is complete.')).toBeVisible()
  await page.goto('./#/today')
  await expect(page.getByRole('heading', { name: 'Home', exact: true })).toBeVisible()
  await expect(card).toHaveCount(0)
  await page.goto('./#/vow')
  await page.getByRole('button', { name: 'Make another vow' }).click()
  await expect(page.getByRole('button', { name: 'Begin' })).toBeVisible()
})

test('a vow of full readings opens the full reading and counts it', async ({ page }) => {
  await page.goto('./#/vow')
  await page.getByLabel('All of it, many times').check()
  await page.getByRole('button', { name: '41 times' }).click()
  await page.getByRole('button', { name: 'Begin' }).click()
  await page.getByRole('link', { name: 'Read it now' }).click()
  await page.getByRole('button', { name: 'Finish the reading' }).click()
  await expect(page.getByText('Reading finished.')).toBeVisible()
  await page.goto('./#/vow')
  await expect(page.getByText('1 of 41 readings done.')).toBeVisible()
})

test('a vow can be stopped, and a second tab hears of it', async ({ page, context }) => {
  await page.goto('./#/vow')
  await page.getByRole('button', { name: 'Begin' }).click()
  const other = await context.newPage()
  await other.goto('./#/vow')
  await expect(other.getByText('0 of 14 parts done.')).toBeVisible()
  await page.getByRole('button', { name: 'Stop this vow' }).click()
  await page.getByRole('button', { name: 'Keep going' }).click()
  await page.getByRole('button', { name: 'Stop this vow' }).click()
  await page.getByRole('button', { name: 'Stop the vow' }).click()
  await expect(page.getByRole('button', { name: 'Begin' })).toBeVisible()
  await expect(other.getByRole('button', { name: 'Begin' })).toBeVisible()
})

test('a reading is shared out, and each link opens its own verses', async ({ page, browser }) => {
  // The phone's own share sheet and the clipboard are replaced, so that the test sees what is handed over.
  await page.addInitScript(() => {
    const handed: string[] = []
    Object.assign(window, { handed })
    navigator.share = async (data) => { handed.push(`${data!.text}\n${data!.url}`) }
    Object.defineProperty(navigator, 'clipboard', { value: { writeText: async (text: string) => { handed.push(text) } } })
  })
  await page.goto('./#/vow')
  await page.getByRole('link', { name: 'Share out a reading in your family' }).click()
  await expect(page.getByRole('heading', { name: 'Share out a reading' })).toBeVisible() // The page before has a list of texts too.
  await page.getByRole('combobox', { name: 'Text' }).selectOption({ label: 'Śrī Pañcāyudha Stotram' })
  await page.getByLabel('Number of people').fill('9')
  await expect(page.getByText('Choose a whole number from 2 to 8.')).toBeVisible()
  await page.getByLabel('Number of people').fill('3')
  await expect(page.getByRole('listitem')).toHaveCount(3)
  await noSideways(page)
  await page.reload()
  await expect(page.getByLabel('Number of people')).toHaveValue('3')

  let verses = 0
  for (const part of [1, 2, 3]) {
    await page.getByRole('button', { name: `Share part ${part}`, exact: true }).click()
    await expect.poll(() => page.evaluate(() => (window as unknown as { handed: string[] }).handed.length)).toBe(part)
    const message = await page.evaluate(() => (window as unknown as { handed: string[] }).handed.at(-1)!)
    expect(message).toMatch(/^Your part of our reading of Śrī Pañcāyudha Stotram: /)
    const link = message.split('\n')[1]!
    expect(link).toMatch(/#\/vow\/part\/[a-z0-9-]+\/[a-z0-9-]+$/)

    // Somebody else, who has never opened the app.
    const other = await browser.newContext()
    const theirs = await other.newPage()
    await theirs.goto(link)
    await expect(theirs.getByRole('heading', { level: 1, name: 'Śrī Pañcāyudha Stotram' })).toBeVisible()
    verses += await theirs.getByRole('article').count()
    if (part === 1) {
      await theirs.getByRole('button', { name: 'I have read this' }).click()
      await expect(theirs.getByText('Your part is read.')).toBeVisible()
      await theirs.getByRole('link', { name: 'Close' }).click()
      await expect(theirs.getByTestId('streak')).toContainText('1 day of practice')
    }
    await other.close()
  }
  expect(verses).toBe(8)
})

test('a damaged link to a part says so', async ({ page }) => {
  await page.goto('./#/vow/part/vsn-names-1')
  await expect(page.getByText('This link does not lead to any verses.')).toBeVisible()
  await page.getByRole('main').getByRole('link', { name: 'Read' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Read' })).toBeVisible()
})
