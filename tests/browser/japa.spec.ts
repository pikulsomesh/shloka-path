import { expect, test, type Page } from '@playwright/test'

const count = (page: Page) => page.getByTestId('count')
const tap = (page: Page) => page.getByRole('button', { name: 'Count one' })

/** Opens the app with some counts already made. */
const withCounts = (page: Page, open: Record<string, number>, item = 'vsn-names-7/58') =>
  page.addInitScript((saved) => {
    if (!sessionStorage.getItem('begun')) localStorage.setItem('shloka-path-japa', saved)
    sessionStorage.setItem('begun', 'yes')
  }, JSON.stringify({ item, open }))

test('each tap counts once, and the count is kept when the app closes', async ({ page, hasTouch }) => {
  await page.goto('./#/practise')
  await page.getByRole('link', { name: 'Japa' }).click()
  await expect(page.getByRole('region', { name: 'What you repeat' })).toContainText('bhagavate')
  await page.getByRole('link', { name: 'Start counting' }).click()
  await expect(page.getByRole('navigation', { name: 'Main' })).toHaveCount(0)
  await expect(count(page)).toHaveText('0')
  for (let i = 0; i < 3; i++) await (hasTouch ? tap(page).tap() : tap(page).click())
  await expect(count(page)).toHaveText('3')
  await tap(page).focus()
  await page.keyboard.press('Space')
  await page.keyboard.press('Enter')
  await expect(count(page)).toHaveText('5')
  await page.getByRole('button', { name: 'Take one back' }).click()
  await expect(count(page)).toHaveText('4')
  await page.reload()
  await expect(count(page)).toHaveText('4')
  await page.getByRole('link', { name: 'Close' }).click()
  await expect(page.getByRole('link', { name: 'Continue from 4' })).toBeVisible()
})

test('a held key counts once, and a click from a screen reader counts', async ({ page }) => {
  await page.goto('./#/japa/count')
  await tap(page).focus()
  for (const key of ['Space', 'Enter']) {
    for (let i = 0; i < 4; i++) await page.keyboard.down(key) // Repeats, as when it is held.
    await page.keyboard.up(key)
  }
  await expect(count(page)).toHaveText('2')
  await tap(page).evaluate((button: HTMLButtonElement) => button.click())
  await expect(count(page)).toHaveText('3')
})

test('a finished round is saved, shown, and counts as practice', async ({ page }) => {
  await withCounts(page, { 'vsn-names-7/58': 107 })
  await page.goto('./#/japa/count')
  await tap(page).click()
  await expect(page.getByText('Round finished.')).toBeVisible()
  await expect(page.getByText('Rounds today: 1')).toBeVisible()
  await expect(count(page)).toHaveText('0')
  await expect(page.getByRole('button', { name: 'Take one back' })).toBeDisabled()
  await page.reload()
  await expect(page.getByText('Rounds today: 1')).toBeVisible()
  await page.goto('./#/japa')
  await expect(page.getByTestId('rounds')).toHaveText('1 round today, 1 in all.')
  await page.goto('./#/today')
  await expect(page.getByTestId('streak')).toContainText('1 day of practice')
})

test('another name can be found and chosen, and each keeps its own count', async ({ page }) => {
  await withCounts(page, { 'vsn-names-7/58': 40 })
  await page.goto('./#/japa')
  const chosen = page.getByRole('region', { name: 'What you repeat' })
  await expect(chosen).toContainText('kṛṣṇaḥ')
  await page.getByLabel('Find a name or a line').fill('govinda')
  await page.getByRole('link', { name: /govindaḥ/ }).first().click()
  await expect(chosen).toContainText('govindaḥ')
  await expect(chosen).toBeFocused()
  await expect(page.getByRole('link', { name: 'Start counting' })).toBeVisible()
  await page.getByRole('link', { name: /kṛṣṇaḥ.*40 of 108 counted/ }).click()
  await expect(page.getByRole('link', { name: 'Continue from 40' })).toBeVisible()
  await page.getByRole('button', { name: 'Start this round again' }).click()
  await expect(page.getByRole('link', { name: 'Start counting' })).toBeVisible()
  await page.getByRole('button', { name: 'Put them back' }).click()
  await expect(page.getByRole('link', { name: 'Continue from 40' })).toBeVisible()
})

test('Delete my data removes japa counts too', async ({ page }) => {
  await withCounts(page, { 'vsn-names-7/58': 40 })
  await page.goto('./#/settings/data')
  await page.getByRole('button', { name: 'Delete my data' }).click()
  await page.getByRole('button', { name: 'Delete it all' }).click()
  await expect(page.getByText('Your progress was deleted.')).toBeVisible()
  await page.goto('./#/japa')
  await expect(page.getByRole('link', { name: 'Start counting' })).toBeVisible()
  expect(await page.evaluate(() => localStorage.getItem('shloka-path-japa') ?? '')).not.toContain('58')
})

test('the counting screen fits a small phone, with nothing to scroll', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 640 })
  await page.goto('./#/japa/count')
  await expect(tap(page)).toBeVisible()
  expect(await page.evaluate(() => document.documentElement.scrollHeight - innerHeight)).toBeLessThanOrEqual(0)
})

test('Today shows the name of the day, its meaning and its verse', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2027-02-13T12:00:00'))
  await page.goto('./')
  const card = page.getByRole('region', { name: 'Name of the day' })
  await expect(card).toContainText('khaṇḍaparaśuḥ')
  await expect(card).toContainText('With a punishing axe')
  await card.getByRole('link', { name: 'Repeat it 108 times' }).click()
  await expect(page.getByRole('region', { name: 'What you repeat' })).toContainText('khaṇḍaparaśuḥ')
  await page.goBack()
  await card.getByRole('link', { name: 'Name 568 of the Viṣṇu Sahasranāma, verse 61' }).click()
  await expect(page.getByRole('dialog')).toContainText('Name 568')
  await page.getByRole('dialog').getByRole('link', { name: 'Repeat it 108 times' }).click()
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await expect(page.getByRole('heading', { level: 1, name: 'Japa' })).toBeVisible()
})

test('the name of the day comes from other books too, and can be repeated from there', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-12-31T12:00:00'))
  await page.goto('./')
  const card = page.getByRole('region', { name: 'Name of the day' })
  await expect(card).toContainText('nīlalohitaḥ')
  await expect(card).toContainText('he who is blue and red')
  await card.getByRole('link', { name: '108 names of Śiva, verse 1' }).click()
  await expect(page).toHaveURL(/#\/read\/shiva-108-names-1$/)
  await expect(page.getByRole('main')).toContainText('nīla-lohitaḥ')
  await page.goBack()
  await card.getByRole('link', { name: 'Repeat it 108 times' }).click()
  const repeated = page.getByRole('region', { name: 'What you repeat' })
  await expect(repeated).toContainText('nīlalohitaḥ')
  // It is still the one after the app was closed, although its book is fetched only when needed.
  await page.goto('./#/japa')
  await page.reload()
  await expect(repeated).toContainText('nīlalohitaḥ')
})
