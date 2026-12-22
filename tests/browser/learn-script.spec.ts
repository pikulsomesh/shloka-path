import { expect, test, type Page } from '@playwright/test'

/** Answers every question of a round with its first option, right or wrong. */
async function finishRound(page: Page) {
  const round = page.getByRole('group', { name: /How is this read|Which one is this|Which name is this/ })
  const onward = page.getByRole('button', { name: /^(Next|Finish)$/ })
  for (let more = true; more; ) {
    await round.getByRole('button').first().click()
    more = (await onward.textContent()) === 'Next'
    await onward.click()
  }
}

test('a learner finds the lessons, finishes one in Odia and continues later', async ({ page }) => {
  await page.goto('./#/practise')
  await page.getByRole('link', { name: 'Learn a script' }).click()
  await page.getByRole('link', { name: 'Odia', exact: true }).click()
  await page.getByRole('link', { name: 'Start: Lesson 1' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Lesson 1' })).toBeVisible()
  await page.getByText('ରାମଃ', { exact: true }).click()
  await expect(page.getByText('rāmaḥ', { exact: true })).toBeVisible()
  await finishRound(page)
  await expect(page.getByRole('status').filter({ hasText: /right\./ })).toBeFocused()
  await page.getByRole('link', { name: 'Next: Lesson 2' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Lesson 2' })).toBeInViewport()
  await page.goto('./#/learn-script')
  await page.reload()
  await expect(page.getByRole('link', { name: 'Continue: Lesson 2' })).toBeVisible()
  await expect(page.getByRole('link', { name: 'Odia', exact: true })).toHaveAttribute('aria-current', 'true')
  await expect(page.getByRole('link', { name: /^Lesson 1 · Done/ })).toBeVisible()
  // The other script has its own progress.
  await page.getByRole('link', { name: 'Devanagari', exact: true }).click()
  await expect(page.getByRole('link', { name: 'Start: Lesson 1' })).toBeVisible()
})

test('letters come back the next day, and Delete my data forgets them', async ({ page }) => {
  await page.clock.install({ time: new Date('2026-12-22T10:00:00') })
  await page.goto('./#/learn-script/devanagari/rama')
  await finishRound(page)
  await expect(page.getByRole('link', { name: 'Next: Lesson 2' })).toBeVisible()
  await page.clock.setFixedTime(new Date('2026-12-23T10:00:00'))
  await page.reload()
  await page.goto('./#/learn-script')
  await page.getByRole('link', { name: '6 letters to look at again' }).click()
  await finishRound(page)
  await page.getByRole('link', { name: 'Done' }).click()
  await expect(page.getByRole('link', { name: 'Continue: Lesson 2' })).toBeVisible()
  await expect(page.getByRole('link', { name: /look at again/ })).toHaveCount(0)
  await page.goto('./#/settings/data')
  await page.getByRole('button', { name: 'Delete my data' }).click()
  await page.getByRole('button', { name: 'Delete it all' }).click()
  await expect(page.getByText('Your progress was deleted.')).toBeVisible()
  await page.goto('./#/learn-script/devanagari')
  await expect(page.getByRole('link', { name: 'Start: Lesson 1' })).toBeVisible()
})

test('the script choice leads to its lessons', async ({ page }) => {
  await page.goto('./#/settings')
  await page.getByLabel('Script', { exact: true }).selectOption('odia')
  await page.getByRole('link', { name: 'Learn to read Odia' }).click()
  await expect(page.getByRole('link', { name: 'Odia', exact: true })).toHaveAttribute('aria-current', 'true')
})
