import { expect, test } from '@playwright/test'

test('finds a name from a loose spelling and opens it in its verse', async ({ page }) => {
  await page.goto('./#/read/text/vsn')
  const box = page.getByRole('searchbox', { name: 'Find a verse, name or meaning' })
  await box.fill('hrushikesh')
  const first = page.getByRole('search').getByRole('listitem').first()
  await expect(first).toContainText('hṛṣīkeśaḥ')
  const extra = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)
  expect(extra).toBeLessThanOrEqual(0)
  await first.getByRole('link').click()
  await expect(page).toHaveURL(/#\/read\/vsn-names-6\/47$|#\/read\/vsn-names-6\/48$/)
  await expect(box).toHaveValue('')
  await expect(page.locator('#vsn-names-6')).toBeInViewport()
})

test('a number and Enter jump to the verse, also a second time', async ({ page }) => {
  await page.goto('./#/read/text/vsn')
  const box = page.getByRole('searchbox')
  for (let turn = 0; turn < 2; turn++) {
    await box.fill('9')
    await box.press('Enter')
    await expect(page).toHaveURL(/#\/read\/vsn-names-9$/)
    await expect(page.locator('#vsn-names-9')).toBeInViewport()
    await page.evaluate(() => scrollTo(0, 0))
    await page.waitForTimeout(400) // long enough for the reader to save its place
  }
})

test('results follow the chosen script', async ({ page }) => {
  await page.goto('./#/settings')
  await page.getByLabel('Script', { exact: true }).selectOption('devanagari')
  await page.goto('./#/read/text/vsn')
  await page.getByRole('searchbox').fill('विष्णु')
  await expect(page.getByRole('search').getByRole('listitem').first()).toContainText('विष्णुः')
  await page.getByRole('searchbox').fill('zzzz')
  await expect(page.getByRole('search').getByRole('status')).toContainText('Nothing found')
})

test('a number opens the verse of the text being read, and results name their text', async ({ page }) => {
  await page.goto('./#/read/lsn-names-1')
  const box = page.getByRole('searchbox')
  await box.fill('9')
  await expect(page.getByRole('search').getByRole('listitem').filter({ hasText: 'Viṣṇu Sahasranāma' }).first()).toBeVisible()
  await box.press('Enter')
  await expect(page).toHaveURL(/#\/read\/lsn-names-9$/)
})
