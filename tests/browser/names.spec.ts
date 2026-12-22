import { expect, test } from '@playwright/test'

test('a theme is found from Read, and each name leads to its verse and its page', async ({ page }) => {
  await page.goto('./#/read')
  await page.getByRole('link', { name: 'Names by theme' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Names by theme' })).toBeVisible()
  await expect(page.getByRole('link', { name: 'Unreviewed' })).toBeVisible()
  await page.getByRole('link', { name: /^Avatars/ }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Avatars' })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'The Fish' })).toBeVisible()
  await expect(page.getByRole('link', { name: /mahāśṛṅgaḥ/ })).toHaveAttribute('href', /^#\/(name|read\/vsn-names-57)\/536$/)
  await page.getByRole('link', { name: 'Name 536, in verse' }).click()
  await expect(page.getByRole('dialog').getByRole('heading', { name: 'mahāśṛṅgaḥ' })).toBeVisible()
})

test('a repeated name shows how the commentary explains each one', async ({ page }) => {
  await page.goto('./#/names')
  await page.getByRole('link', { name: /^Names that repeat/ }).click()
  await page.locator('summary').filter({ hasText: 'viṣṇuḥ' }).first().click()
  const vishnu = page.locator('#same-2')
  await expect(vishnu.getByRole('heading')).toHaveCount(3)
  await expect(vishnu).toContainText('traverses this Universe by three steps')
})

test('a tapped name leads to its themes and to its other places', async ({ page }) => {
  await page.goto('./#/read/vsn-names-28/258')
  const details = page.getByRole('dialog')
  await expect(details.getByRole('link', { name: 'Avatars' })).toHaveAttribute('href', '#/names/avatars')
  await details.getByRole('link', { name: 'Also names 2, 657' }).click()
  await expect(page.locator('#same-2')).toHaveAttribute('open')
  await expect(page.locator('#same-2')).toBeInViewport()
})

test('going from one theme to another starts at the top', async ({ page }) => {
  await page.goto('./#/names/creation')
  await expect(page.getByRole('heading', { level: 1, name: 'Creation and dissolution' })).toBeVisible()
  await page.evaluate(() => scrollTo(0, 2000))
  await page.evaluate(() => (location.hash = '#/names/self'))
  await expect(page.getByRole('heading', { level: 1, name: 'The Supreme Self' })).toBeInViewport()
})
