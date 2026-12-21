import { expect, test } from '@playwright/test'

test('shows a verse in three views, with its label', async ({ page }) => {
  await page.goto('./#/read')
  const verse = page.locator('#vsn-names-1')
  await expect(verse.getByText('Unreviewed')).toBeVisible()
  await expect(verse).toContainText('viṣṇur-vaṣaṭ-kāro')
  await page.getByRole('radio', { name: 'As printed' }).check()
  await expect(verse).toContainText('viṣṇurvaṣaṭkāro')
  await page.getByRole('radio', { name: 'By meaning' }).check()
  await expect(verse).toContainText('bhūta + bhavya + bhavat + prabhuḥ')
  await expect(verse).toContainText('The Lord of the past, present and future')
})

test('a tapped word explains its names and can be reported', async ({ page }) => {
  await page.goto('./#/read')
  await page.locator('#vsn-names-2').getByRole('button', { name: /jño/ }).click()
  const details = page.getByRole('dialog')
  await expect(details.getByRole('heading', { name: 'kṣetrajñaḥ' })).toBeVisible()
  await expect(details.getByRole('heading', { name: 'akṣaraḥ' })).toBeVisible()
  await expect(details).toContainText('aḥ + a becomes o, and the a falls silent')
  const report = new URL((await details.getByRole('link', { name: 'Report a mistake' }).getAttribute('href'))!)
  expect(report.pathname).toBe('/pikulsomesh/shloka-path/issues/new')
  expect(report.searchParams.get('body')).toContain('vsn-names-2, line 2')
  await page.keyboard.press('Escape')
  await expect(details).toBeHidden()
  await page.locator('#vsn-names-2').getByRole('button', { name: /jño/ }).click()
  await expect(details).toBeVisible()
})

test('a word opens from the keyboard and gets the focus back', async ({ page }) => {
  await page.goto('./#/read')
  const word = page.locator('#vsn-names-2').getByRole('button', { name: /jño/ })
  await word.focus()
  await page.keyboard.press('Enter')
  await expect(page.getByRole('dialog')).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(word).toBeFocused()
})

test('an address opens a verse and a name', async ({ page }) => {
  await page.goto('./#/read/vsn-names-7/62')
  await expect(page.getByRole('dialog').getByRole('heading', { name: 'trikakubdhāma' })).toBeVisible()
  await expect(page.locator('#vsn-names-7')).toBeInViewport()
})

test('settings change the text and are remembered', async ({ page }) => {
  await page.goto('./#/settings')
  await page.getByRole('radio', { name: 'Devanagari' }).check()
  await page.getByRole('radio', { name: 'Night' }).check()
  await page.reload()
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')
  await page.getByRole('link', { name: 'Read', exact: true }).click()
  await expect(page.locator('#vsn-names-1')).toContainText('विष्णुर्-वषट्-कारो')
})
